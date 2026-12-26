import { PageReglages } from "@/components/PageReglages";
import { metadonneesPage } from "@/lib/pages";

export const generateMetadata = metadonneesPage("/reglages", "reglages");

export default function Page() {
  return <PageReglages />;
}
