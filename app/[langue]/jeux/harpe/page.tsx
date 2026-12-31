import { Harpe, type VersetHarpe } from "@/components/Harpe";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("harpe");

export default async function Page() {
  return <Harpe versets={await contenu<VersetHarpe[]>("harpe")} />;
}
