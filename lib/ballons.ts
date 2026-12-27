import { pointsPrise } from "./peche.ts";
import { melanger, type Niveau } from "./quiz.ts";
import { CHINOIS } from "./texte.ts";

export interface Theme {
  id: string;
  niveau: 1 | 2 | 3;
  /** La consigne : ce qu'il faut éclater. */
  titre: string;
  /** Ce qu'il faut laisser monter. */
  garde: string;
  reference: string;
  verset: string;
  cibles: string[];
  autres: string[];
}

export interface Ballon {
  /** Vide pour le ballon doré, qui porte un cœur. */
  texte: string;
  genre: "cible" | "autre" | "coeur";
  /** Place dans la largeur du ciel, de 0 (à gauche) à 1 (à droite). */
  place: number;
  /** Hauteur de départ, en pour cent du ciel. À partir de 100, le ballon attend sous l'horizon. */
  depart: number;
}

export interface Manche {
  theme: Theme;
  ballons: Ballon[];
}

export const MANCHES = 3;
export const VIES = 3;
export const POINTS_COEUR = 10;

/** Hauteur d'un ballon, en pour cent du ciel. La feuille de style doit garder la même. */
export const HAUTEUR = 30;
/** Montée entre deux ballons. Un ballon ne peut chevaucher que ses deux voisins. */
const ECART = 17;
/** Distance minimale entre deux voisins, dans la largeur du ciel : ils ne se touchent jamais. */
export const DISTANCE = 0.5;

/** Vitesse des ballons, en pour cent de la hauteur du ciel par seconde. */
export const VITESSES: Record<Niveau, number> = { 0: 12, 1: 16, 2: 20 };
const PLUS_VITE_PAR_MANCHE = 2;

/** Ce que chaque niveau ajoute : le vent et les séries perdues, puis les nuages et les vies perdues. */
export const REGLES: Record<Niveau, { vent: boolean; nuages: boolean; echappe: "rien" | "serie" | "vie" }> = {
  0: { vent: false, nuages: false, echappe: "rien" },
  1: { vent: true, nuages: false, echappe: "serie" },
  2: { vent: true, nuages: true, echappe: "vie" },
};

/** Une place au hasard, assez loin du ballon précédent. */
function placer(avant: number | null, hasard: () => number) {
  if (avant === null) return hasard();
  const gauche = Math.max(0, avant - DISTANCE);
  const droite = Math.max(0, 1 - DISTANCE - avant);
  const tirage = hasard() * (gauche + droite);
  // Au milieu exact, il ne reste que les deux bords.
  if (gauche + droite === 0) return hasard() < 0.5 ? 0 : 1;
  return tirage < gauche ? tirage : avant + DISTANCE + (tirage - gauche);
}

/**
 * Trois thèmes du niveau choisi, d'abord ceux jamais joués, avec un ballon doré par manche.
 * En version calme, neuf ballons attendent sans bouger.
 */
export function preparerBallons(themes: readonly Theme[], niveau: Niveau, calme: boolean, vus: readonly string[] = [], hasard = Math.random): Manche[] {
  const choisis = melanger(themes.filter((t) => t.niveau === niveau + 1), hasard)
    .sort((a, b) => vus.lastIndexOf(a.id) - vus.lastIndexOf(b.id)).slice(0, MANCHES);
  return choisis.map((theme) => {
    const cibles = melanger(theme.cibles, hasard).slice(0, calme ? 5 : undefined);
    const autres = melanger(theme.autres, hasard).slice(0, calme ? 4 : undefined);
    const envol: Pick<Ballon, "texte" | "genre">[] = melanger([
      ...cibles.map((texte) => ({ texte, genre: "cible" as const })), ...autres.map((texte) => ({ texte, genre: "autre" as const })),
    ], hasard);
    if (calme) return { theme, ballons: envol.map((ballon, i) => ({ ...ballon, place: (i % 3) / 2, depart: 3 + Math.floor(i / 3) * 32 })) };
    // Le ballon doré arrive vers le milieu, quand il y a déjà une vie à rattraper.
    envol.splice(4 + Math.floor(hasard() * 5), 0, { texte: "", genre: "coeur" });
    let place: number | null = null;
    return { theme, ballons: envol.map((ballon, i) => ({ ...ballon, place: (place = placer(place, hasard)), depart: 100 + i * ECART })) };
  });
}

export const hauteur = (ballon: Ballon, secondes: number, rang: number, niveau: Niveau) =>
  ballon.depart - (VITESSES[niveau] + PLUS_VITE_PAR_MANCHE * rang) * secondes;

/** Un ballon s'est échappé une fois passé tout entier au-dessus du ciel. */
export const estEnvole = (haut: number) => haut < -HAUTEUR;

export const scoreMaximum = (manches: readonly Manche[]) => {
  const ballons = manches.flatMap((m) => m.ballons);
  return ballons.filter((b) => b.genre === "cible").reduce((total, _, serie) => total + pointsPrise(serie), 0)
    + POINTS_COEUR * ballons.filter((b) => b.genre === "coeur").length;
};

/** Réduit les textes dont le plus long mot dépasserait du ballon. Le chinois se coupe entre deux caractères. */
export const tailleTexte = (texte: string) =>
  CHINOIS.test(texte) ? Math.min(1, 6 / texte.length + 0.2) : Math.min(1, 9 / Math.max(...texte.split(" ").map((mot) => mot.length)));
