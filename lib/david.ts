import { melanger, type Niveau } from "./quiz.ts";

export interface Point {
  x: number;
  y: number;
}

/** Ce qui change à chaque pierre. */
export interface Epreuve {
  /** Positif vers Goliath, négatif vers David. */
  vent: number;
  /** Hauteur du bouclier dans la scène. */
  bouclier: number;
}

export interface Visee {
  angle: number;
  force: number;
}

export type Issue = "front" | "bouclier" | "casque" | "armure" | "court" | "long";

export const PIERRES = 5;
export const SCORE_MAXIMUM = 100;
export const PRIX_PIERRE = 15;
export const ANGLE = { min: 5, max: 80 };
export const FORCE = { min: 10, max: 100 };

/** Mesures de la scène, dessinée dans une boîte de 800 × 520. */
export const FRONDE: Point = { x: 150, y: 338 };
export const FRONT: Point = { x: 626, y: 166 };
export const BOUCLIER = { x: 566, rayon: 55 };
const SOL = 450;
const GRAVITE = 560;
/** Pas du calcul, en secondes. */
export const PAS = 1 / 240;

/** `rayon` : taille du front à toucher. `apercu` : nombre de points qui montrent le départ de la pierre. */
export const REGLES: Record<Niveau, { rayon: number; vent: number; apercu: number }> = {
  0: { rayon: 32, vent: 0.4, apercu: 12 },
  1: { rayon: 24, vent: 1, apercu: 9 },
  2: { rayon: 18, vent: 1.8, apercu: 5 },
};

const EPREUVES: Epreuve[] = [
  { vent: 0, bouclier: 330 },
  { vent: 40, bouclier: 262 },
  { vent: -50, bouclier: 300 },
  { vent: 25, bouclier: 236 },
  { vent: -30, bouclier: 282 },
];

/** La première pierre part toujours sans vent, pour apprendre à viser. */
export function preparerEpreuves(niveau: Niveau, hasard = Math.random): Epreuve[] {
  const [premiere, ...autres] = EPREUVES.map((e) => ({ ...e, vent: Math.round(e.vent * REGLES[niveau].vent) }));
  return [premiere, ...melanger(autres, hasard)];
}

function choc({ x, y }: Point, { bouclier }: Epreuve, rayon: number): Issue | null {
  const distance = (px: number, py: number) => Math.hypot(x - px, y - py);
  if (distance(FRONT.x, FRONT.y) < rayon) return "front";
  if (distance(BOUCLIER.x, bouclier) < BOUCLIER.rayon) return "bouclier";
  if (x > 612 && x < 710 && y > 92 && y < 160) return "casque";
  if (x > 598 && x < 726 && y >= 160 && y < SOL) return "armure";
  if (y > SOL) return x < 600 ? "court" : "long";
  return x > 840 || x < -40 ? "long" : null;
}

/** Suit la pierre pas à pas, de la fronde jusqu'à ce qu'elle touche quelque chose. */
export function lancer({ angle, force }: Visee, epreuve: Epreuve, niveau: Niveau): { trajet: Point[]; issue: Issue } {
  const radians = (angle * Math.PI) / 180;
  const vitesse = 260 + force * 6.2;
  let { x, y } = FRONDE;
  let vx = vitesse * Math.cos(radians);
  let vy = -vitesse * Math.sin(radians);
  const trajet: Point[] = [];
  for (;;) {
    x += vx * PAS;
    y += vy * PAS;
    vx += epreuve.vent * PAS;
    vy += GRAVITE * PAS;
    trajet.push({ x, y });
    const issue = choc({ x, y }, epreuve, REGLES[niveau].rayon);
    if (issue) return { trajet, issue };
  }
}

const borner = (valeur: number, { min, max }: { min: number; max: number }) => Math.round(Math.max(min, Math.min(max, valeur)));

/** Règle le tir d'après le doigt : derrière David, il tend la fronde ; devant lui, il montre la direction. */
export function viserAvec({ x, y }: Point): Visee {
  const devant = x > FRONDE.x;
  const dx = Math.abs(x - FRONDE.x);
  const dy = devant ? FRONDE.y - y : y - FRONDE.y;
  return {
    angle: borner((Math.atan2(dy, dx) * 180) / Math.PI, ANGLE),
    force: borner(Math.hypot(dx, dy) / (devant ? 4.5 : 1.6), FORCE),
  };
}

export const pointsDavid = (pierresRatees: number) => SCORE_MAXIMUM - PRIX_PIERRE * pierresRatees;
