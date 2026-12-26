import type { Langue } from "./langues.ts";
import { enLettres } from "./mots-meles.ts";
import { melanger, type Niveau } from "./quiz.ts";

export interface MotADeviner {
  mot: string;
  indice: string;
  reference: string;
}

/** 0 : lettre absente, 1 : présente mais ailleurs, 2 : bien placée. */
export type Note = 0 | 1 | 2;

/** Une partie commencée, gardée jusqu'au lendemain. */
export interface PartieDuJour {
  jour: number;
  mot: string;
  essais: string[];
  indice: boolean;
}

/** Les jours réussis de suite. */
export interface Serie {
  jour: number;
  longueur: number;
}

export const SCORE_MAXIMUM = 120;
export const PRIX_ESSAI = 20;
export const PRIX_INDICE = 20;
const SCORE_MINIMUM = 10;
const TOUCHES = 26;

/** Au niveau facile, l'indice est offert ; au niveau difficile, il y a un essai de moins. */
export const REGLES: Record<Niveau, { essais: number; indiceOffert: boolean }> = {
  0: { essais: 6, indiceOffert: true },
  1: { essais: 6, indiceOffert: false },
  2: { essais: 5, indiceOffert: false },
};

/** Nombre de lettres d'un mot du jour. Deux caractères chinois se devineraient trop au hasard. */
const longueurs = (langue: Langue) => (langue === "zh" ? [3, 5] : [4, 7]);

/** Rassemble les mots d'autres jeux, sans doublon et de la bonne longueur. */
export function motsPossibles(mots: readonly MotADeviner[], langue: Langue): MotADeviner[] {
  const [minimum, maximum] = longueurs(langue);
  const uniques = new Map<string, MotADeviner>();
  for (const { mot, indice, reference } of mots) {
    const lettres = enLettres(mot);
    if ([...lettres].length < minimum || [...lettres].length > maximum || uniques.has(lettres)) continue;
    uniques.set(lettres, { mot, indice, reference });
  }
  return [...uniques.values()];
}

/** Suite de nombres toujours la même pour une même graine : chaque joueur reçoit le même tirage. */
export function hasardFixe(graine: number) {
  let etat = graine | 0;
  return () => {
    etat = (etat + 0x6d2b79f5) | 0;
    let t = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Numéro du jour, à l'heure du joueur : il change à minuit chez lui. */
export const numeroDuJour = (date = new Date()) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;

/** Tous les mots passent une fois avant qu'un mot revienne. */
export function motDuJour(mots: readonly MotADeviner[], jour: number) {
  return melanger(mots, hasardFixe(2027))[jour % mots.length];
}

/** Compare un essai au mot. Une lettre jouée deux fois n'est signalée deux fois que si le mot la contient deux fois. */
export function noter(essai: string, mot: string): Note[] {
  const lettres = [...essai];
  const attendues = [...mot];
  const restantes = attendues.filter((lettre, i) => lettre !== lettres[i]);
  return lettres.map((lettre, i) => {
    if (lettre === attendues[i]) return 2;
    const rang = restantes.indexOf(lettre);
    if (rang < 0) return 0;
    restantes.splice(rang, 1);
    return 1;
  });
}

/** La meilleure note connue de chaque lettre jouée, pour colorer le clavier. */
export function lettresConnues(essais: readonly string[], mot: string) {
  const connues = new Map<string, Note>();
  for (const essai of essais) {
    noter(essai, mot).forEach((note, i) => {
      const lettre = [...essai][i];
      connues.set(lettre, Math.max(note, connues.get(lettre) ?? 0) as Note);
    });
  }
  return connues;
}

/** Clavier d'une langue sans alphabet : les caractères du mot, mêlés à ceux d'autres mots. */
export function clavierDuMot(mot: string, mots: readonly MotADeviner[], graine: number) {
  const hasard = hasardFixe(graine);
  const utiles = new Set(mot);
  const autres = new Set(mots.flatMap((m) => [...enLettres(m.mot)]).filter((c) => !utiles.has(c)));
  return melanger([...utiles, ...melanger([...autres], hasard).slice(0, TOUCHES - utiles.size)], hasard);
}

export const pointsMot = (essais: number, indicePaye: boolean) =>
  Math.max(SCORE_MINIMUM, SCORE_MAXIMUM - PRIX_ESSAI * (essais - 1) - (indicePaye ? PRIX_INDICE : 0));

/** La série continue si le mot d'hier a été trouvé. */
export function prolonger(serie: Serie | null, jour: number): Serie {
  if (serie?.jour === jour) return serie;
  return { jour, longueur: serie?.jour === jour - 1 ? serie.longueur + 1 : 1 };
}

/** Le résultat en carrés de couleur, sans dévoiler le mot. */
export const grilleAPartager = (essais: readonly string[], mot: string) =>
  essais.map((essai) => noter(essai, mot).map((note) => ["⬜", "🟨", "🟩"][note]).join("")).join("\n");
