import { melanger, type Niveau, type Palier } from "./quiz.ts";

export interface Evenement {
  id: string;
  niveau: Palier;
  nom: string;
  reference: string;
  /** Un des dessins de `components/decors/IconeFrise.tsx`. */
  icone: string;
}

export const EVENEMENTS_A_PLACER = 6;
export const VIES = 3;
export const POINTS_EVENEMENT = 20;
export const SCORE_MAXIMUM = EVENEMENTS_A_PLACER * POINTS_EVENEMENT;
/** Au niveau difficile, tous les événements viennent d'une période de cette longueur. */
export const PERIODE = 14;

type Hasard = () => number;

export interface EtatFrise {
  /** Événements déjà sur la frise, en positions dans la liste chronologique. */
  frise: readonly number[];
  /** Événements restant à placer, le prochain en premier. */
  pile: readonly number[];
  vies: number;
  points: number;
  dernier: { evenement: number; juste: boolean } | null;
}

/**
 * Prépare une partie. `evenements` est dans l'ordre chronologique.
 * Facile : les plus connus. Moyen : connus et moins connus. Difficile : tous, mais proches dans le temps.
 */
export function preparerFrise(
  evenements: readonly Evenement[],
  niveau: Niveau,
  vues: readonly string[] = [],
  hasard: Hasard = Math.random,
): EtatFrise {
  const debut = Math.floor(hasard() * (evenements.length - PERIODE + 1));
  const possibles = evenements
    .map((_, i) => i)
    .filter((i) => (niveau === 2 ? i >= debut && i < debut + PERIODE : evenements[i].niveau <= niveau + 1));
  const vu = (i: number) => vues.lastIndexOf(evenements[i].id);
  const tires = melanger(possibles, hasard).sort((a, b) => vu(a) - vu(b)).slice(0, EVENEMENTS_A_PLACER + 1);
  // Le premier affiché est au milieu : les deux côtés de la frise restent ouverts.
  const milieu = [...tires].sort((a, b) => a - b)[EVENEMENTS_A_PLACER / 2];
  return {
    frise: [milieu],
    pile: melanger(tires.filter((i) => i !== milieu), hasard),
    vies: VIES,
    points: 0,
    dernier: null,
  };
}

/** Pose le prochain événement. En cas d'erreur, il va quand même à sa vraie place, et une vie part. */
export function placer(etat: EtatFrise, position: number): EtatFrise {
  if (partieFinie(etat)) return etat;
  const [evenement, ...pile] = etat.pile;
  const vraie = etat.frise.filter((e) => e < evenement).length;
  const juste = position === vraie;
  return {
    frise: [...etat.frise.slice(0, vraie), evenement, ...etat.frise.slice(vraie)],
    pile,
    vies: etat.vies - (juste ? 0 : 1),
    points: etat.points + (juste ? POINTS_EVENEMENT : 0),
    dernier: { evenement, juste },
  };
}

export const partieFinie = (etat: EtatFrise) => etat.pile.length === 0 || etat.vies === 0;
