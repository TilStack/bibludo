import { Arche } from "@/components/Arche";
import { metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("arche");

export default function Page() {
  return <Arche />;
}
