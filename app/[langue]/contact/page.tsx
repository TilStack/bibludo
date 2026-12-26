import { Contact } from "@/components/Contact";
import { metadonneesPage } from "@/lib/pages";

export const generateMetadata = metadonneesPage("/contact", "contact");

export default function Page() {
  return <Contact />;
}
