import { type Eau, Labyrinthe } from "@/components/Labyrinthe";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("labyrinthe");

export default async function Page() {
  return <Labyrinthe versets={await contenu<Eau[]>("eaux")} />;
}
