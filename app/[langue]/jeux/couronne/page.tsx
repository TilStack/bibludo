import { Couronne, type VersetCourse } from "@/components/Couronne";
import { contenu, metadonneesJeu } from "@/lib/pages";

export const generateMetadata = metadonneesJeu("couronne");

export default async function Page() {
  return <Couronne versets={await contenu<VersetCourse[]>("couronne")} />;
}
