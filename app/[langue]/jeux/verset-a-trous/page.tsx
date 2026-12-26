import { VersetATrous } from "@/components/VersetATrous";
import { contenu, metadonneesJeu } from "@/lib/pages";
import type { Verset } from "@/lib/versets";

export const generateMetadata = metadonneesJeu("verset-a-trous");

export default async function Page() {
  return <VersetATrous versets={await contenu<Verset[]>("versets")} />;
}
