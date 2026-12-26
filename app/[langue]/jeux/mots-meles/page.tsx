import { MotsMeles } from "@/components/MotsMeles";
import type { Theme } from "@/lib/mots-meles";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("mots-meles");

export default async function Page() {
  return <MotsMeles themes={await contenu<Theme[]>("mots-meles")} />;
}
