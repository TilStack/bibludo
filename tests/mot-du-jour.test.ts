import assert from "node:assert/strict";
import test from "node:test";
import type { Langue } from "../lib/langues.ts";
import {
  clavierDuMot, grilleAPartager, lettresConnues, type MotADeviner, motDuJour, motsPossibles, noter, numeroDuJour, pointsMot, prolonger, SCORE_MAXIMUM,
} from "../lib/mot-du-jour.ts";
import { enLettres, type Theme } from "../lib/mots-meles.ts";
import { chaqueLangue, cite, motEcrit, lireContenu, VERSET } from "./langues.ts";

const motsDe = (langue: Langue) =>
  motsPossibles([...lireContenu<MotADeviner[]>(langue, "mots-croises"), ...lireContenu<Theme[]>(langue, "mots-meles").flatMap((t) => t.mots)], langue);

test("les lettres sont bien placées, mal placées ou absentes", () => {
  assert.deepEqual(noter("MANNE", "MANNE"), [2, 2, 2, 2, 2]);
  assert.deepEqual(noter("AMENE", "MANNE"), [1, 1, 0, 2, 2]);
  // Un seul A dans le mot : le deuxième A de l'essai est absent.
  assert.deepEqual(noter("ABACA", "MARIE"), [1, 0, 0, 0, 0]);
  assert.deepEqual(noter("SARAA", "MARIE"), [0, 2, 2, 0, 0]);
  assert.deepEqual(noter("以色列", "以斯帖"), [2, 0, 0]);
});

test("le clavier garde la meilleure note de chaque lettre", () => {
  const connues = lettresConnues(["AMENE", "MARIE"], "MANNE");
  assert.equal(connues.get("M"), 2);
  assert.equal(connues.get("R"), 0);
  assert.equal(connues.get("Z"), undefined);
});

test("le mot change chaque jour et chaque mot sort une fois par tour", () => {
  assert.equal(numeroDuJour(new Date(2027, 0, 2, 0, 1)) - numeroDuJour(new Date(2027, 0, 1, 23, 59)), 1);
  const mots = motsDe("fr");
  const jours = Array.from({ length: mots.length }, (_, i) => motDuJour(mots, 20_819 + i).mot);
  assert.equal(new Set(jours).size, mots.length);
  assert.equal(motDuJour(mots, 20_819).mot, motDuJour([...mots], 20_819).mot);
});

test("la série continue d'un jour à l'autre", () => {
  assert.deepEqual(prolonger(null, 10), { jour: 10, longueur: 1 });
  assert.deepEqual(prolonger({ jour: 9, longueur: 4 }, 10), { jour: 10, longueur: 5 });
  assert.deepEqual(prolonger({ jour: 10, longueur: 5 }, 10), { jour: 10, longueur: 5 });
  assert.deepEqual(prolonger({ jour: 8, longueur: 5 }, 10), { jour: 10, longueur: 1 });
});

test("chaque essai et l'indice coûtent des points", () => {
  assert.equal(pointsMot(1, false), SCORE_MAXIMUM);
  assert.equal(pointsMot(3, true), SCORE_MAXIMUM - 60);
  assert.equal(pointsMot(6, true), 10);
});

test("le résultat à partager ne montre pas le mot", () => {
  assert.equal(grilleAPartager(["AMENE", "MANNE"], "MANNE"), "🟨🟨⬜🟩🟩\n🟩🟩🟩🟩🟩");
});

chaqueLangue((langue) => {
  const mots = motsDe(langue);

  test("assez de mots pour deux mois, avec un indice qui ne donne pas la réponse", () => {
    assert.ok(mots.length >= 60, String(mots.length));
    for (const { mot, indice, reference } of mots) {
      assert.match(enLettres(mot), langue === "zh" ? motEcrit(langue, 3, 5) : motEcrit(langue, 4, 7), mot);
      assert.ok(!cite(indice, mot, langue), mot);
      assert.match(reference, VERSET, mot);
    }
  });

  test("le clavier composé contient toujours le mot", () => {
    for (const { mot } of mots) {
      const lettres = enLettres(mot);
      const clavier = clavierDuMot(lettres, mots, 7);
      assert.equal(new Set(clavier).size, clavier.length);
      for (const lettre of lettres) assert.ok(clavier.includes(lettre), mot);
    }
  });
});
