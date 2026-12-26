import assert from "node:assert/strict";
import test from "node:test";
import { ANGLE, FORCE, FRONDE, lancer, PIERRES, pointsDavid, preparerEpreuves, viserAvec } from "../lib/david.ts";
import type { Niveau } from "../lib/quiz.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];

test("chaque pierre peut toucher le front de Goliath, à chaque niveau", () => {
  const possibles = NIVEAUX.map((niveau) =>
    preparerEpreuves(niveau).map((epreuve) => {
      let gagnants = 0;
      for (let angle = ANGLE.min; angle <= ANGLE.max; angle++) {
        for (let force = FORCE.min; force <= FORCE.max; force++) {
          if (lancer({ angle, force }, epreuve, niveau).issue === "front") gagnants++;
        }
      }
      return gagnants;
    }),
  );
  for (const gagnants of possibles.flat()) assert.ok(gagnants >= 30, String(gagnants));
  // Plus le niveau monte, moins il y a de bons réglages.
  const [facile, moyen, difficile] = possibles.map((g) => Math.max(...g));
  assert.ok(facile > moyen && moyen > difficile);
});

test("la première pierre part sans vent, les autres au hasard", () => {
  for (const niveau of NIVEAUX) {
    const epreuves = preparerEpreuves(niveau);
    assert.equal(epreuves.length, PIERRES);
    assert.equal(epreuves[0].vent, 0);
    assert.ok(epreuves.slice(1).every((e) => e.vent !== 0));
  }
});

test("un tir trop faible tombe avant Goliath", () => {
  assert.equal(lancer({ angle: 5, force: 10 }, { vent: 0, bouclier: 330 }, 1).issue, "court");
});

test("le doigt règle le tir, derrière David comme devant lui", () => {
  assert.deepEqual(viserAvec({ x: FRONDE.x - 80, y: FRONDE.y + 80 }), { angle: 45, force: 71 });
  assert.equal(viserAvec({ x: FRONDE.x + 200, y: FRONDE.y - 200 }).angle, 45);
  assert.deepEqual(viserAvec({ x: FRONDE.x - 900, y: FRONDE.y - 50 }), { angle: ANGLE.min, force: FORCE.max });
});

test("chaque pierre manquée coûte des points", () => {
  assert.deepEqual([0, 1, 4].map(pointsDavid), [100, 85, 40]);
});
