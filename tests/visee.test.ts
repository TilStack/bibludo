import assert from "node:assert/strict";
import test from "node:test";
import type { Niveau } from "../lib/quiz.ts";
import { ANGLE, balancement, FORCE, type IdScene, lancer, MAIN, preparerEpreuves, REGLES, SCENES, SCORE_MAXIMUM, viserAvec } from "../lib/visee.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];

/** Combien de réglages touchent la cible, un angle et une force sur deux. */
function gagnants(scene: IdScene, niveau: Niveau, vent: number, phase: number, immobile = false) {
  let total = 0;
  for (let angle = ANGLE.min; angle <= ANGLE.max; angle++) {
    for (let force = FORCE.min; force <= FORCE.max; force += 2) {
      if (lancer({ angle, force }, { scene, vent, phase }, niveau, 0, immobile).issue === "cible") total++;
    }
  }
  return total;
}

test("chaque cible peut être touchée, et de plus en plus difficilement", () => {
  for (const scene of SCENES) {
    const parNiveau = NIVEAUX.map((niveau) => {
      const vent = scene === "fenetre" ? 0 : REGLES[niveau].vent;
      const chances = [-vent, vent].map((v) => [0, 0.25, 0.5, 0.75].reduce((total, phase) => total + gagnants(scene, niveau, v, phase), 0));
      assert.ok(chances.every((n) => n >= 20), `${scene} ${niveau} ${chances}`);
      return chances[0] + chances[1];
    });
    assert.ok(parNiveau[0] > parNiveau[1] && parNiveau[1] > parNiveau[2], `${scene} ${parNiveau}`);
  }
});

test("sans animation, les cinq cibles immobiles restent possibles", () => {
  for (const niveau of NIVEAUX) {
    for (const { scene, vent, phase } of preparerEpreuves(niveau, true)) assert.ok(gagnants(scene, niveau, vent, phase, true) >= 3, `${scene} ${niveau}`);
  }
});

test("cinq scènes dans l'ordre, du vent partout sauf dans la chambre d'Élisée", () => {
  const epreuves = preparerEpreuves(1);
  assert.deepEqual(epreuves.map((e) => e.scene), [...SCENES]);
  assert.ok(epreuves.every((e) => (e.scene === "fenetre") === (e.vent === 0) && Math.abs(e.vent) <= REGLES[1].vent));
  assert.equal(SCORE_MAXIMUM, 100);
});

test("la cible bouge pendant le vol", () => {
  const epreuve = { scene: "goliath", vent: 0, phase: 0 } as const;
  assert.equal(balancement(epreuve, 0, 1), 0);
  assert.ok(balancement(epreuve, REGLES[1].periode / 4, 1) > 0.99);
  const visee = { angle: 60, force: 70 };
  assert.equal(lancer(visee, epreuve, 1, 0).trajet[0].x, lancer(visee, epreuve, 1, 2).trajet[0].x);
});

test("un tir trop faible tombe avant la cible, dans chaque scène", () => {
  for (const scene of SCENES) assert.equal(lancer({ angle: 5, force: 10 }, { scene, vent: 0, phase: 0 }, 1).issue, "court", scene);
});

test("le doigt règle le tir, derrière le tireur comme devant lui", () => {
  assert.deepEqual(viserAvec({ x: MAIN.x - 80, y: MAIN.y + 80 }), { angle: 45, force: 71 });
  assert.equal(viserAvec({ x: MAIN.x + 200, y: MAIN.y - 200 }).angle, 45);
  assert.deepEqual(viserAvec({ x: MAIN.x - 900, y: MAIN.y - 50 }), { angle: ANGLE.min, force: FORCE.max });
});
