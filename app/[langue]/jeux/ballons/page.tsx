import { Ballons } from "@/components/Ballons";
import type { Theme } from "@/lib/ballons";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("ballons");

export default async function Page() {
  return <Ballons themes={await contenu<Theme[]>("ballons")} />;
}
