import { Pierres } from "@/components/Pierres";
import type { Theme } from "@/lib/mots-meles";
import { contenu, metadonneesJeu } from "@/lib/pages";
import type { Tresor } from "@/lib/pierres";

export const generateMetadata = metadonneesJeu("pierres");

export default async function Page() {
  const [courts, croises, themes] = await Promise.all([contenu<Tresor[]>("pierres"), contenu<Tresor[]>("mots-croises"), contenu<Theme[]>("mots-meles")]);
  // Seuls le mot, l'indice et la référence partent au navigateur.
  const listes = [courts, croises, themes.flatMap((theme) => theme.mots)];
  return <Pierres listes={listes.map((liste) => liste.map(({ mot, indice, reference }) => ({ mot, indice, reference })))} />;
}
