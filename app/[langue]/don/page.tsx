import { Don } from "@/components/Don";
import { metadonneesPage } from "@/lib/pages";

export const generateMetadata = metadonneesPage("/don", "don");

export default function Page() {
  return <Don />;
}
