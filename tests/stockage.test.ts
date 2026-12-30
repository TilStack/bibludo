import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { fusionner } from "../lib/fusion.ts";
import { ecrire, lire, toutLire, toutRemplacer } from "../lib/stockage.ts";

/** Assez du `localStorage` pour ces tests : ses clés sont ses propriétés, comme dans un navigateur. */
class FauxStockage {
  getItem(cle: string) { return Object.hasOwn(this, cle) ? (this as unknown as Record<string, string>)[cle] : null; }
  setItem(cle: string, valeur: string) { Object.assign(this, { [cle]: valeur }); }
  removeItem(cle: string) { Reflect.deleteProperty(this, cle); }
}

describe("stockage", () => {
  beforeEach(() => { Object.defineProperty(globalThis, "localStorage", { value: new FauxStockage(), configurable: true }); });

  it("relit ce qui a été écrit, et la valeur par défaut sinon", () => {
    ecrire("bibludo.quiz.records", { 0: 90 });
    assert.deepEqual(lire("bibludo.quiz.records", {}), { 0: 90 });
    assert.equal(lire("bibludo.absent", 3), 3);
    localStorage.setItem("bibludo.abime", "{");
    assert.equal(lire("bibludo.abime", 3), 3);
  });

  it("rassemble et remplace les données de Bibludo sans toucher aux autres", () => {
    localStorage.setItem("autre", "1");
    localStorage.setItem("bibludo.abime", "{");
    ecrire("bibludo.quiz.vues", ["a"]);
    assert.deepEqual(toutLire(), { "bibludo.quiz.vues": ["a"] });
    toutRemplacer({ "bibludo.memory.records": { 1: 5 }, intrus: 1 });
    assert.deepEqual(toutLire(), { "bibludo.memory.records": { 1: 5 } });
    assert.equal(localStorage.getItem("autre"), "1");
    assert.equal(localStorage.getItem("intrus"), null);
  });
});

describe("fusion de deux appareils", () => {
  const fusion = (cle: string, ici: unknown, ailleurs: unknown) => fusionner({ [cle]: ici }, { [cle]: ailleurs })[cle];

  it("garde le meilleur score de chaque niveau", () => {
    assert.deepEqual(fusion("bibludo.quiz.records", { 0: 90, 1: 40 }, { 0: 70, 2: 10 }), { 0: 90, 1: 40, 2: 10 });
    assert.deepEqual(fusion("bibludo.quiz.records", { 0: 90 }, { 0: "beaucoup" }), { 0: 90 });
  });

  it("réunit les questions vues, celles d'ici en dernier", () => {
    assert.deepEqual(fusion("bibludo.quiz.vues", ["a", "b"], ["c", "a"]), ["c", "a", "b"]);
  });

  it("garde la série et la partie du jour les plus avancées, dans les deux sens", () => {
    const [courte, longue, hier] = [{ jour: 10, longueur: 1 }, { jour: 10, longueur: 4 }, { jour: 9, longueur: 8 }];
    for (const [a, b] of [[courte, longue], [longue, courte], [hier, longue], [longue, hier]]) assert.equal(fusion("bibludo.mot-du-jour.serie", a, b), longue);
    const [debut, suite] = [{ jour: 10, mot: "NOE", essais: ["a"], indice: false }, { jour: 10, mot: "NOE", essais: ["a", "b"], indice: true }];
    assert.equal(fusion("bibludo.mot-du-jour.fr", debut, suite), suite);
    assert.equal(fusion("bibludo.mot-du-jour.fr", suite, debut), suite);
  });

  it("garde le chantier de la muraille le plus avancé de chaque niveau, dans les deux sens", () => {
    const [court, long] = [{ portes: 2, points: 90, reserve: 0 }, { portes: 3, points: 60, reserve: 4 }];
    assert.deepEqual(fusion("bibludo.muraille.chantier", { 0: court, 1: long }, { 0: long, 1: court, 2: court }), { 0: long, 1: long, 2: court });
  });

  it("garde les réglages de cet appareil et ce qui n'existe que d'un côté", () => {
    assert.deepEqual(fusionner({ "bibludo.reglages": { niveau: 2 } }, { "bibludo.reglages": { niveau: 0 }, "bibludo.arche.records": { 0: 5 } }), {
      "bibludo.reglages": { niveau: 2 }, "bibludo.arche.records": { 0: 5 },
    });
  });
});
