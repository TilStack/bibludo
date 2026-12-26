import { MotDuJour } from "@/components/MotDuJour";
import { type MotADeviner, motsPossibles } from "@/lib/mot-du-jour";
import type { Theme } from "@/lib/mots-meles";
import { contenu, langueDeLaPage, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("mot-du-jour");

/** Les mots viennent de deux autres jeux, qui ont déjà un indice et une référence pour chacun. */
export default async function Page() {
  const croises = await contenu<MotADeviner[]>("mots-croises");
  const themes = await contenu<Theme[]>("mots-meles");
  return <MotDuJour mots={motsPossibles([...croises, ...themes.flatMap((t) => t.mots)], await langueDeLaPage())} />;
}
