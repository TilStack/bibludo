import assert from "node:assert/strict";
import test from "node:test";
import { DOSAGE, type Niveau } from "../lib/quiz.ts";
import {
  type Affirmation, AFFIRMATIONS_PAR_PARTIE, pointsSerie, SCORE_MAXIMUM, tirerAffirmations,
} from "../lib/vrai-faux.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];

chaqueLangue((langue) => {
  const affirmations = lireContenu<Affirmation[]>(langue, "vrai-faux");

  test("chaque affirmation est unique, expliquée et référencée", () => {
    assert.equal(new Set(affirmations.map((a) => a.id)).size, affirmations.length);
    assert.equal(new Set(affirmations.map((a) => a.affirmation)).size, affirmations.length);
    for (const a of affirmations) {
      assert.equal(typeof a.vrai, "boolean", a.id);
      assert.ok(a.explication, a.id);
      assert.match(a.reference, VERSET, a.id);
    }
  });

  test("chaque niveau compte autant de vraies que de fausses affirmations", () => {
    for (const palier of [1, 2, 3]) {
      const liste = affirmations.filter((a) => a.niveau === palier);
      assert.equal(liste.filter((a) => a.vrai).length, liste.length / 2, `niveau ${palier}`);
    }
  });

  test("une partie compte dix affirmations, selon le dosage du niveau", () => {
    for (const niveau of niveaux) {
      const partie = tirerAffirmations(affirmations, niveau);
      assert.equal(partie.length, AFFIRMATIONS_PAR_PARTIE);
      assert.deepEqual([1, 2, 3].map((p) => partie.filter((a) => a.niveau === p).length), DOSAGE[niveau]);
    }
  });

  test("les affirmations jamais vues passent avant les anciennes", () => {
    for (const niveau of niveaux) {
      const vues = tirerAffirmations(affirmations, niveau).map((a) => a.id);
      assert.ok(tirerAffirmations(affirmations, niveau, vues).every((a) => !vues.includes(a.id)));
    }
  });

  test("une série rapporte de plus en plus, jusqu'à trente points", () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 10].map(pointsSerie), [10, 15, 20, 25, 30, 30, 30]);
    assert.equal(SCORE_MAXIMUM, 250);
  });
});
