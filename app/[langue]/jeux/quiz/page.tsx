import { Quiz } from "@/components/Quiz";
import { contenu, metadonneesJeu } from "@/lib/pages";
import type { Question } from "@/lib/quiz";

export const generateMetadata = metadonneesJeu("quiz");

export default async function Page() {
  return <Quiz questions={await contenu<Question[]>("quiz")} />;
}
