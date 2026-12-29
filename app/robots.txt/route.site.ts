import { SITE } from "@/lib/site";

/** Google peut tout lire, et trouve ici l'adresse du plan du site. */
export const GET = () =>
  new Response(`User-Agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
