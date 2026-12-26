import type { Niveau } from "./quiz.ts";

export interface Point {
  x: number;
  y: number;
}

/** De la plus simple à la plus dure : Goliath attend à la fin. */
export const SCENES = ["jonathan", "fenetre", "hamecon", "cheveu", "goliath"] as const;
export type IdScene = (typeof SCENES)[number];

export interface Visee {
  angle: number;
  force: number;
}

/** `obstacle` et `autour` ont un sens propre à chaque scène, expliqué dans `textes/`. */
export type Issue = "cible" | "obstacle" | "autour" | "court" | "long";

export const ESSAIS = 3;
/** Points d'une cible touchée au premier, au deuxième ou au troisième essai. */
export const POINTS = [20, 12, 6];
export const SCORE_MAXIMUM = SCENES.length * POINTS[0];
export const ANGLE = { min: 5, max: 80 };
export const FORCE = { min: 10, max: 100 };

/** Mesures des scènes, dessinées dans une boîte de 800 × 520. La main du tireur est toujours au même endroit. */
export const MAIN: Point = { x: 150, y: 338 };
export const SOL = 450;
export const GARCON = { x: 520, course: 70 };
export const ROCHER = { x: 730, y: 330 };
export const FENETRE = { x: 640, haut: 120, bas: 270 };
export const LAC = { y: 400, fond: 500 };
export const POISSON: Point = { x: 610, y: 436 };
export const BARQUE = { x: 390, y: 385, mat: 235 };
/** L'arbre où pend le cheveu : son tronc, et le bas de son feuillage. */
export const ARBRE = { x: 700, bas: 100, gauche: 560 };
export const CHEVEU = { x: 610, haut: 92, longueur: 130 };
export const FRONT: Point = { x: 626, y: 166 };
export const BOUCLIER = { x: 566, y: 235, course: 85, rayon: 52 };
const GRAVITE = 560;
/** Pas du calcul, en secondes. */
export const PAS = 1 / 240;

/**
 * `taille` : ce qu'il faut toucher, plus petit à chaque niveau. `periode` : durée d'un aller-retour de la cible, en secondes.
 * `apercu` : nombre de points qui montrent le départ du tir. `trace` : le tir manqué reste dessiné.
 */
export const REGLES: Record<Niveau, { taille: number; periode: number; vent: number; apercu: number; trace: boolean }> = {
  0: { taille: 1, periode: 6, vent: 30, apercu: 8, trace: true },
  1: { taille: 0.75, periode: 4.4, vent: 60, apercu: 4, trace: true },
  2: { taille: 0.55, periode: 3.2, vent: 100, apercu: 2, trace: false },
};

const TAILLES: Record<IdScene, number> = { jonathan: 24, fenetre: 26, hamecon: 32, cheveu: 15, goliath: 30 };
export const taille = (scene: IdScene, niveau: Niveau) => TAILLES[scene] * REGLES[niveau].taille;

export interface Epreuve {
  scene: IdScene;
  /** Positif vers la droite. Le même pour les trois essais, pour pouvoir corriger son tir. */
  vent: number;
  /** Moment du va-et-vient où la scène commence, de 0 à 1. */
  phase: number;
}

/** Version sans animation : le rideau est levé et le bouclier baissé, puisqu'ils ne bougeront pas. */
const PHASES_IMMOBILES: Partial<Record<IdScene, number>> = { fenetre: 0.75, goliath: 0.25 };

export const preparerEpreuves = (niveau: Niveau, immobile = false, hasard = Math.random): Epreuve[] =>
  SCENES.map((scene) => {
    const force = REGLES[niveau].vent * (0.5 + hasard() / 2);
    // Dans la chambre d'Élisée, pas de vent : c'est le rideau qui gêne.
    const vent = scene === "fenetre" ? 0 : Math.round(hasard() < 0.5 ? -force : force);
    return { scene, vent, phase: (immobile ? PHASES_IMMOBILES[scene] : undefined) ?? hasard() };
  });

/** Où en est le va-et-vient, de -1 à 1. */
export const balancement = ({ phase }: Epreuve, secondes: number, niveau: Niveau) =>
  Math.sin(2 * Math.PI * (phase + secondes / REGLES[niveau].periode));

/** Vers où avance le garçon ou le poisson : 1 vers la droite, -1 vers la gauche. */
export const sens = ({ phase }: Epreuve, secondes: number, niveau: Niveau) =>
  Math.cos(2 * Math.PI * (phase + secondes / REGLES[niveau].periode)) < 0 ? -1 : 1;

