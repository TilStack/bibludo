import { melanger, type Niveau } from "./quiz.ts";

export const ANIMAUX = [
  "Lion", "Éléphant", "Girafe", "Mouton", "Colombe", "Tortue",
  "Singe", "Hibou", "Corbeau", "Ours", "Lapin", "Renard",
] as const;
export type NomAnimal = (typeof ANIMAUX)[number];

/** Nombre de paires selon le niveau choisi. */
export const PAIRES: Record<Niveau, number> = { 0: 6, 1: 8, 2: 12 };
export const POINTS_PAIRE = 20;
export const COUT_ERREUR = 4;

/** Choisit les animaux de la partie et mélange les cartes, deux par animal. */
export function distribuer(niveau: Niveau, hasard: () => number = Math.random): NomAnimal[] {
  const animaux = melanger(ANIMAUX, hasard).slice(0, PAIRES[niveau]);
  return melanger([...animaux, ...animaux], hasard);
}

/** Chaque erreur coûte quatre points, mais une paire trouvée en garde toujours au moins quatre. */
export const pointsMemory = (paires: number, erreurs: number) =>
  Math.max(paires * COUT_ERREUR, paires * POINTS_PAIRE - erreurs * COUT_ERREUR);

export interface EtatMemory {
  cartes: readonly NomAnimal[];
  trouvees: readonly NomAnimal[];
  /** Positions des cartes retournées qui ne forment pas (encore) une paire : deux au plus. */
  ouvertes: readonly number[];
  essais: number;
}

/** Retourne une carte. Deux cartes différentes restent visibles jusqu'au coup suivant. */
export function retourner(etat: EtatMemory, position: number): EtatMemory {
  const { cartes, trouvees, essais } = etat;
  const animal = cartes[position];
  if (trouvees.includes(animal) || etat.ouvertes.includes(position)) return etat;
  if (etat.ouvertes.length !== 1) return { ...etat, ouvertes: [position] };
  const premiere = etat.ouvertes[0];
  return cartes[premiere] === animal
    ? { ...etat, trouvees: [...trouvees, animal], ouvertes: [], essais: essais + 1 }
    : { ...etat, ouvertes: [premiere, position], essais: essais + 1 };
}
