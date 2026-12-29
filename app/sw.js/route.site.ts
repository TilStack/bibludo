import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { adresse, CODES } from "@/lib/langues";

// Lu seulement pendant `next build` : rien de tout cela ne part sur le serveur.
const racine = (chemin: string) => join(/* turbopackIgnore: true */ process.cwd(), chemin);

const fichiers = (dossier: string) =>
  readdirSync(racine(dossier), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => join(f.parentPath, f.name).slice(racine(dossier).length));

/** Toutes les pages du site, dans toutes les langues, d'après les dossiers de `app/[langue]`. */
function pages() {
  const chemins = fichiers("app/[langue]").filter((f) => f.endsWith("/page.tsx")).map((f) => f.slice(0, -"/page.tsx".length) || "/");
  return CODES.flatMap((langue) => chemins.map((chemin) => adresse(langue, chemin)));
}

/** Les fichiers de `public/`. L'empreinte évite de télécharger à nouveau ceux qui n'ont pas changé. */
const publics = () =>
  fichiers("public")
    .filter((f) => !f.endsWith(".md") && f !== "/partage.png")
    .map((f) => `${f}?v=${createHash("sha256").update(readFileSync(racine(`public${f}`))).digest("hex").slice(0, 10)}`);

/**
 * Le jeu hors connexion : `lib/hors-connexion.js`, avec la liste de ce qu'il doit garder.
 * Fabriqué une fois, pendant `next build`. `VERSION` change à chaque mise en ligne, ce qui
 * prévient les téléphones qu'il y a une nouvelle version.
 */
export function GET() {
  const code = readFileSync(racine("lib/hors-connexion.js"), "utf8");
  const constantes = { VERSION: process.env.VERSION, PAGES: pages(), FICHIERS: publics() };
  const entete = Object.entries(constantes).map(([nom, valeur]) => `const ${nom} = ${JSON.stringify(valeur)};\n`).join("");
  return new Response(entete + code, { headers: { "Content-Type": "text/javascript; charset=utf-8" } });
}
