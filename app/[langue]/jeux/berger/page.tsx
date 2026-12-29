import { Berger, type VersetBerger } from "@/components/Berger";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("berger");

export default async function Page() {
  return <Berger versets={await contenu<VersetBerger[]>("berger")} />;
}
