import { Livres } from "@/components/Livres";
import type { Section } from "@/lib/livres";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("livres");

export default async function Page() {
  return <Livres sections={await contenu<Section[]>("livres")} />;
}
