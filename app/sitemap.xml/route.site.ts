import { JEUX } from "@/lib/jeux";
import { adresse, CODES, type Langue, LANGUE_PAR_DEFAUT } from "@/lib/langues";
import { SITE } from "@/lib/site";

const CHEMINS = ["/", "/jeux", ...JEUX.flatMap(({ lien }) => lien ?? []), "/contact", "/don", "/confidentialite"];

const url = (langue: Langue, chemin: string) => new URL(adresse(langue, chemin), SITE.url).href;
const traduction = (code: string, href: string) => `<xhtml:link rel="alternate" hreflang="${code}" href="${href}"/>`;

/** La liste des pages pour Google, chacune avec ses traductions. Un nouveau jeu s'y ajoute tout seul. */
export function GET() {
  const pages = CHEMINS.flatMap((chemin) => {
    const traductions = CODES.map((code) => traduction(code, url(code, chemin))).join("") + traduction("x-default", url(LANGUE_PAR_DEFAUT, chemin));
    return CODES.map((langue) => `<url><loc>${url(langue, chemin)}</loc>${traductions}</url>`);
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
