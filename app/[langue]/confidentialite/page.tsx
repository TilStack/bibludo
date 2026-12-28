import { Confidentialite, type Politique } from "@/components/Confidentialite";
import { contenu, metadonneesPage } from "@/lib/pages";

export const generateMetadata = metadonneesPage("/confidentialite", "confidentialite");

export default async function Page() {
  return <Confidentialite politique={await contenu<Politique>("confidentialite")} />;
}
