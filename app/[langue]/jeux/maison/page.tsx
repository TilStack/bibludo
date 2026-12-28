import { Maison } from "@/components/Maison";
import type { FicheObjet } from "@/lib/maison";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("maison");

export default async function Page() {
  return <Maison fiches={await contenu<FicheObjet[]>("maison")} />;
}
