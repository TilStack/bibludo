import { Memory } from "@/components/Memory";
import { metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("memory");

export default function Page() {
  return <Memory />;
}
