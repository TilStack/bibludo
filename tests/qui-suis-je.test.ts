import assert from "node:assert/strict";
import test from "node:test";
import {
  DOSAGE_PERSONNAGES, enjeu, INDICES, type Personnage, PERSONNAGES_PAR_PARTIE,
  SCORE_MAXIMUM, tirerPersonnages,
} from "../lib/qui-suis-je.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];

chaqueLangue((langue) => {
  const personnages = lireContenu<Personnage[]>(langue, "personnages");

  test("chaque personnage a cinq indices, sept autres noms et ses références", () => {
    assert.equal(new Set(personnages.map((p) => p.id)).size, personnages.length);
    for (const p of personnages) {
      assert.equal(new Set([p.nom, ...p.suspects]).size, 8, p.nom);
      assert.equal(new Set(p.indices.map((i) => i.texte)).size, INDICES, p.nom);
      assert.ok(p.explication, p.nom);
      for (const i of p.indices) {
        assert.match(i.reference, VERSET, p.nom);
        assert.ok(!new RegExp(`(^|[^\\p{L}])${p.nom}([^\\p{L}]|$)`, "u").test(i.texte), `${p.nom} est nommé dans son indice`);
      }
    }
  });

  test("une partie compte cinq personnages, selon le dosage du niveau", () => {
    for (const niveau of niveaux) {
      const partie = tirerPersonnages(personnages, niveau);
      assert.equal(partie.length, PERSONNAGES_PAR_PARTIE);
      assert.deepEqual([1, 2, 3].map((p) => partie.filter((x) => x.niveau === p).length), DOSAGE_PERSONNAGES[niveau]);
      for (const p of partie) assert.deepEqual([...p.noms].sort(), [p.nom, ...p.suspects].sort());
    }
  });

  test("les personnages jamais vus passent avant les anciens", () => {
    for (const niveau of niveaux) {
      const vus = tirerPersonnages(personnages, niveau).map((p) => p.id);
      assert.ok(tirerPersonnages(personnages, niveau, vus).every((p) => !vus.includes(p.id)));
    }
  });

  test("chaque indice dévoilé coûte dix points", () => {
    assert.deepEqual([1, 2, 3, 4, 5].map(enjeu), [50, 40, 30, 20, 10]);
    assert.equal(SCORE_MAXIMUM, 250);
  });
});
