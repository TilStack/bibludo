import assert from "node:assert/strict";
import test from "node:test";
import {
  COTE_MAXIMUM, creerCroises, DOSAGE_CROISES, type MotACroiser, motTrouve, MOTS_PAR_GRILLE, pointsCroises,
} from "../lib/mots-croises.ts";
import { enLettres } from "../lib/mots-meles.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];

chaqueLangue((langue) => {
  const mots = lireContenu<MotACroiser[]>(langue, "mots-croises");

  test("chaque mot est unique, tient dans la grille et ne figure pas dans son indice", () => {
    assert.equal(new Set(mots.map((m) => enLettres(m.mot))).size, mots.length);
    for (const m of mots) {
      assert.match(enLettres(m.mot), /^[A-Z]{4,9}$/, m.mot);
      assert.match(m.reference, VERSET, m.mot);
      assert.ok(!enLettres(m.indice).split(/[^A-Z]+/).includes(enLettres(m.mot)), m.mot);
    }
  });

  test("chaque grille est complète, croisée et sans mot accidentel", () => {
    for (const niveau of niveaux) {
      for (let i = 0; i < 40; i++) {
        const { largeur, hauteur, lettres, mots: places } = creerCroises(mots, niveau);
        assert.ok(largeur <= COTE_MAXIMUM && hauteur <= COTE_MAXIMUM);
        assert.equal(lettres.length, largeur * hauteur);
        assert.equal(places.length, MOTS_PAR_GRILLE);
        assert.deepEqual([1, 2, 3].map((p) => places.filter((m) => m.niveau === p).length), DOSAGE_CROISES[niveau]);
        // Toute suite de deux lettres ou plus doit être un des mots, et rien d'autre.
        const lignes = Array.from({ length: hauteur }, (_, y) => lettres.slice(y * largeur, (y + 1) * largeur));
        const colonnes = Array.from({ length: largeur }, (_, x) => lignes.map((l) => l[x]));
        const lus = (rangs: string[][]) => rangs.flatMap((r) => r.map((l) => l || " ").join("").split(/ +/)).filter((s) => s.length > 1).sort();
        const attendus = (vertical: boolean) => places.filter((m) => m.vertical === vertical).map((m) => enLettres(m.mot)).sort();
        assert.deepEqual(lus(lignes), attendus(false));
        assert.deepEqual(lus(colonnes), attendus(true));
        for (const m of places) {
          assert.ok(motTrouve({ largeur, hauteur, lettres, mots: places }, m, lettres));
          assert.ok(places.some((autre) => autre !== m && autre.cases.some((c) => m.cases.includes(c))), m.mot);
          for (const autre of places) assert.ok(!enLettres(autre.indice).split(/[^A-Z]+/).includes(enLettres(m.mot)), m.mot);
        }
      }
    }
  });

  test("les mots jamais vus reviennent plus souvent que les mots déjà vus", () => {
    const premiere = creerCroises(mots, 1).mots.map((m) => m.mot);
    const seconde = creerCroises(mots, 1, premiere).mots.map((m) => m.mot);
    assert.ok(seconde.every((m) => !premiere.includes(m)));
  });

  test("points : vingt par mot, cinq de moins par lettre dévoilée", () => {
    assert.equal(pointsCroises(9, 0), 180);
    assert.equal(pointsCroises(4, 3), 65);
    assert.equal(pointsCroises(0, 4), 0);
  });
});
