import assert from "node:assert/strict";
import test from "node:test";
import { type Carte, compter, equipeDe, gagnante, MANCHES, melangerCartes, REGLES } from "../lib/deviner.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu } from "./langues.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];

test("les deux équipes jouent autant de manches", () => {
  const manches = Array.from({ length: MANCHES }, (_, i) => equipeDe(i));
  assert.equal(manches.filter((e) => e === 0).length, manches.filter((e) => e === 1).length);
});

test("un mot trouvé rapporte un point, un mot interdit en retire un", () => {
  assert.deepEqual(compter([2, 1], 0, "trouve"), [3, 1]);
  assert.deepEqual(compter([2, 1], 1, "passe"), [2, 1]);
  assert.deepEqual(compter([2, 1], 1, "interdit"), [2, 0]);
  assert.deepEqual(compter([2, 0], 1, "interdit"), [2, 0]);
  assert.deepEqual([gagnante([3, 1]), gagnante([1, 3]), gagnante([2, 2])], [0, 1, null]);
});

chaqueLangue((langue) => {
  const cartes = lireContenu<Carte[]>(langue, "deviner");

  test("chaque carte a cinq mots interdits qui ne sont pas dans le mot à deviner", () => {
    assert.equal(new Set(cartes.map((c) => c.id)).size, cartes.length);
    assert.equal(new Set(cartes.map((c) => c.mot)).size, cartes.length);
    for (const { mot, interdits } of cartes) {
      assert.equal(new Set(interdits).size, 5, mot);
      for (const interdit of interdits) assert.ok(!mot.toLowerCase().includes(interdit.toLowerCase()), `${mot} : ${interdit}`);
    }
  });

  test("le paquet suit le niveau, et les cartes déjà vues passent en dernier", () => {
    for (const niveau of NIVEAUX) {
      const paquet = melangerCartes(cartes, niveau);
      assert.ok(paquet.length >= 30);
      assert.ok(paquet.every((c) => c.interdits.length === REGLES[niveau].interdits && REGLES[niveau].niveaux.includes(c.niveau)));
      const vues = paquet.slice(0, 20).map((c) => c.id);
      assert.deepEqual(melangerCartes(cartes, niveau, vues).slice(-20).map((c) => c.id), vues);
    }
  });
});
