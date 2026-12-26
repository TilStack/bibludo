import { Accueil } from "@/components/Accueil";
import { metadonneesPage } from "@/lib/pages";

export const generateMetadata = metadonneesPage("/", "accueil");

export default function Page() {
  return <Accueil />;
}
