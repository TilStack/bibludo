import type { NextConfig } from "next";
import { CODES, LANGUE_PAR_DEFAUT } from "./lib/langues.ts";

/** Adresses déjà complètes. Le français en fait partie, sinon `/` deviendrait `/fr`, puis `/fr/fr`. */
const completes = [...CODES, "_next"].join("|");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Les pages sont sous `app/[langue]`, sans mise en page commune pour une page 404.
  experimental: { globalNotFound: true },
  // La langue par défaut garde ses adresses sans préfixe : /jeux affiche /fr/jeux.
  redirects: () => [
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

export default nextConfig;
