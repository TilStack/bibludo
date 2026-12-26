import assert from "node:assert/strict";
import test from "node:test";
import { AIRS, airsPossibles, choisirAir, FREQUENCES, notesDuTour, PIERRES, pointsApres, REGLES, scoreMaximum, TOURS } from "../lib/jericho.ts";
import type { Niveau } from "../lib/quiz.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];

test("au moins trois airs par niveau, jouables avec ses trompettes et assez longs", () => {
  for (const niveau of NIVEAUX) {
    const airs = airsPossibles(niveau);
    assert.ok(airs.length >= 3, String(niveau));
    for (const air of airs) {
      assert.ok(AIRS[air].length >= notesDuTour(TOURS, niveau));
      assert.ok(AIRS[air].every(({ note, duree }) => note >= 0 && note < REGLES[niveau].trompettes && duree >= 0.5), air);
    }
    assert.equal(notesDuTour(2, niveau) - notesDuTour(1, niveau), 1);
  }
  assert.equal(FREQUENCES.length, 8);
});

test("un air jamais joué passe avant les autres", () => {
  const [nouveau, ...vus] = airsPossibles(1);
  assert.equal(choisirAir(1, vus), nouveau);
});

test("chaque note réussie compte", () => {
  assert.equal(pointsApres(0, 1), 0);
  assert.equal(pointsApres(2, 1), 110);
  assert.deepEqual(NIVEAUX.map(scoreMaximum), [420, 560, 770]);
});

test("des pierres tombent à chaque tour, et toutes au septième", () => {
  for (let tour = 1; tour <= TOURS; tour++) assert.ok(PIERRES.some((p) => p.tombe === tour), String(tour));
  assert.ok(PIERRES.every((p) => p.tombe >= 1 && p.tombe <= TOURS));
});

test("aucune pierre ne recouvre la maison de Rahab", () => {
  assert.ok(PIERRES.every((p) => p.x + 76 <= 508 || p.x >= 612));
});
