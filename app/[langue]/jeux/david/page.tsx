import { David } from "@/components/David";
import { metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("david");

export default function Page() {
  return <David />;
}
