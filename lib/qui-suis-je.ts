import { melanger, type Niveau, type Palier } from "./quiz.ts";

export interface Personnage {
  id: string;
  niveau: Palier;
  nom: string;
  /** Sept autres noms, dont certains correspondent aussi aux premiers indices. */
  suspects: string[];
  /** Cinq indices, du plus vague au plus clair. */
  indices: { texte: string; reference: string }[];
  explication: string;
}

export interface PersonnageTire extends Personnage {
  noms: string[];
}

export const PERSONNAGES_PAR_PARTIE = 5;
export const INDICES = 5;
export const POINTS_INDICE = 10;
export const SCORE_MAXIMUM = PERSONNAGES_PAR_PARTIE * INDICES * POINTS_INDICE;

/** Nombre de personnages faciles, moyens et difficiles selon le niveau choisi. */
export const DOSAGE_PERSONNAGES: Record<Niveau, [number, number, number]> = {
  0: [3, 2, 0],
  1: [1, 3, 1],
  2: [0, 2, 3],
};

/** Points en jeu quand `visibles` indices sont dévoilés. */
export const enjeu = (visibles: number) => (INDICES + 1 - visibles) * POINTS_INDICE;

/** Tire cinq personnages, d'abord ceux que le joueur n'a pas vus ou a vus il y a longtemps. */
export function tirerPersonnages(
  personnages: readonly Personnage[],
  niveau: Niveau,
  vus: readonly string[] = [],
  hasard: () => number = Math.random,
): PersonnageTire[] {
  const paliers: Palier[] = [1, 2, 3];
  return paliers.flatMap((palier, i) =>
    melanger(personnages.filter((p) => p.niveau === palier), hasard)
      .sort((a, b) => vus.lastIndexOf(a.id) - vus.lastIndexOf(b.id))
      .slice(0, DOSAGE_PERSONNAGES[niveau][i])
      .map((p) => ({ ...p, noms: melanger([p.nom, ...p.suspects], hasard) })),
  );
}
