import { type Parole, QuiADit } from "@/components/QuiADit";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("qui-a-dit");

export default async function Page() {
  return <QuiADit paroles={await contenu<Parole[]>("paroles")} />;
}
