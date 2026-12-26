import assert from "node:assert/strict";
import test from "node:test";
import { estSorti, type Filet, FILETS, pointsPrise, position, preparerPeche, scoreMaximum, tailleTexte, versetsManques, VITESSES } from "../lib/peche.ts";
import { chaqueLangue, lireContenu } from "./langues.ts";

const filets = lireContenu<Filet[]>("fr", "peche");

test("trois filets, et ceux déjà pêchés passent en dernier", () => {
  const vus = filets.slice(0, filets.length - FILETS).map((f) => f.id);
  const peches = preparerPeche(filets, false, vus);
  assert.equal(peches.length, FILETS);
  assert.ok(peches.every((p) => !vus.includes(p.filet.id)));
  assert.ok(peches.every((p) => p.poissons.length === p.filet.bons.length + p.filet.intrus.length));
});

test("tous les poissons partent hors de l'eau et finissent par sortir", () => {
  for (const { poissons } of preparerPeche(filets, false)) {
    for (const poisson of poissons) {
      assert.ok(poisson.depart >= 100);
      assert.ok(estSorti(position(poisson, 60, 0, 0)));
    }
  }
  assert.ok(VITESSES[0] < VITESSES[1] && VITESSES[1] < VITESSES[2]);
});

test("en version calme, huit poissons à des places différentes", () => {
  for (const { poissons } of preparerPeche(filets, true)) {
    assert.equal(poissons.length, 8);
    assert.equal(poissons.filter((p) => p.bon).length, 5);
    assert.equal(new Set(poissons.map((p) => `${p.ligne}-${p.depart}`)).size, 8);
    assert.ok(poissons.every((p) => p.depart >= 0 && p.depart < 60));
  }
});

test("les prises d'affilée rapportent de plus en plus", () => {
  assert.deepEqual([0, 1, 5, 9].map(pointsPrise), [5, 6, 10, 10]);
  const [peche] = preparerPeche(filets.filter((f) => f.bons.length === 6), false);
  assert.equal(scoreMaximum([peche]), 5 + 6 + 7 + 8 + 9 + 10);
});

test("le bilan ne garde que les versets des mots manqués", () => {
  const filet = filets.find((f) => f.id === "apotres")!;
  assert.deepEqual(versetsManques(filet, []), []);
  assert.deepEqual(versetsManques(filet, ["André", "Thomas", "Philippe"]).map((v) => v.bons), [["André"], ["Thomas", "Philippe"]]);
});

chaqueLangue((langue) => {
  test("chaque bon mot a son verset, un seul", () => {
    for (const { id, bons, versets } of lireContenu<Filet[]>(langue, "peche")) {
      assert.deepEqual(versets.flatMap((v) => v.bons).sort(), [...bons].sort(), id);
      assert.ok(versets.every((v) => /\d$/.test(v.reference) && v.texte.length > 5 && v.texte.length < 180), id);
    }
  });

  test("aucun intrus parmi les bons, et des mots qui tiennent sur un poisson", () => {
    for (const { id, titre, reference, bons, intrus } of lireContenu<Filet[]>(langue, "peche")) {
      assert.ok(titre && reference, id);
      assert.ok(bons.length >= 5 && intrus.length >= 5, id);
      assert.equal(new Set([...bons, ...intrus]).size, bons.length + intrus.length, id);
      for (const mot of [...bons, ...intrus]) assert.ok(tailleTexte(mot) > 0.6, mot);
    }
  });
});
