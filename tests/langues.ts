import { readFileSync } from "node:fs";
import { describe } from "node:test";
import { CODES, type Langue } from "../lib/langues.ts";

/** Contenu d'un jeu dans une langue : `content/<langue>/<nom>.json`. */
export const lireContenu = <T>(langue: Langue, nom: string): T =>
  JSON.parse(readFileSync(new URL(`../content/${langue}/${nom}.json`, import.meta.url), "utf8"));

/** Répète des tests dans chaque langue du site. */
export function chaqueLangue(tests: (langue: Langue) => void) {
  for (const langue of CODES) describe(langue, () => tests(langue));
}

/** Chapitre et verset : « 3.16 » en français, « 3,16 » en allemand, « 3:16 » ailleurs. */
export const VERSET = /\d+[.,:]\d+/;

/** Un mot de grille : 4 à 9 lettres sans accent, ou 2 à 9 caractères chinois. */
export const motDeGrille = (langue: Langue) => (langue === "zh" ? /^\p{Script=Han}{2,9}$/u : /^[A-Z]{4,9}$/);

/** Vrai si le texte cite ce mot entier. Le chinois n'a pas d'espaces : toute présence compte. */
export const cite = (texte: string, mot: string, langue: Langue) =>
  langue === "zh" ? texte.includes(mot) : texte.toLowerCase().split(/[^\p{L}-]+/u).includes(mot.toLowerCase());
