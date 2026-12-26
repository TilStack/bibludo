import assert from "node:assert/strict";
import test from "node:test";
import { composer, FREQUENCES, notesDuTour, PIERRES, pointsApres, scoreMaximum, TOURS } from "../lib/jericho.ts";
import type { Niveau } from "../lib/quiz.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];

test("la sonnerie suffit au dernier tour et s'allonge d'une note à chaque tour", () => {
  for (const niveau of NIVEAUX) {
    const sonnerie = composer(niveau);
    assert.equal(sonnerie.length, notesDuTour(TOURS, niveau));
    assert.ok(sonnerie.every((note) => note in FREQUENCES));
    assert.equal(notesDuTour(2, niveau) - notesDuTour(1, niveau), 1);
  }
});

test("chaque note réussie compte", () => {
  assert.equal(pointsApres(0, 1), 0);
  assert.equal(pointsApres(2, 1), 50);
  assert.deepEqual(NIVEAUX.map(scoreMaximum), [280, 350, 420]);
});

test("des pierres tombent à chaque tour, et toutes au septième", () => {
  for (let tour = 1; tour <= TOURS; tour++) assert.ok(PIERRES.some((p) => p.tombe === tour), String(tour));
  assert.ok(PIERRES.every((p) => p.tombe >= 1 && p.tombe <= TOURS));
});

test("aucune pierre ne recouvre la maison de Rahab", () => {
  assert.ok(PIERRES.every((p) => p.x + 76 <= 508 || p.x >= 612));
});
