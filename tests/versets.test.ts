import assert from "node:assert/strict";
import test from "node:test";
import type { Niveau } from "../lib/quiz.ts";
import {
  decouper, DOSAGE_VERSETS, malPlaces, pointsVerset, solution, tirerVersets, type Verset, VERSETS_PAR_PARTIE,
} from "../lib/versets.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];

chaqueLangue((langue) => {
  const versets = lireContenu<Verset[]>(langue, "versets");

  test("chaque verset est unique, avec assez de trous et autant de mots en trop", () => {
    assert.equal(new Set(versets.map((v) => v.id)).size, versets.length);
    for (const v of versets) {
      const mots = solution(v.texte);
      assert.equal(mots.length, v.niveau === 3 ? 4 : 3, v.id);
      assert.equal(v.intrus.length, mots.length, v.id);
      assert.equal(new Set([...mots, ...v.intrus]).size, mots.length * 2, v.id);
      assert.match(v.reference, VERSET, v.id);
    }
  });

  test("un mot à trouver n'apparaît pas ailleurs dans le verset", () => {
    for (const v of versets) {
      const reste = v.texte.replace(/\[[^\]]+\]/g, " ").toLowerCase().split(/[^\p{L}-]+/u);
      for (const mot of solution(v.texte)) assert.ok(!reste.includes(mot.toLowerCase()), `${v.id} : ${mot}`);
    }
  });

  test("le découpage garde tout le verset et numérote les trous", () => {
    for (const v of versets) {
      const mots = solution(v.texte);
      const lignes = decouper(v.texte);
      const recolle = lignes.map((l) => l.map((m) => m.avant + (m.trou === undefined ? "" : mots[m.trou]) + m.apres).join(" ")).join("\n");
      assert.equal(recolle.replaceAll("\u00a0", " "), v.texte.replace(/[[\]]/g, ""), v.id);
      assert.deepEqual(lignes.flat().flatMap((m) => m.trou ?? []), mots.map((_, i) => i), v.id);
    }
  });

  test("un mot mal placé est repéré", () => {
    const texte = "Je [puis] [tout] par celui qui me [fortifie].";
    assert.deepEqual(malPlaces(texte, ["puis", "tout", "fortifie"]), []);
    assert.deepEqual(malPlaces(texte, ["tout", "puis", "fortifie"]), [0, 1]);
    assert.deepEqual(malPlaces(texte, ["puis", null, "rien"]), [1, 2]);
  });

  test("chaque essai raté coûte dix points, sans descendre sous dix", () => {
    assert.deepEqual([0, 1, 2, 3, 9].map(pointsVerset), [30, 20, 10, 10, 10]);
  });

  test("une partie suit le dosage, et les versets jamais vus passent d'abord", () => {
    for (const niveau of niveaux) {
      const partie = tirerVersets(versets, niveau);
      assert.equal(partie.length, VERSETS_PAR_PARTIE);
      assert.deepEqual([1, 2, 3].map((p) => partie.filter((v) => v.niveau === p).length), DOSAGE_VERSETS[niveau]);
      for (const v of partie) assert.deepEqual(new Set(v.mots), new Set([...solution(v.texte), ...v.intrus]));
      const vus = partie.map((v) => v.id);
      assert.ok(tirerVersets(versets, niveau, vus).every((v) => !vus.includes(v.id)));
    }
  });
});
