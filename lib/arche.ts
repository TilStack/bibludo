import type { NomAnimal } from "./memory.ts";
import { melanger, type Niveau } from "./quiz.ts";

export interface Piece {
  animal: NomAnimal;
  couleur: string;
  /** Une ligne par étage, `#` pour une case occupée. */
  forme: readonly string[];
}

/** Une pièce à bord : la case de son premier carré et son nombre de quarts de tour. */
export interface Pose {
  case: number;
  tour: number;
}

/** Les pièces à bord, par numéro de pièce. */
export type Chargement = Readonly<Record<number, Pose>>;

export interface Plan {
  largeur: number;
  pieces: Piece[];
}

export const HAUTEUR = 4;
export const SCORE_MAXIMUM = 120;
export const PRIX_REPRISE = 5;
export const PRIX_AIDE = 15;
const SCORE_MINIMUM = 30;

/** Largeur de l'arche et nombre de grands animaux. Les trois petits sont de tous les voyages. */
export const REGLES: Record<Niveau, { largeur: number; grands: number }> = {
  0: { largeur: 6, grands: 4 },
  1: { largeur: 7, grands: 5 },
  2: { largeur: 8, grands: 6 },
};

const GRANDS: Piece[] = [
  { animal: "Éléphant", couleur: "#7a8fb8", forme: ["##", "##"] },
  { animal: "Girafe", couleur: "#e0a02e", forme: ["####"] },
  { animal: "Lion", couleur: "#c4452f", forme: ["#.", "#.", "##"] },
  { animal: "Ours", couleur: "#d9a06a", forme: [".#", ".#", "##"] },
  { animal: "Mouton", couleur: "#4fa65d", forme: ["##.", ".##"] },
  { animal: "Renard", couleur: "#e8c9a0", forme: [".##", "##."] },
  { animal: "Singe", couleur: "#8fb8d8", forme: ["###", ".#."] },
];
const PETITS: Piece[] = [
  { animal: "Tortue", couleur: "#a9d6b8", forme: ["###"] },
  { animal: "Hibou", couleur: "#c3a8e0", forme: ["#.", "##"] },
  { animal: "Colombe", couleur: "#24778f", forme: ["##"] },
];

const tourner = (forme: readonly string[]) =>
  Array.from({ length: forme[0].length }, (_, x) => forme.map((ligne) => ligne[x]).reverse().join(""));

export function formeTournee({ forme }: Piece, tour: number) {
  let resultat = forme;
  for (let i = 0; i < tour % 4; i++) resultat = tourner(resultat);
  return resultat;
}

/** Les cases d'une pièce posée, ou `null` si elle dépasse de l'arche. La première est celle qu'on a touchée. */
export function casesDe(piece: Piece, pose: Pose, largeur: number): number[] | null {
  const carres = formeTournee(piece, pose.tour).flatMap((ligne, y) => [...ligne].flatMap((c, x) => (c === "#" ? [{ x, y }] : [])));
  const x0 = (pose.case % largeur) - carres[0].x;
  const y0 = Math.floor(pose.case / largeur);
  const cases = carres.map(({ x, y }) => ({ x: x0 + x, y: y0 + y }));
  if (cases.some(({ x, y }) => x < 0 || x >= largeur || y >= HAUTEUR)) return null;
  return cases.map(({ x, y }) => y * largeur + x);
}

/** Numéro de la pièce posée sur chaque case, `null` si la case est libre. */
export function occupation({ largeur, pieces }: Plan, chargement: Chargement): (number | null)[] {
  const cases: (number | null)[] = Array(largeur * HAUTEUR).fill(null);
  for (const [numero, pose] of Object.entries(chargement)) {
    for (const c of casesDe(pieces[+numero], pose, largeur) ?? []) cases[c] = +numero;
  }
  return cases;
}

export function rentre(plan: Plan, chargement: Chargement, numero: number, pose: Pose) {
  const occupees = occupation(plan, chargement);
  return casesDe(plan.pieces[numero], pose, plan.largeur)?.every((c) => occupees[c] === null || occupees[c] === numero) ?? false;
}

/** Complète un chargement, ou répond `null` si les animaux restants n'entrent plus. */
export function completer(plan: Plan, chargement: Chargement = {}): Chargement | null {
  const { largeur, pieces } = plan;
  const pris = occupation(plan, chargement).map((numero) => numero !== null);
  const poses: Record<number, Pose> = { ...chargement };
  // Une pièce qui a la même forme après un demi-tour n'est essayée qu'une fois dans ce sens.
  const sens = pieces.map((piece) => {
    const formes = [0, 1, 2, 3].map((tour) => formeTournee(piece, tour).join("/"));
    return [0, 1, 2, 3].filter((tour) => formes.indexOf(formes[tour]) === tour);
  });

  function remplir(): boolean {
    // La première case libre est forcément le premier carré d'une des pièces restantes.
    const libre = pris.indexOf(false);
    if (libre < 0) return true;
    for (let numero = 0; numero < pieces.length; numero++) {
      if (numero in poses) continue;
      for (const tour of sens[numero]) {
        const cases = casesDe(pieces[numero], { case: libre, tour }, largeur);
        if (!cases || cases.some((c) => pris[c])) continue;
        for (const c of cases) pris[c] = true;
        poses[numero] = { case: libre, tour };
        if (remplir()) return true;
        delete poses[numero];
        for (const c of cases) pris[c] = false;
      }
    }
    return false;
  }
  return remplir() ? poses : null;
}

/** Choisit des animaux qui remplissent l'arche exactement. */
export function preparerArche(niveau: Niveau, hasard = Math.random): Plan {
  const { largeur, grands } = REGLES[niveau];
  for (;;) {
    const plan = { largeur, pieces: melanger([...melanger(GRANDS, hasard).slice(0, grands), ...PETITS], hasard) };
    if (completer(plan)) return plan;
  }
}

/** `poses` : nombre de fois où le joueur a posé un animal. */
export const pointsArche = (animaux: number, poses: number, aides: number) =>
  Math.max(SCORE_MINIMUM, SCORE_MAXIMUM - PRIX_REPRISE * Math.max(0, poses + aides - animaux) - PRIX_AIDE * aides);
