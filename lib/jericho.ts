import { melanger, type Niveau } from "./quiz.ts";

export const TOURS = 7;
export const VIES = 3;
export const POINTS_NOTE = 10;

/** Les huit trompettes, de la plus grave à la plus aiguë : do, ré, mi, fa, sol, la, si, do. */
export const FREQUENCES = [262, 294, 330, 349, 392, 440, 494, 523];

/**
 * `trompettes` : nombre de trompettes à l'écran. `plus` : notes ajoutées au numéro du tour.
 * `temps` : durée d'un temps, en millisecondes.
 */
export const REGLES: Record<Niveau, { trompettes: number; plus: number; temps: number }> = {
  0: { trompettes: 5, plus: 2, temps: 560 },
  1: { trompettes: 8, plus: 4, temps: 480 },
  2: { trompettes: 8, plus: 7, temps: 380 },
};

export interface Note {
  /** Numéro de la trompette. */
  note: number;
  /** Durée, en temps. */
  duree: number;
}

/** Une note par trompette (de 1 à 8), suivie de sa durée si elle ne vaut pas un temps. */
const lire = (partition: string): Note[] =>
  partition.split(" ").map((signe) => ({ note: Number(signe[0]) - 1, duree: Number(signe.slice(2) || 1) }));

/** Des airs du domaine public. Leur titre est dans `textes/`. */
export const AIRS = {
  /** Beethoven, 1824. */
  joie: lire("3 3 4 5 5 4 3 2 1 1 2 3 3:1.5 2:0.5 2:2"),
  /** Chant traditionnel américain. */
  saints: lire("1 3 4 5:2 1 3 4 5:2 1 3 4 5:1.5 3:1.5 1:1.5 3:1.5 2:2"),
  /** Noël traditionnel français. */
  anges: lire("3 3 3 5 5:1.5 4:0.5 3:2 3 2 3 5 3:1.5 2:0.5 1:2"),
  /** Lowell Mason, 1839. */
  monde: lire("8:2 7:1.5 6:0.5 5:2 4 3:2 2:2 1:2 5 6:2 6 7:2 7 8:2"),
  /** New Britain, 1829. */
  grace: lire("1 4:2 6:0.5 4:0.5 6:2 5 4:2 2 1:2 1 4:2 6:0.5 4:0.5 6:2 5 8:2"),
  /** William Bradbury, 1862. */
  aime: lire("5 3 3 2 3 5 5:2 6 6 8 6 6 5 5:2"),
  /** Lowell Mason, 1856. */
  pres: lire("6:2 5 4 4:1.5 2:0.5 2:2 1:2 4 6 5:2 6:2 5 4 4:1.5 2:0.5 2:2 1 4 3 5 4:2"),
} as const;
export type IdAir = keyof typeof AIRS;

/** Les airs jouables avec les trompettes du niveau, et assez longs pour les sept tours. */
export const airsPossibles = (niveau: Niveau) =>
  (Object.keys(AIRS) as IdAir[]).filter(
    (air) => AIRS[air].length >= notesDuTour(TOURS, niveau) && AIRS[air].every(({ note }) => note < REGLES[niveau].trompettes),
  );

/** Un air au hasard, d'abord parmi ceux jamais joués. */
export const choisirAir = (niveau: Niveau, vus: readonly string[] = [], hasard = Math.random) =>
  melanger(airsPossibles(niveau), hasard).sort((a, b) => vus.lastIndexOf(a) - vus.lastIndexOf(b))[0];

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
