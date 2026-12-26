import { Frise } from "@/components/Frise";
import type { Evenement } from "@/lib/frise";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("frise");

export default async function Page() {
  return <Frise evenements={await contenu<Evenement[]>("frise")} />;
}
