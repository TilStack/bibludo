import { Muraille, type VersetMuraille } from "@/components/Muraille";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("muraille");

export default async function Page() {
  return <Muraille versets={await contenu<VersetMuraille[]>("muraille")} />;
}
