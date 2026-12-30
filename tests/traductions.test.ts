import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import test from "node:test";
import { decorDe, JEUX } from "../lib/jeux.ts";
import { adresse, CODES, LANGUE_PAR_DEFAUT, langueDe } from "../lib/langues.ts";
import { ALPHABETS } from "../lib/mots-meles.ts";
import { TEXTES } from "../textes/index.ts";
import { lireContenu } from "./langues.ts";

const autres = CODES.filter((code) => code !== LANGUE_PAR_DEFAUT);
const fichiers = readdirSync(new URL(`../content/${LANGUE_PAR_DEFAUT}`, import.meta.url)).map((f) => f.replace(".json", ""));

/** Ce qui ne dépend pas de la langue : les traductions doivent garder les mêmes valeurs, dans le même ordre. */
const COMMUNS = ["niveau", "vrai", "icone", "testament", "position", "par", "ville", "depart", "ambigues"];
/** Ces jeux peuvent choisir d'autres mots ou d'autres versets selon la langue. */
const IDS_LIBRES = ["versets"];

function squelette(valeur: unknown, champs: string[]): unknown {
  if (Array.isArray(valeur)) return valeur.map((v) => squelette(v, champs));
  if (typeof valeur !== "object" || valeur === null) return null;
  return Object.entries(valeur).map(([cle, v]) => [cle, champs.includes(cle) ? v : squelette(v, champs)]);
}

test("chaque langue a tous les contenus, avec la même structure que le français", () => {
  for (const langue of autres) {
    for (const nom of fichiers) {
      const champs = IDS_LIBRES.includes(nom) ? COMMUNS : [...COMMUNS, "id"];
      assert.deepEqual(
        squelette(lireContenu(langue, nom), champs), squelette(lireContenu(LANGUE_PAR_DEFAUT, nom), champs), `${langue}/${nom}`,
      );
    }
  }
});

test("les textes d'interface ont autant d'éléments dans chaque liste", () => {
  const longueurs = (valeur: unknown): unknown =>
    Array.isArray(valeur) ? valeur.length
    : typeof valeur === "object" && valeur !== null ? Object.fromEntries(Object.entries(valeur).map(([cle, v]) => [cle, longueurs(v)]))
    : typeof valeur;
  for (const langue of autres) assert.deepEqual(longueurs(TEXTES[langue]), longueurs(TEXTES[LANGUE_PAR_DEFAUT]), langue);
});

test("aucun indice ni aucune explication n'est resté dans la langue d'à côté", () => {
  // Une phrase courte peut s'écrire pareil en espagnol et en italien.
  const champs = ["indice", "explication", "contexte"];
  const phrases = (valeur: unknown): string[] =>
    Array.isArray(valeur) ? valeur.flatMap(phrases)
    : typeof valeur === "object" && valeur !== null
      ? Object.entries(valeur).flatMap(([cle, v]) => (typeof v === "string" ? (champs.includes(cle) && v.length > 40 ? [v] : []) : phrases(v)))
    : [];
  for (const nom of fichiers) {
    const vues = new Map<string, string>();
    for (const langue of CODES) {
      for (const phrase of new Set(phrases(lireContenu(langue, nom)))) {
        assert.ok(!vues.has(phrase), `${nom}, ${vues.get(phrase)} et ${langue} : ${phrase}`);
        vues.set(phrase, langue);
      }
    }
  }
});

test("le clavier des mots croisés a toutes les lettres de la langue", () => {
  // Le chinois n'en a pas : son clavier se compose avec les caractères de chaque grille.
  for (const langue of CODES) assert.equal([...TEXTES[langue].motsCroises.clavier].sort().join(""), [...ALPHABETS[langue]].sort().join(""), langue);
});

test("chaque jeu a son décor dans chaque langue", () => {
  for (const langue of CODES) {
    for (const { id } of JEUX) assert.ok(existsSync(new URL(`../public${decorDe(id, langue)}`, import.meta.url)), `${id}, ${langue}`);
  }
});

test("le français garde ses adresses, les autres langues ont un préfixe", () => {
  assert.equal(adresse("fr", "/jeux/quiz"), "/jeux/quiz");
  assert.equal(adresse("en", "/jeux/quiz"), "/en/jeux/quiz");
  assert.equal(adresse("en", "/"), "/en");
  assert.deepEqual(["/", "/jeux", "/en", "/en/jeux", "/enfants"].map(langueDe), ["fr", "fr", "en", "en", "fr"]);
});
