import assert from "node:assert/strict";
import test from "node:test";
import { chercherJeux, type Jeu, JEUX } from "../lib/jeux.ts";
import type { Langue } from "../lib/langues.ts";
import {
  DOSAGE, etoiles, type Niveau, pointsQuestion, type Question,
  QUESTIONS_PAR_PARTIE, reponsesRetirees, scoreMaximum, tirerPartie,
} from "../lib/quiz.ts";
import { TEXTES } from "../textes/index.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];

chaqueLangue((langue) => {
  const questions = lireContenu<Question[]>(langue, "quiz");

  test("chaque question est complète et sans doublon", () => {
    assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
    for (const q of questions) {
      assert.equal(new Set([q.bonne, ...q.mauvaises]).size, 4, q.id);
      assert.ok([1, 2, 3].includes(q.niveau), q.id);
      assert.ok(/[?？؟]$/.test(q.question) && q.explication && VERSET.test(q.reference), q.id);
    }
  });

  test("une partie compte dix questions, de plus en plus difficiles", () => {
    for (const niveau of niveaux) {
      const partie = tirerPartie(questions, niveau);
      assert.equal(partie.length, QUESTIONS_PAR_PARTIE);
      assert.equal(new Set(partie.map((q) => q.id)).size, QUESTIONS_PAR_PARTIE);
      const paliers = partie.map((q) => q.niveau);
      assert.deepEqual(paliers, [...paliers].sort());
      assert.deepEqual([1, 2, 3].map((p) => paliers.filter((x) => x === p).length), DOSAGE[niveau]);
      for (const q of partie) assert.deepEqual([...q.reponses].sort(), [q.bonne, ...q.mauvaises].sort());
    }
  });

  test("les questions jamais vues passent avant les anciennes", () => {
    const vues = tirerPartie(questions, 1).map((q) => q.id);
    const suivante = tirerPartie(questions, 1, vues);
    assert.ok(suivante.every((q) => !vues.includes(q.id)));
  });

  test("le joker retire deux mauvaises réponses et divise les points par deux", () => {
    const retirees = reponsesRetirees(questions[0]);
    assert.equal(new Set(retirees).size, 2);
    assert.ok(!retirees.includes(questions[0].bonne));
    assert.equal(pointsQuestion(3, false), 30);
    assert.equal(pointsQuestion(3, true), 15);
  });

  test("score maximum et étoiles", () => {
    assert.deepEqual(niveaux.map((n) => scoreMaximum(tirerPartie(questions, n))), [150, 200, 250]);
    assert.deepEqual([0, 30, 90, 160, 200].map((p) => etoiles(p, 200)), [0, 1, 2, 3, 3]);
  });
});

test("la recherche ignore les accents et les majuscules", () => {
  const nom = (langue: Langue) => (jeu: Jeu) => TEXTES[langue].jeux[jeu.id].nom;
  assert.deepEqual(chercherJeux(JEUX, nom("fr"), " MELES", null).map((j) => j.id), ["mots-meles"]);
  assert.deepEqual(chercherJeux(JEUX, nom("en"), "word search", null).map((j) => j.id), ["mots-meles"]);
  assert.ok(chercherJeux(JEUX, nom("fr"), "", "Mémoire").every((j) => j.type === "Mémoire"));
});
