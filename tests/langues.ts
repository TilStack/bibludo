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

/** Chapitre et verset : « 3.16 » en français, « 3:16 » en anglais. */
export const VERSET = /\d+[.:]\d+/;
