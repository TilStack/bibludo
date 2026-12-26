import type { Niveau } from "./quiz.ts";

export const TOURS = 7;
export const VIES = 3;
export const POINTS_NOTE = 10;

/** Les quatre trompettes, de la plus grave à la plus aiguë : do, mi, sol, do. */
export const FREQUENCES = [262, 330, 392, 523];

/** `plus` : notes ajoutées au numéro du tour. `rythme` : millisecondes entre deux notes. */
export const REGLES: Record<Niveau, { plus: number; rythme: number }> = {
  0: { plus: 0, rythme: 680 },
  1: { plus: 1, rythme: 560 },
  2: { plus: 2, rythme: 420 },
};

/** La sonnerie complète. Chaque tour en joue un peu plus que le précédent. */
export const composer = (niveau: Niveau, hasard = Math.random) =>
  Array.from({ length: notesDuTour(TOURS, niveau) }, () => Math.floor(hasard() * FREQUENCES.length));

/** `tour` va de 1 à 7. */
export const notesDuTour = (tour: number, niveau: Niveau) => tour + REGLES[niveau].plus;

export const pointsApres = (toursReussis: number, niveau: Niveau) =>
  Array.from({ length: toursReussis }, (_, i) => notesDuTour(i + 1, niveau) * POINTS_NOTE).reduce((total, p) => total + p, 0);

export const scoreMaximum = (niveau: Niveau) => pointsApres(TOURS, niveau);

export interface Pierre {
  x: number;
  y: number;
  teinte: number;
  /** Tour après lequel la pierre tombe. */
  tombe: number;
  /** Inclinaison une fois à terre, en degrés. */
  angle: number;
}

/** Bord de la maison de Rahab, construite sur la muraille : elle ne tombe pas. */
const MAISON = { gauche: 505, droite: 615 };

/** La muraille : quatre rangées, dessinées dans une boîte de 1120 × 330. Le haut tombe en premier. */
export const PIERRES: Pierre[] = Array.from({ length: 4 * 15 }, (_, i) => {
  const rangee = Math.floor(i / 15);
  const colonne = i % 15;
  return {
    x: colonne * 80 - (rangee % 2) * 40 + 2,
    y: 122 + rangee * 42,
    teinte: (colonne * 7 + rangee * 3) % 3,
    tombe: Math.min(TOURS, Math.ceil(rangee * 1.5 + 1 + ((colonne * 5) % 4))),
    angle: ((colonne * 37 + rangee * 53) % 70) - 35,
  };
}).filter(({ x }) => x + 76 <= MAISON.gauche || x >= MAISON.droite);
