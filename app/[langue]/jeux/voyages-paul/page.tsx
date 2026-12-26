import { type Contenu, VoyagesPaul } from "@/components/VoyagesPaul";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("voyages-paul");

export default async function Page() {
  return <VoyagesPaul contenu={await contenu<Contenu>("voyages")} />;
}
