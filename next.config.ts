import type { NextConfig } from "next";
import { SITE } from "./lib/site.ts";
import { CODES, LANGUE_PAR_DEFAUT } from "./lib/langues.ts";

/** Adresses déjà complètes. Le français en fait partie, sinon `/` deviendrait `/fr`, puis `/fr/fr`. */
const completes = [...CODES, "_next"].join("|");

/**
 * Version pour l'application mobile (`npm run appli`) : des fichiers seuls, sans serveur.
 * Ni redirections ni réécritures : le français y a aussi son préfixe (voir `adresse`).
 */
const appli: NextConfig = {
  output: "export",
  trailingSlash: true,
  experimental: { globalNotFound: true },
};

const site: NextConfig = {
  // Les fichiers `*.site.ts` servent à installer le site : l'application mobile n'en a pas besoin.
  pageExtensions: ["site.ts", "tsx", "ts"],
  // Change à chaque mise en ligne : voir `app/sw.js/route.site.ts`.
  env: { VERSION: Date.now().toString(36) },
  cacheComponents: true,
  partialPrefetching: true,
  // Les pages sont sous `app/[langue]`, sans mise en page commune pour une page 404.
  experimental: { globalNotFound: true },
  // La langue par défaut garde ses adresses sans préfixe : /jeux affiche /fr/jeux.
  redirects: () => [
    // L'ancienne adresse, que Google affichait sous le nom « Vercel », mène à la vraie.
    { source: "/:chemin*", has: [{ type: "host", value: "bibludo.vercel.app" }], destination: `${SITE.url}/:chemin*`, permanent: true },
    { source: `/${LANGUE_PAR_DEFAUT}`, destination: "/", permanent: false },
    // « David et Goliath » est devenu une scène de « Vise juste ! ».
    { source: "/jeux/david", destination: "/jeux/visee", permanent: true },
    { source: "/:langue/jeux/david", destination: "/:langue/jeux/visee", permanent: true },
    { source: `/${LANGUE_PAR_DEFAUT}/:chemin+`, destination: "/:chemin+", permanent: false },
  ],
  rewrites: () => ({
    beforeFiles: [{ source: "/", destination: `/${LANGUE_PAR_DEFAUT}` }],
    afterFiles: [{ source: `/:chemin((?!(?:${completes})(?:/|$)).*)`, destination: `/${LANGUE_PAR_DEFAUT}/:chemin` }],
    fallback: [],
  }),
};

export default process.env.NEXT_PUBLIC_APPLI ? appli : site;
