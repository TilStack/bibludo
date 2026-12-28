import assert from "node:assert/strict";
import test from "node:test";
import { PerspectiveCamera } from "three";
import { CHAMP, construireMaison, meilleureVue, orientation, RAYON, visibilite } from "../lib/maison-scene.ts";
import { CACHETTES, type FicheObjet, horloge, OBJETS, preparerMaison, REGLES, scoreFinal, scoreMaximum, VIES } from "../lib/maison.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];

test("chaque objet a sa cachette, au mur ou posé, jamais deux au même endroit", () => {
  for (const niveau of NIVEAUX) {
    for (let essai = 0; essai < 100; essai++) {
      const places = preparerMaison(niveau);
      assert.equal(places.filter((p) => !p.garder).length, REGLES[niveau].retirer);
      assert.equal(places.filter((p) => p.garder).length, REGLES[niveau].garder);
      assert.equal(new Set(places.map((p) => p.cachette.id)).size, places.length);
      for (const { objet, cachette } of places) assert.equal(cachette.support, OBJETS.find((o) => o.id === objet)!.support);
    }
  }
});

test("rien de très caché en facile, rien d'évident à retirer en difficile", () => {
  for (let essai = 0; essai < 100; essai++) {
    assert.ok(preparerMaison(0).every((p) => p.garder || p.cachette.difficulte < 3));
    assert.ok(preparerMaison(2).every((p) => p.garder || p.cachette.difficulte > 1));
  }
});

test("dans chaque cachette, un objet se voit et se touche en tournant la maison", () => {
  const camera = new PerspectiveCamera(CHAMP, 1, 0.1, 100);
  camera.position.z = RAYON / Math.sin((CHAMP / 2) * (Math.PI / 180));
  camera.updateMatrixWorld();
  // Les plus larges, les plus minces et les plus hauts : les autres tiennent entre les trois.
  const temoins = OBJETS.filter((o) => o.support === "mur" || ["pain", "ivresse", "orgueil"].includes(o.id));
  for (const cachette of CACHETTES) {
    for (const { id, garder } of temoins.filter((o) => o.support === cachette.support)) {
      const maison = construireMaison([{ objet: id, garder, cachette }]);
      const vue = meilleureVue(id, camera, maison);
      assert.ok(vue.points >= 3, `${id}, ${cachette.id} : ${vue.points}`);
      if (cachette.difficulte === 1) {
        // Visible dès le départ : de face, ou en tournant à peine.
        const deface = [-30, -15, 0, 15, 30].map((degres) => {
          maison.pivot.quaternion.copy(orientation((degres * Math.PI) / 180, 0.1));
          return visibilite(id, camera, maison);
        });
        assert.ok(Math.max(...deface) >= 1, `${id}, ${cachette.id} n'est pas visible de face`);
      }
    }
  }
});

test("le score compte les objets, les coups de lampe et les vies d'une maison propre", () => {
  for (const niveau of NIVEAUX) assert.equal(scoreFinal(REGLES[niveau].retirer, 0, VIES, true), scoreMaximum(niveau));
  assert.equal(scoreFinal(4, 1, 2, false), 35);
  assert.equal(scoreFinal(0, 3, 0, false), 0);
  assert.deepEqual([horloge(240), horloge(65.9), horloge(0)], ["4:00", "1:05", "0:00"]);
});

chaqueLangue((langue) => {
  test("chaque objet a son nom et son verset", () => {
    const fiches = lireContenu<FicheObjet[]>(langue, "maison");
    assert.deepEqual(fiches.map((f) => f.id), OBJETS.map((o) => o.id));
    assert.equal(new Set(fiches.map((f) => f.nom)).size, fiches.length);
    for (const { id, nom, objet, reference, verset } of fiches) {
      assert.ok(nom.length <= 26 && objet && objet.length <= 28 && VERSET.test(reference), id);
      assert.ok(verset.length > 5 && verset.length < 150, id);
    }
  });
});
