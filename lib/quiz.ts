export type Palier = 1 | 2 | 3;
export type Niveau = 0 | 1 | 2;

export interface Question {
  id: string;
  niveau: Palier;
  question: string;
  bonne: string;
  mauvaises: string[];
  explication: string;
  reference: string;
}

/** Ce qu'il faut à une question à quatre choix, quel que soit le jeu. */
type AChoix = Pick<Question, "id" | "niveau" | "bonne" | "mauvaises">;
export type Tiree<T extends AChoix> = T & { reponses: string[] };
export type QuestionTiree = Tiree<Question>;

export const NIVEAUX = ["Facile", "Moyen", "Difficile"] as const;
export const POINTS: Record<Palier, number> = { 1: 10, 2: 20, 3: 30 };
export const QUESTIONS_PAR_PARTIE = 10;

/** Nombre de questions faciles, moyennes et difficiles selon le niveau choisi. */
export const DOSAGE: Record<Niveau, [number, number, number]> = {
  0: [6, 3, 1],
  1: [3, 4, 3],
  2: [1, 3, 6],
};

type Hasard = () => number;

export function melanger<T>(liste: readonly T[], hasard: Hasard = Math.random): T[] {
  const copie = [...liste];
  for (let i = copie.length - 1; i > 0; i--) {
    const j = Math.floor(hasard() * (i + 1));
    [copie[i], copie[j]] = [copie[j], copie[i]];
  }
  return copie;
}

/**
 * Tire une partie, de la question la plus facile à la plus difficile.
 * `vues` liste les questions déjà posées, de la plus ancienne à la plus récente :
 * les questions jamais vues passent d'abord, puis les plus anciennes.
 */
export function tirerPartie<T extends AChoix>(
  questions: readonly T[],
  niveau: Niveau,
  vues: readonly string[] = [],
  hasard: Hasard = Math.random,
): Tiree<T>[] {
  const paliers: Palier[] = [1, 2, 3];
  return paliers.flatMap((palier, i) => {
    const candidates = melanger(
      questions.filter((q) => q.niveau === palier),
      hasard,
    ).sort((a, b) => vues.lastIndexOf(a.id) - vues.lastIndexOf(b.id));
    return melanger(candidates.slice(0, DOSAGE[niveau][i]), hasard).map((q) => ({
      ...q,
      reponses: melanger([q.bonne, ...q.mauvaises], hasard),
    }));
  });
}

export function pointsQuestion(palier: Palier, jokerUtilise: boolean) {
  return jokerUtilise ? POINTS[palier] / 2 : POINTS[palier];
}

export function scoreMaximum(partie: readonly Pick<Question, "niveau">[]) {
  return partie.reduce((total, q) => total + POINTS[q.niveau], 0);
}

export function etoiles(points: number, maximum: number) {
  const part = maximum > 0 ? points / maximum : 0;
  return part >= 0.8 ? 3 : part >= 0.45 ? 2 : part >= 0.15 ? 1 : 0;
}

/** Les deux mauvaises réponses que le joker retire. */
export function reponsesRetirees(question: Question, hasard: Hasard = Math.random) {
  return melanger(question.mauvaises, hasard).slice(0, 2);
}
