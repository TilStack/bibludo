import { readFileSync } from "node:fs";
import { describe } from "node:test";
import { CODES, type Langue } from "../lib/langues.ts";
import { ALPHABETS } from "../lib/mots-meles.ts";
import { enLettres, motsCites } from "../lib/texte.ts";

/** Contenu d'un jeu dans une langue : `content/<langue>/<nom>.json`. */
export const lireContenu = <T>(langue: Langue, nom: string): T =>
  JSON.parse(readFileSync(new URL(`../content/${langue}/${nom}.json`, import.meta.url), "utf8"));

/** Répète des tests dans chaque langue du site. */
export function chaqueLangue(tests: (langue: Langue) => void) {
  for (const langue of CODES) describe(langue, () => tests(langue));
}

/** Chapitre et verset : « 3.16 » en français, « 3,16 » en allemand, « 3:16 » ailleurs. */
export const VERSET = /\d+[.,:]\d+/;

/** Un mot écrit avec l'alphabet de la langue, d'une longueur donnée. */
export const motEcrit = (langue: Langue, minimum: number, maximum: number) =>
  new RegExp(`^${langue === "zh" ? "\\p{Script=Han}" : `[${ALPHABETS[langue]}]`}{${minimum},${maximum}}$`, "u");

/** Les langues sémitiques n'écrivent pas les voyelles : leurs mots sont plus courts. */
const COURTS: Partial<Record<Langue, number>> = { zh: 2, ar: 3, he: 3 };
/** Un mot de grille : 4 à 9 lettres sans accent, ou moins selon la langue. */
export const motDeGrille = (langue: Langue) => motEcrit(langue, COURTS[langue] ?? 4, 9);

/** Vrai si le texte cite ce mot entier. Le chinois n'a pas d'espaces : toute présence compte. */
export const cite = (texte: string, mot: string, langue: Langue) =>
  ["zh", "ru", "ar", "he"].includes(langue) ? motsCites(enLettres(texte))(enLettres(mot)) : texte.toLowerCase().split(/[^\p{L}-]+/u).includes(mot.toLowerCase());