export const placeGarcon = (b: number) => GARCON.x + GARCON.course * b;
/** La flèche doit tomber devant le garçon, à mi-chemin du rocher. */
export const placeFleche = (b: number) => placeGarcon(b) + 85;
export const placePoisson = (b: number) => POISSON.x + 100 * b;
/** Bas du rideau, que le vent soulève et rabat. */
export const basRideau = (b: number) => FENETRE.haut + ((FENETRE.bas - FENETRE.haut) * (1 + b)) / 2;
export const hautFenetre = (niveau: Niveau) => FENETRE.bas - taille("fenetre", niveau) * 3;
export const boutCheveu = (b: number): Point => {
  const angle = 0.55 * b;
  return { x: CHEVEU.x + CHEVEU.longueur * Math.sin(angle), y: CHEVEU.haut + CHEVEU.longueur * Math.cos(angle) };
};
export const placeBouclier = (b: number) => BOUCLIER.y + BOUCLIER.course * b;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Ce que touche le projectile à cette place, ou `null` s'il vole encore. */
const CHOCS: Record<IdScene, (p: Point, b: number, rayon: number, niveau: Niveau) => Issue | null> = {
  jonathan(p, b, rayon) {
    if (p.x > ROCHER.x - 45 && p.x < ROCHER.x + 60 && p.y > ROCHER.y) return "obstacle";
    if (p.y < SOL) return null;
    if (Math.abs(p.x - placeFleche(b)) < rayon) return "cible";
    return p.x < placeGarcon(b) ? "court" : "autour";
  },
  fenetre(p, b, _, niveau) {
    if (p.y > SOL) return "court";
    if (p.x < FENETRE.x) return p.y < 24 ? "autour" : null;
    if (p.y < hautFenetre(niveau) || p.y > FENETRE.bas) return "autour";
    return p.y < basRideau(b) ? "obstacle" : "cible";
  },
  hamecon(p, b, rayon) {
    const poisson = { x: placePoisson(b), y: POISSON.y };
    if (distance(p, poisson) < rayon) return "cible";
    const mat = Math.abs(p.x - BARQUE.x) < 7 && p.y > BARQUE.mat;
    if (p.y < LAC.y && (mat || (Math.abs(p.x - BARQUE.x) < 72 && p.y > BARQUE.y - 20))) return "obstacle";
    return p.y > LAC.fond ? (p.x < poisson.x ? "court" : "long") : null;
  },
  cheveu(p, b, rayon) {
    const bout = boutCheveu(b);
    if (distance(p, bout) < rayon) return "cible";
    if (Math.abs(p.x - ARBRE.x) < 16 || (p.x > ARBRE.gauche && p.y > 0 && p.y < ARBRE.bas - 12)) return "obstacle";
    return p.y > SOL ? (p.x < bout.x ? "court" : "long") : null;
  },
  goliath(p, b, rayon) {
    if (distance(p, FRONT) < rayon) return "cible";
    if (distance(p, { x: BOUCLIER.x, y: placeBouclier(b) }) < BOUCLIER.rayon) return "obstacle";
    if (p.x > (p.y < 160 ? 612 : 602) && p.x < 726 && p.y > 92 && p.y < SOL) return "autour";
    return p.y > SOL ? (p.x < 600 ? "court" : "long") : null;
  },
};

/** Suit le projectile pas à pas. La cible continue de bouger pendant le vol, sauf si `immobile`. */
export function lancer({ angle, force }: Visee, epreuve: Epreuve, niveau: Niveau, depart = 0, immobile = false): { trajet: Point[]; issue: Issue } {
  const radians = (angle * Math.PI) / 180;
  const vitesse = 260 + force * 6.2;
  const rayon = taille(epreuve.scene, niveau);
  let { x, y } = MAIN;
  const vx = vitesse * Math.cos(radians);
  const vy = -vitesse * Math.sin(radians);
  const trajet: Point[] = [];
  for (let pas = 1; ; pas++) {
    const t = pas * PAS;
    x = MAIN.x + vx * t + (epreuve.vent * t * t) / 2;
    y = MAIN.y + vy * t + (GRAVITE * t * t) / 2;
    trajet.push({ x, y });
    const issue = CHOCS[epreuve.scene]({ x, y }, balancement(epreuve, depart + (immobile ? 0 : t), niveau), rayon, niveau);
    if (issue) return { trajet, issue };
    if (x > 860) return { trajet, issue: "long" };
    if (x < -60) return { trajet, issue: "court" };
  }
}

const borner = (valeur: number, { min, max }: { min: number; max: number }) => Math.round(Math.max(min, Math.min(max, valeur)));

/** Règle le tir d'après le doigt : derrière le tireur, il tend la corde ; devant lui, il montre la direction. */
export function viserAvec({ x, y }: Point): Visee {
  const devant = x > MAIN.x;
  const dx = Math.abs(x - MAIN.x);
  const dy = devant ? MAIN.y - y : y - MAIN.y;
  return {
    angle: borner((Math.atan2(dy, dx) * 180) / Math.PI, ANGLE),
    force: borner(Math.hypot(dx, dy) / (devant ? 4.5 : 1.6), FORCE),
  };
}

/** Degrés de la flèche en vol, d'après deux places qui se suivent. */
export const inclinaison = (avant: Point, apres: Point) => (Math.atan2(apres.y - avant.y, apres.x - avant.x) * 180) / Math.PI;
