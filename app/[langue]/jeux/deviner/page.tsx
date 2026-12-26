import { Deviner } from "@/components/Deviner";
import type { Carte } from "@/lib/deviner";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("deviner");

export default async function Page() {
  return <Deviner cartes={await contenu<Carte[]>("deviner")} />;
}
