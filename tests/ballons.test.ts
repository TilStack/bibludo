import assert from "node:assert/strict";
import test from "node:test";
import { DISTANCE, estEnvole, hauteur, MANCHES, POINTS_COEUR, preparerBallons, scoreMaximum, tailleTexte, type Theme, VITESSES } from "../lib/ballons.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const themes = lireContenu<Theme[]>("fr", "ballons");
const NIVEAUX: Niveau[] = [0, 1, 2];

test("chaque niveau a ses thèmes, et ceux déjà joués passent en dernier", () => {
  for (const niveau of NIVEAUX) {
    const duNiveau = themes.filter((t) => t.niveau === niveau + 1);
    assert.ok(duNiveau.length >= 5);
    const vus = duNiveau.slice(0, duNiveau.length - MANCHES).map((t) => t.id);
    const manches = preparerBallons(themes, niveau, false, vus);
    assert.equal(manches.length, MANCHES);
    assert.ok(manches.every(({ theme }) => theme.niveau === niveau + 1 && !vus.includes(theme.id)));
  }
});

test("deux ballons qui se suivent ne se chevauchent jamais", () => {
  for (let essai = 0; essai < 200; essai++) {
    for (const { ballons } of preparerBallons(themes, 0, false)) {
      assert.ok(ballons.every((b) => b.place >= 0 && b.place <= 1));
      for (let i = 1; i < ballons.length; i++) assert.ok(Math.abs(ballons[i].place - ballons[i - 1].place) >= DISTANCE - 1e-9);
    }
  }
});

test("un ballon doré par manche, et tous finissent par s'envoler", () => {
  for (const { theme, ballons } of preparerBallons(themes, 0, false)) {
    assert.equal(ballons.length, theme.cibles.length + theme.autres.length + 1);
    assert.equal(ballons.filter((b) => b.genre === "coeur").length, 1);
    assert.ok(ballons.every((b) => b.depart >= 100 && estEnvole(hauteur(b, 60, 0, 0))));
  }
  assert.ok(VITESSES[0] < VITESSES[1] && VITESSES[1] < VITESSES[2]);
});

test("en version calme, neuf ballons à des places différentes, tous visibles", () => {
  for (const { ballons } of preparerBallons(themes, 2, true)) {
    assert.equal(ballons.length, 9);
    assert.equal(ballons.filter((b) => b.genre === "cible").length, 5);
    assert.equal(new Set(ballons.map((b) => `${b.place}-${b.depart}`)).size, 9);
    assert.ok(ballons.every((b) => b.depart >= 0 && b.depart <= 70));
  }
});

test("le score maximum compte la série et les ballons dorés", () => {
  const [manche] = preparerBallons(themes, 0, false);
  assert.equal(scoreMaximum([manche]), 5 + 6 + 7 + 8 + 9 + 10 + POINTS_COEUR);
});

chaqueLangue((langue) => {
  test("six mots de chaque côté, sans doublon, et qui tiennent sur un ballon", () => {
    for (const { id, titre, garde, reference, verset, cibles, autres } of lireContenu<Theme[]>(langue, "ballons")) {
      assert.ok(titre && garde && VERSET.test(reference), id);
      assert.ok(verset.length > 5 && verset.length < 180, id);
      assert.deepEqual([cibles.length, autres.length], [6, 6], id);
      assert.equal(new Set([...cibles, ...autres]).size, 12, id);
      for (const mot of [...cibles, ...autres]) assert.ok(tailleTexte(mot) > 0.6, mot);
    }
  });
});
