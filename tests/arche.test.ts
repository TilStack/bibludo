import assert from "node:assert/strict";
import test from "node:test";
import {
  casesDe, type Chargement, completer, formeTournee, HAUTEUR, occupation, pointsArche, preparerArche, REGLES, rentre, SCORE_MAXIMUM,
} from "../lib/arche.ts";
import type { Niveau } from "../lib/quiz.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];

test("les animaux remplissent l'arche exactement, à chaque niveau", () => {
  for (const niveau of NIVEAUX) {
    for (let i = 0; i < 30; i++) {
      const plan = preparerArche(niveau);
      assert.equal(plan.pieces.length, REGLES[niveau].grands + 3);
      const solution = completer(plan);
      assert.ok(solution);
      const cases = occupation(plan, solution);
      assert.equal(cases.length, REGLES[niveau].largeur * HAUTEUR);
      assert.ok(cases.every((c) => c !== null));
      assert.equal(new Set(cases).size, plan.pieces.length);
    }
  }
});

test("une pièce tourne et revient à sa forme", () => {
  const piece = { animal: "Lion", couleur: "", forme: ["#.", "#.", "##"] } as const;
  assert.deepEqual(formeTournee(piece, 1), ["###", "#.."]);
  assert.deepEqual(formeTournee(piece, 4), piece.forme);
  assert.deepEqual(casesDe(piece, { case: 0, tour: 0 }, 6), [0, 6, 12, 13]);
  assert.equal(casesDe(piece, { case: 5, tour: 0 }, 6), null);
  assert.equal(casesDe(piece, { case: 12, tour: 0 }, 6), null);
});

test("une pièce ne recouvre pas les autres, mais peut reprendre sa propre place", () => {
  const plan = preparerArche(1);
  const solution = completer(plan)!;
  const [premier, deuxieme] = Object.keys(solution).map(Number);
  assert.ok(rentre(plan, solution, premier, solution[premier]));
  assert.ok(!rentre(plan, solution, premier, solution[deuxieme]));
});

test("l'aide complète un chargement commencé sans y toucher, ou reconnaît une impasse", () => {
  const plan = preparerArche(1);
  const [numero, pose] = Object.entries(completer(plan)!)[0];
  const debut: Chargement = { [numero]: pose };
  assert.deepEqual(completer(plan, debut)?.[+numero], pose);

  const colombe = plan.pieces.findIndex((p) => p.animal === "Colombe");
  const tortue = plan.pieces.findIndex((p) => p.animal === "Tortue");
  // La première case reste seule dans son coin : aucun animal n'est assez petit.
  const impasse: Chargement = { [colombe]: { case: 1, tour: 0 }, [tortue]: { case: 7, tour: 1 } };
  assert.equal(occupation(plan, impasse)[0], null);
  assert.equal(completer(plan, impasse), null);
});

test("les reprises et les aides coûtent des points", () => {
  assert.equal(pointsArche(8, 8, 0), SCORE_MAXIMUM);
  assert.equal(pointsArche(8, 11, 0), SCORE_MAXIMUM - 15);
  assert.equal(pointsArche(8, 60, 0), 30);
});
