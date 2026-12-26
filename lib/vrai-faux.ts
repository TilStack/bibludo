import { DOSAGE, melanger, type Niveau, type Palier } from "./quiz.ts";

export interface Affirmation {
  id: string;
  niveau: Palier;
  affirmation: string;
  vrai: boolean;
  explication: string;
  reference: string;
}

export const AFFIRMATIONS_PAR_PARTIE = 10;
export const POINTS_JUSTE = 10;
export const BONUS_SERIE = 5;
/** Au-delà de cinq réponses justes d'affilée, le bonus n'augmente plus. */
const PALIERS_BONUS = 4;

/** Points d'une réponse juste, `serie` étant le nombre de réponses justes d'affilée avec elle. */
export const pointsSerie = (serie: number) =>
  POINTS_JUSTE + BONUS_SERIE * Math.min(serie - 1, PALIERS_BONUS);

export const SCORE_MAXIMUM = Array.from({ length: AFFIRMATIONS_PAR_PARTIE }, (_, i) => pointsSerie(i + 1))
  .reduce((total, points) => total + points, 0);

/** Tire dix affirmations, des plus faciles aux plus difficiles, en commençant par celles jamais vues. */
export function tirerAffirmations(
  affirmations: readonly Affirmation[],
  niveau: Niveau,
  vues: readonly string[] = [],
  hasard: () => number = Math.random,
): Affirmation[] {
  const paliers: Palier[] = [1, 2, 3];
  return paliers.flatMap((palier, i) =>
    melanger(affirmations.filter((a) => a.niveau === palier), hasard)
      .sort((a, b) => vues.lastIndexOf(a.id) - vues.lastIndexOf(b.id))
      .slice(0, DOSAGE[niveau][i]),
  );
}
