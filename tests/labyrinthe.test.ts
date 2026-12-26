import assert from "node:assert/strict";
import test from "node:test";
import {
  avancer, creerLabyrinthe, CRUCHES, type Direction, distances, type EtatLabyrinthe, type Labyrinthe, ouvertures,
  partieFinie, plusCourt, pointsLabyrinthe, REGLES_LABYRINTHE, SCORE_MAXIMUM,
} from "../lib/labyrinthe.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];

/** Un couloir en L : départ, cruche dans le virage, oasis en bas. */
const COULOIR: Labyrinthe = {
  taille: 5,
  murs: [..."#####", ..."#...#", ..."###.#", ..."###.#", ..."#####"].map((c) => c === "#"),
  depart: 6, sortie: 18, cruches: [8],
};

test("chaque labyrinthe a trois cruches et une oasis accessibles", () => {
  for (const niveau of niveaux) {
    for (let i = 0; i < 100; i++) {
      const l = creerLabyrinthe(niveau);
      assert.equal(l.murs.length, REGLES_LABYRINTHE[niveau].taille ** 2);
      assert.equal(new Set([l.depart, l.sortie, ...l.cruches]).size, CRUCHES + 2);
      const pas = distances(l, l.depart);
      for (const c of [l.sortie, ...l.cruches]) assert.ok(!l.murs[c] && pas[c] < Infinity);
      l.murs.forEach((mur, c) => {
        const x = c % l.taille;
        const y = Math.floor(c / l.taille);
        if (x === 0 || y === 0 || x === l.taille - 1 || y === l.taille - 1) assert.ok(mur);
      });
      assert.ok(plusCourt(l) >= Math.max(...l.cruches.map((c) => pas[c])) && plusCourt(l) < Infinity);
    }
  }
});

test("le personnage s'arrête aux cruches, aux virages et à l'oasis", () => {
  const depart: EtatLabyrinthe = { position: 6, pas: 0, prises: [] };
  assert.equal(avancer(COULOIR, depart, "haut"), null);
  const cruche = avancer(COULOIR, depart, "droite")!;
  assert.deepEqual(cruche, { position: 8, pas: 2, prises: [8] });
  const arrivee = avancer(COULOIR, cruche, "bas")!;
  assert.deepEqual(arrivee, { position: 18, pas: 4, prises: [8] });
  assert.ok(partieFinie(COULOIR, arrivee) && !partieFinie(COULOIR, { ...arrivee, prises: [] }));
  assert.equal(plusCourt(COULOIR), 4);
});

test("les déplacements permettent toujours de finir la partie", () => {
  for (const niveau of niveaux) {
    for (let i = 0; i < 30; i++) {
      const l = creerLabyrinthe(niveau);
      // Parcours de tous les arrêts possibles, en gardant les cruches ramassées.
      const file: EtatLabyrinthe[] = [{ position: l.depart, pas: 0, prises: [] }];
      const vus = new Set<string>();
      let gagne = false;
      for (const etat of file) {
        if (partieFinie(l, etat)) {
          gagne = true;
          break;
        }
        for (const d of ouvertures(l, etat.position) as Direction[]) {
          const suite = avancer(l, etat, d)!;
          const cle = `${suite.position}/${[...suite.prises].sort()}`;
          if (!vus.has(cle)) file.push(suite);
          vus.add(cle);
        }
      }
      assert.ok(gagne);
    }
  }
});

test("points : le trajet le plus court donne le maximum, et arriver donne toujours les cruches", () => {
  assert.equal(pointsLabyrinthe(3, 40, 40, true), SCORE_MAXIMUM);
  assert.equal(pointsLabyrinthe(3, 60, 40, true), 90);
  assert.equal(pointsLabyrinthe(3, 200, 40, true), 60);
  assert.equal(pointsLabyrinthe(1, 5, 40, false), 20);
});

chaqueLangue((langue) => {
  const eaux = lireContenu<{ id: string; texte: string; reference: string }[]>(langue, "eaux");

  test("il y a assez de versets pour plusieurs parties sans répétition", () => {
    assert.equal(new Set(eaux.map((e) => e.id)).size, eaux.length);
    assert.ok(eaux.length >= 5 * CRUCHES);
    for (const e of eaux) assert.match(e.reference, VERSET);
  });
});
