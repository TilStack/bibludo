import assert from "node:assert/strict";
import test from "node:test";
import { distribuer, type EtatMemory, PAIRES, pointsMemory, retourner } from "../lib/memory.ts";
import { etoiles, type Niveau } from "../lib/quiz.ts";

const depart: EtatMemory = { cartes: ["Lion", "Ours", "Lion", "Ours"], trouvees: [], ouvertes: [], essais: 0 };
const jouer = (...positions: number[]) => positions.reduce(retourner, depart);

test("chaque animal distribué a exactement deux cartes", () => {
  for (const niveau of [0, 1, 2] as Niveau[]) {
    const cartes = distribuer(niveau);
    assert.equal(cartes.length, PAIRES[niveau] * 2);
    assert.equal(new Set(cartes).size, PAIRES[niveau]);
    for (const animal of cartes) assert.equal(cartes.filter((c) => c === animal).length, 2);
  }
});

test("deux cartes identiques montent à bord", () => {
  assert.deepEqual(jouer(0, 2), { ...depart, trouvees: ["Lion"], essais: 1 });
});

test("deux cartes différentes restent visibles jusqu'au coup suivant", () => {
  assert.deepEqual(jouer(0, 1), { ...depart, ouvertes: [0, 1], essais: 1 });
  assert.deepEqual(jouer(0, 1, 2), { ...depart, ouvertes: [2], essais: 1 });
});

test("une carte déjà visible ne compte pas comme un coup", () => {
  const ouverte = jouer(0);
  assert.equal(retourner(ouverte, 0), ouverte);
  const trouvee = jouer(0, 2);
  assert.equal(retourner(trouvee, 0), trouvee);
});

test("les erreurs coûtent des points, mais finir donne toujours une étoile", () => {
  assert.equal(pointsMemory(8, 0), 160);
  assert.equal(pointsMemory(8, 5), 140);
  assert.equal(pointsMemory(0, 3), 0);
  for (const paires of Object.values(PAIRES)) {
    assert.equal(etoiles(pointsMemory(paires, paires), paires * 20), 3);
    assert.equal(etoiles(pointsMemory(paires, 500), paires * 20), 1);
  }
});
