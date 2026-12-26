import { QuiSuisJe } from "@/components/QuiSuisJe";
import { contenu, metadonneesJeu } from "@/lib/pages";
import type { Personnage } from "@/lib/qui-suis-je";

export const generateMetadata = metadonneesJeu("qui-suis-je");

export default async function Page() {
  return <QuiSuisJe personnages={await contenu<Personnage[]>("personnages")} />;
}
