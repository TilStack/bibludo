import { MotsCroises } from "@/components/MotsCroises";
import type { MotACroiser } from "@/lib/mots-croises";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("mots-croises");

export default async function Page() {
  return <MotsCroises mots={await contenu<MotACroiser[]>("mots-croises")} />;
}
