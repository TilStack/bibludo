import { melanger, type Niveau } from "./quiz.ts";
import { CHINOIS } from "./texte.ts";

export interface Filet {
  id: string;
  /** La consigne : ce qu'il faut pêcher. */
  titre: string;
  reference: string;
  bons: string[];
  intrus: string[];
  /** Où lire chaque bon mot. Un verset peut en réunir plusieurs. */
  versets: Verset[];
}

export interface Verset {
  reference: string;
  texte: string;
  bons: string[];
}

export interface Poisson {
  texte: string;
  bon: boolean;
  /** Rang dans l'eau, de la surface vers le fond. */
  ligne: number;
  /** Place de départ, en pour cent de la largeur du lac. */
  depart: number;
}

export interface Peche {
  filet: Filet;
  poissons: Poisson[];
}

export const FILETS = 3;
export const VIES = 3;
const LIGNES = 4;
const POINTS_POISSON = 5;
const BONUS_MAXIMUM = 5;
/** Un poisson est sorti de l'eau une fois passé cette place. */
const SORTIE = -45;

/** Vitesse des poissons, en pour cent de la largeur du lac par seconde. */
export const VITESSES: Record<Niveau, number> = { 0: 11, 1: 15, 2: 20 };
const PLUS_VITE_PAR_FILET = 3;
const ECARTS = [0, 4, 2, 5];

/** Places des poissons immobiles, pour les joueurs qui préfèrent moins d'animations. */
const PLACES_CALMES = [3, 54, 9, 57, 2, 48, 12, 56];

/**
 * Trois filets, d'abord ceux jamais pêchés. En version calme, huit poissons attendent sans bouger.
 */
export function preparerPeche(filets: readonly Filet[], calme: boolean, vus: readonly string[] = [], hasard = Math.random): Peche[] {
  const choisis = melanger(filets, hasard).sort((a, b) => vus.lastIndexOf(a.id) - vus.lastIndexOf(b.id)).slice(0, FILETS);
  return choisis.map((filet) => {
    const bons = melanger(filet.bons, hasard).slice(0, calme ? 5 : undefined);
    const intrus = melanger(filet.intrus, hasard).slice(0, calme ? 3 : undefined);
    const banc = melanger([...bons.map((texte) => ({ texte, bon: true })), ...intrus.map((texte) => ({ texte, bon: false }))], hasard);
    return {
      filet,
      poissons: banc.map((poisson, i) =>
        calme
          ? { ...poisson, ligne: Math.floor(i / 2), depart: PLACES_CALMES[i] }
          : { ...poisson, ligne: i % LIGNES, depart: 100 + Math.floor(i / LIGNES) * 62 + (i % LIGNES) * 14 },
      ),
    };
  });
}

export const vitesse = (poisson: Poisson, rang: number, niveau: Niveau) =>
  VITESSES[niveau] + PLUS_VITE_PAR_FILET * rang + ECARTS[poisson.ligne];

export const position = (poisson: Poisson, secondes: number, rang: number, niveau: Niveau) =>
  poisson.depart - vitesse(poisson, rang, niveau) * secondes;

export const estSorti = (place: number) => place < SORTIE;

/** Chaque bonne prise d'affilée rapporte un point de plus que la précédente, jusqu'à dix. */
export const pointsPrise = (serie: number) => POINTS_POISSON + Math.min(BONUS_MAXIMUM, serie);

export const scoreMaximum = (peches: readonly Peche[]) =>
  peches.flatMap((p) => p.poissons.filter((poisson) => poisson.bon)).reduce((total, _, serie) => total + pointsPrise(serie), 0);

/** Réduit les longs mots pour qu'ils tiennent sur leur poisson. Un caractère chinois est large comme deux lettres. */
export const tailleTexte = (texte: string) => Math.min(1, 10 / (texte.length * (CHINOIS.test(texte) ? 2 : 1)));

/** Les versets des mots manqués, avec seulement ces mots. */
export const versetsManques = ({ versets }: Filet, manques: readonly string[]): Verset[] =>
  versets.map((v) => ({ ...v, bons: v.bons.filter((mot) => manques.includes(mot)) })).filter((v) => v.bons.length > 0);
