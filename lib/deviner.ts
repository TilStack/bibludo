import { melanger, type Niveau } from "./quiz.ts";

export interface Carte {
  id: string;
  /** 1 : connu de tous, 2 : pour ceux qui lisent la Bible. */
  niveau: 1 | 2;
  mot: string;
  /** Du mot qui aiderait le plus à celui qui aiderait le moins. */
  interdits: string[];
}

export type Geste = "trouve" | "passe" | "interdit";

export const DUREE = 60;
export const MANCHES = 6;

export const REGLES: Record<Niveau, { interdits: number; niveaux: readonly number[] }> = {
  0: { interdits: 3, niveaux: [1] },
  1: { interdits: 4, niveaux: [1, 2] },
  2: { interdits: 5, niveaux: [1, 2] },
};

/** Le paquet d'une partie : d'abord les cartes jamais vues, puis les plus anciennes. */
export function melangerCartes(cartes: readonly Carte[], niveau: Niveau, vues: readonly string[] = [], hasard = Math.random) {
  const { interdits, niveaux } = REGLES[niveau];
  return melanger(cartes.filter((carte) => niveaux.includes(carte.niveau)), hasard)
    .sort((a, b) => vues.lastIndexOf(a.id) - vues.lastIndexOf(b.id))
    .map((carte) => ({ ...carte, interdits: carte.interdits.slice(0, interdits) }));
}

/** Les équipes jouent à tour de rôle. */
export const equipeDe = (manche: number) => manche % 2;

const VALEURS: Record<Geste, number> = { trouve: 1, passe: 0, interdit: -1 };

/** Un score ne descend jamais sous zéro. */
export const compter = (scores: readonly number[], equipe: number, geste: Geste) =>
  scores.map((score, i) => (i === equipe ? Math.max(0, score + VALEURS[geste]) : score));

/** L'équipe gagnante, ou `null` en cas d'égalité. */
export const gagnante = ([a, b]: readonly number[]) => (a === b ? null : a > b ? 0 : 1);
