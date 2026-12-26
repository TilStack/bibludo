import { Jericho } from "@/components/Jericho";
import { metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("jericho");

export default function Page() {
  return <Jericho />;
}
