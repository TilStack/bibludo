import { Catalogue } from "@/components/Catalogue";
import { metadonneesPage } from "@/lib/pages";

export const generateMetadata = metadonneesPage("/jeux", "jeux");

export default function Page() {
  return <Catalogue />;
}
