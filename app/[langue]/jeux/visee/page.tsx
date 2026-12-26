import { Visee } from "@/components/Visee";
import { metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("visee");

export default function Page() {
  return <Visee />;
}
