/**
 * Le jeu hors connexion, seulement quand Bibludo est installé (voir `components/Installation.tsx`).
 * `app/sw.js/route.site.ts` sert ce fichier à l'adresse `/sw.js` et ajoute devant VERSION, PAGES et FICHIERS.
 *
 * Avec du réseau, les pages viennent toujours du site : une mise en ligne se voit tout de suite.
 * La copie gardée sur le téléphone ne sert que si le réseau manque ou tarde. Elle est complète et
 * d'une seule version : si un fichier manque, rien n'est installé et la copie précédente reste.
 */
/* global VERSION, PAGES, FICHIERS */
const CACHE = `bibludo-${VERSION}`;
/** Au-delà, sur un réseau trop lent, la copie du téléphone s'affiche. */
const ATTENTE = 3000;
/** Les fichiers fabriqués par Next.js, cités dans les pages, les scripts et les styles. Leur nom change avec leur contenu. */
const CITES = /\b(chunks|media)\/([\w.~-]+\.(?:js|css|woff2))\b(?!\.)/g;
const SANS_DETAILS = { ignoreSearch: true, ignoreVary: true };

async function toutGarder() {
  const cache = await caches.open(CACHE);
  const vus = new Set();

  async function garder(adresse, estPage) {
    if (vus.has(adresse)) return;
    vus.add(adresse);
    // Une page change à chaque version. Le reste est repris de la version précédente s'il y était.
    const reponse = (!estPage && (await caches.match(adresse, { ignoreVary: true }))) || (await fetch(adresse, { cache: "no-cache" }));
    if (!reponse.ok || reponse.redirected) throw new Error(`${adresse} : ${reponse.status}`);
    await cache.put(adresse, reponse.clone());
    if (!estPage && !/\.(js|css)$/.test(adresse)) return;
    const texte = await reponse.text();
    await Promise.all(Array.from(texte.matchAll(CITES), ([, dossier, nom]) => garder(`/_next/static/${dossier}/${nom}`, false)));
  }

  try {
    await Promise.all([...PAGES.map((page) => garder(page, true)), ...FICHIERS.map((fichier) => garder(fichier, false))]);
  } catch (erreur) {
    await caches.delete(CACHE);
    throw erreur;
  }
}

async function oublierLesAnciennes() {
  const noms = await caches.keys();
  await Promise.all(noms.filter((nom) => nom.startsWith("bibludo-") && nom !== CACHE).map((nom) => caches.delete(nom)));
  await self.clients.claim();
}

const copieDe = async (adresse) => (await caches.open(CACHE)).match(adresse, SANS_DETAILS);

/** Échoue si le réseau ne répond pas à temps. */
const reseau = (requete) =>
  Promise.race([fetch(requete), new Promise((_, echouer) => setTimeout(() => echouer(new Error("Réseau trop lent")), ATTENTE))]);

async function page(requete, chemin) {
  const copie = await copieDe(chemin);
  if (!copie) return fetch(requete).catch(() => (chemin === "/" ? Response.error() : Response.redirect("/")));
  try {
    const reponse = await reseau(requete);
    return reponse.status >= 500 ? copie : reponse;
  } catch {
    return copie;
  }
}

self.addEventListener("install", (e) => e.waitUntil(toutGarder()));
self.addEventListener("activate", (e) => e.waitUntil(oublierLesAnciennes()));
self.addEventListener("fetch", (e) => {
  const { request } = e;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== self.location.origin) return;
  if (request.mode === "navigate") e.respondWith(page(request, pathname));
  // Données de navigation de Next.js : si elles manquent, il ouvre la page entière, qui a sa copie.
  else if (request.headers.has("rsc")) e.respondWith(reseau(request).catch(() => Response.error()));
  else e.respondWith(copieDe(request.url).then((copie) => copie ?? fetch(request)));
});
