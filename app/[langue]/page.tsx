import { Accueil } from "@/components/Accueil";
import { Lancement } from "@/components/Lancement";
import { metadonneesPage } from "@/lib/pages";
import { SITE } from "@/lib/site";

export const generateMetadata = metadonneesPage("/", "accueil");

/** Dit à Google d'afficher « Bibludo » comme nom du site, au-dessus du titre. */
const NOM_DU_SITE = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE.nom,
  alternateName: new URL(SITE.url).hostname,
  url: `${SITE.url}/`,
});

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: NOM_DU_SITE }} />
      <Accueil />
      <Lancement />
    </>
  );
}
