import type { Niveau } from "./quiz";
import { ecrire, lire } from "./stockage";

const CLE_RECORDS = "bibludo.quiz.records";
const CLE_VUES = "bibludo.quiz.vues";

type Records = Partial<Record<Niveau, number>>;

/** Enregistre le score et indique le record précédent de ce niveau. */
export function enregistrerScore(niveau: Niveau, points: number) {
  const records = lire<Records>(CLE_RECORDS, {});
  const ancien = records[niveau] ?? 0;
  if (points > ancien) ecrire(CLE_RECORDS, { ...records, [niveau]: points });
  return ancien;
}

export const questionsVues = () => lire<string[]>(CLE_VUES, []);

export function marquerVue(id: string) {
  ecrire(CLE_VUES, [...questionsVues().filter((vue) => vue !== id), id]);
}
