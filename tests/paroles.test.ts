import assert from "node:assert/strict";
import test from "node:test";
import { clePortrait, PORTRAITS } from "../lib/portraits.ts";
import { type Niveau, type Question, QUESTIONS_PAR_PARTIE, tirerPartie } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];

chaqueLangue((langue) => {
  const liste = lireContenu<(Omit<Question, "question"> & { parole: string; contexte: string })[]>(langue, "paroles");

  test("chaque parole est unique, située, expliquée et référencée", () => {
    assert.equal(new Set(liste.map((p) => p.id)).size, liste.length);
    assert.equal(new Set(liste.map((p) => p.parole)).size, liste.length);
    for (const p of liste) {
      assert.ok(p.contexte && p.explication, p.id);
      assert.match(p.parole, /[.?!。？！؟]$/, p.id);
      assert.match(p.reference, VERSET, p.id);
    }
  });

  test("chaque parole propose quatre personnages différents, qui ont tous un portrait", () => {
    for (const p of liste) {
      const noms = [p.bonne, ...p.mauvaises];
      assert.equal(new Set(noms).size, 4, p.id);
      for (const nom of noms) assert.ok(Object.hasOwn(PORTRAITS, clePortrait(nom, langue)), `${p.id} : ${nom}`);
    }
  });

  test("la parole et son contexte ne donnent pas la réponse", () => {
    for (const p of liste) assert.ok(!`${p.parole} ${p.contexte}`.includes(p.bonne), p.id);
  });

  test("deux personnages n'ont jamais le même portrait", () => {
    const portraits = Object.values(PORTRAITS).map((traits) => JSON.stringify(traits));
    assert.equal(new Set(portraits).size, portraits.length);
  });

  test("deux parties de suite ne reprennent aucune parole", () => {
    for (const niveau of niveaux) {
      const premiere = tirerPartie(liste, niveau);
      assert.equal(premiere.length, QUESTIONS_PAR_PARTIE);
      const vues = premiere.map((p) => p.id);
      assert.ok(tirerPartie(liste, niveau, vues).every((p) => !vues.includes(p.id)));
    }
  });
});
