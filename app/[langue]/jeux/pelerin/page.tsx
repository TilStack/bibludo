import { Pelerin, type Verset } from "@/components/Pelerin";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("pelerin");

export default async function Page() {
  return <Pelerin versets={await contenu<Verset[]>("pelerin")} />;
}
