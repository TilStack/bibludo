import { Peche } from "@/components/Peche";
import { contenu, metadonneesJeu } from "@/lib/pages";
import type { Filet } from "@/lib/peche";

export const generateMetadata = metadonneesJeu("peche");

export default async function Page() {
  return <Peche filets={await contenu<Filet[]>("peche")} />;
}
