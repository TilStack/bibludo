import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, describe, it } from "node:test";
import { runInNewContext } from "node:vm";

const CODE = readFileSync(new URL("../lib/hors-connexion.js", import.meta.url), "utf8");
const SITE = "https://exemple.test";

type Site = Record<string, string>;
type Evenement = Record<string, unknown>;

/** Assez de l'API Cache pour ces tests : une adresse, une réponse. */
class FauxCaches {
  tous = new Map<string, Map<string, Response>>();
  async open(nom: string) {
    const cache = this.tous.get(nom) ?? new Map<string, Response>();
    this.tous.set(nom, cache);
    return {
      put: async (adresse: string, reponse: Response) => void cache.set(adresse, reponse),
      match: async (adresse: string, options: { ignoreSearch?: boolean }) => this.chercher(cache, adresse, options),
    };
  }
  chercher(cache: Map<string, Response>, adresse: string, { ignoreSearch = false }) {
    const cle = (a: string) => (ignoreSearch ? a.replace(SITE, "").split("?")[0] : a.replace(SITE, ""));
    return [...cache].find(([a]) => cle(a) === cle(adresse))?.[1].clone();
  }
  async match(adresse: string) {
    for (const cache of this.tous.values()) {
      const reponse = this.chercher(cache, adresse, {});
      if (reponse) return reponse;
    }
  }
  keys = async () => [...this.tous.keys()];
  delete = async (nom: string) => this.tous.delete(nom);
}

const PAGE = '<script src="/_next/static/chunks/a.js"></script>';
const V1: Site = {
  "/": `un ${PAGE}`, "/decor.svg?v=1": "decor",
  "/_next/static/chunks/a.js": 'import("static/chunks/trois.js")', "/_next/static/chunks/trois.js": "", "/_next/static/chunks/style.css": "",
};

describe("jeu hors connexion", () => {
  let caches: FauxCaches;
  let site: Site | null;
  let demandes: string[];

  /** Démarre une version, et renvoie de quoi lui envoyer des événements. */
  function demarrer(version: string) {
    const ecoutes: Record<string, (e: Evenement) => void> = {};
    runInNewContext(CODE, {
      VERSION: version, PAGES: ["/"], FICHIERS: ["/decor.svg?v=1"], caches, URL, setTimeout: (f: () => void) => setTimeout(f, 1000).unref(),
      Response: Object.assign(Response, { redirect: (vers: string) => new Response(`vers ${vers}`) }),
      self: { location: { origin: SITE }, clients: { claim: async () => {} }, addEventListener: (nom: string, f: (e: Evenement) => void) => { ecoutes[nom] = f; } },
      fetch: async (requete: string | { url: string }) => {
        const adresse = (typeof requete === "string" ? requete : requete.url).replace(SITE, "");
        demandes.push(adresse);
        if (!site) throw new TypeError("pas de réseau");
        return adresse in site ? new Response(site[adresse]) : new Response("", { status: 404 });
      },
    });
    const attendre = (nom: string) => new Promise((fini, echec) => ecoutes[nom]({ waitUntil: (p: Promise<void>) => p.then(fini, echec) }));
    const ouvrir = async (chemin: string, mode = "navigate") => {
      let reponse: Promise<Response> | undefined;
      ecoutes.fetch({ request: { url: SITE + chemin, method: "GET", mode, headers: new Headers() }, respondWith: (r: Promise<Response>) => { reponse = r; } });
      return (await reponse)!.text();
    };
    return { installer: () => attendre("install"), activer: () => attendre("activate"), ouvrir };
  }

  beforeEach(() => { caches = new FauxCaches(); site = { ...V1 }; demandes = []; });

  it("garde les pages, les fichiers et tout ce qu'ils citent, puis s'en sert sans réseau", async () => {
    const un = demarrer("1");
    await un.installer();
    assert.deepEqual([...caches.tous.get("bibludo-1")!.keys()].sort(), ["/", "/_next/static/chunks/a.js", "/_next/static/chunks/trois.js", "/decor.svg?v=1"]);
    site = null;
    assert.match(await un.ouvrir("/?langue=en"), /^un/);
    assert.equal(await un.ouvrir("/decor.svg", "no-cors"), "decor");
    assert.equal(await un.ouvrir("/inconnue"), "vers /");
  });

  it("montre la nouvelle version dès qu'il y a du réseau", async () => {
    const un = demarrer("1");
    await un.installer();
    site!["/"] = "deux";
    assert.equal(await un.ouvrir("/"), "deux");
  });

  it("ne télécharge que ce qui a changé, puis oublie l'ancienne version", async () => {
    await demarrer("1").installer();
    demandes = [];
    const deux = demarrer("2");
    await deux.installer();
    assert.deepEqual(demandes, ["/"]);
    await deux.activer();
    assert.deepEqual(await caches.keys(), ["bibludo-2"]);
  });

  it("garde la copie précédente si un fichier manque", async () => {
    await demarrer("1").installer();
    site!["/"] = '<script src="/_next/static/chunks/absent.js"></script>';
    await assert.rejects(demarrer("2").installer());
    assert.deepEqual(await caches.keys(), ["bibludo-1"]);
  });
});
