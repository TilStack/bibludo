import { VraiFaux } from "@/components/VraiFaux";
import { contenu, metadonneesJeu } from "@/lib/pages";
import type { Affirmation } from "@/lib/vrai-faux";

export const generateMetadata = metadonneesJeu("vrai-faux");

export default async function Page() {
  return <VraiFaux affirmations={await contenu<Affirmation[]>("vrai-faux")} />;
}
