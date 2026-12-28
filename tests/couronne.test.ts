import assert from "node:assert/strict";
import test from "node:test";
import {
  avancer, BAS_COTE, calculerPoints, type Coureur, type Course, type Evenement, MAILLE, nombreLumieres, partir, PAS, PORTEE, preparer, REGLES, scoreMaximum,
} from "../lib/couronne.ts";
import type { Niveau } from "../lib/quiz.ts";
import { piloter } from "./couronne.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];
type Pilote = (course: Course, c: Coureur) => number;

function courir(course: Course, pilote: Pilote) {
  const c = partir();
  const evenements: Evenement[] = [];
  while (c.etat === "course") {
    const avant = c.s;
    evenements.push(...avancer(c, course, pilote(course, c)));
    assert.ok(c.s >= avant, "le char ne recule jamais");
    assert.ok(Math.abs(c.d) <= REGLES[course.niveau].demiLargeur + BAS_COTE);
  }
  return { c, evenements };
}

test("un joueur attentif arrive toujours, avec presque tous les points et au moins trois étoiles", () => {
  for (const niveau of NIVEAUX) {
    for (let essai = 0; essai < 60; essai++) {
      const course = preparer(niveau);
      const { c } = courir(course, piloter);
      assert.equal(c.etat, "arrive", `niveau ${niveau}`);
      assert.equal(c.portes, 3);
      assert.ok(c.temps > 44 && c.temps < REGLES[niveau].temps - 6, `${c.temps}`);
      const points = calculerPoints(c, niveau);
      assert.ok(points <= scoreMaximum(course) && points > scoreMaximum(course) * 0.8, `${points}`);
    }
  }
});

test("sans tourner, la porte se ferme avant l'arrivée au niveau moyen et difficile", () => {
  for (const niveau of [1, 2] as const) {
    let fermees = 0;
    for (let essai = 0; essai < 40; essai++) if (courir(preparer(niveau), () => 0).c.etat === "ferme") fermees++;
    assert.ok(fermees >= 36, `niveau ${niveau} : ${fermees}`);
  }
});

test("un passage reste libre devant chaque rangée, et rien ne gêne les portes et les croix", () => {
  for (const niveau of NIVEAUX) {
    const { demiLargeur } = REGLES[niveau];
    for (let essai = 0; essai < 60; essai++) {
      const course = preparer(niveau);
      assert.deepEqual(course.objets.map((o) => o.s), course.objets.map((o) => o.s).sort((a, b) => a - b));
      const obstacles = course.objets.filter((o) => o.genre === "fardeau" || o.genre === "pierre");
      assert.ok(obstacles.length >= 5 * REGLES[niveau].obstacles);
      for (const { s } of obstacles) {
        const rangee = obstacles.filter((o) => Math.abs(o.s - s) < 6);
        const libre = Array.from({ length: 60 }, (_, i) => (i / 30 - 1) * demiLargeur).some((d) => rangee.every((o) => Math.abs(o.d - d) > PORTEE[o.genre]));
        assert.ok(libre, `niveau ${niveau}, ${s}`);
        assert.ok(course.objets.every((o) => o.genre !== "porte" || s < o.s - 30 || s > o.s + 10));
      }
      for (const o of course.objets) assert.ok(Math.abs(o.d) + 1 <= demiLargeur && o.s < course.longueur);
      assert.ok(nombreLumieres(course) > 25);
    }
  }
});

test("la route ne se croise jamais", () => {
  for (const niveau of NIVEAUX) {
    const { route } = preparer(niveau);
    for (let i = 0; i < route.length; i += 3) {
      for (let j = i + 120 / MAILLE; j < route.length; j += 3) assert.ok(Math.hypot(route[i].x - route[j].x, route[i].z - route[j].z) > 60, `niveau ${niveau}, ${i} et ${j}`);
    }
  }
});

test("un fardeau ralentit, la porte large en ajoute un, la croix les enlève tous", () => {
  const route = preparer(0);
  const course = (objets: Course["objets"]): Course => ({ ...route, objets });
  const rouler = (objets: Course["objets"], secondes: number) => {
    const c = partir();
    for (let i = 0; i < secondes / PAS; i++) avancer(c, course(objets), 0);
    return c;
  };
  const libre = rouler([], 4);
  const charge = rouler([{ genre: "fardeau", s: 36, d: 0 }], 4);
  assert.equal(charge.fardeaux, 1);
  assert.ok(charge.s < libre.s);
  assert.equal(rouler([{ genre: "porte", s: 36, d: 4 }], 4).fardeaux, 1);
  const etroite = rouler([{ genre: "porte", s: 36, d: 0 }], 4);
  assert.deepEqual([etroite.fardeaux, etroite.portes], [0, 1]);
  assert.ok(etroite.s > libre.s, "la porte étroite donne de l'élan");
  assert.equal(rouler([{ genre: "fardeau", s: 36, d: 0 }, { genre: "fardeau", s: 40, d: 0 }, { genre: "croix", s: 56, d: 0 }], 4).fardeaux, 0);
});

test("plusieurs coureurs partagent la même course sans se gêner", () => {
  const course = preparer(1);
  const [a, b] = [partir(-2), partir(2)];
  for (let i = 0; i < 20 / PAS; i++) {
    avancer(a, course, piloter(course, a));
    avancer(b, course, 0);
  }
  const seul = partir(-2);
  for (let i = 0; i < 20 / PAS; i++) avancer(seul, course, piloter(course, seul));
  assert.deepEqual(a, seul);
  assert.notEqual(a.d, b.d);
});

chaqueLangue((langue) => {
  test("chaque verset du bilan a sa référence", () => {
    const versets = lireContenu<{ id: string; texte: string; reference: string }[]>(langue, "couronne");
    assert.ok(versets.length >= 8);
    for (const { id, texte, reference } of versets) assert.ok(VERSET.test(reference) && texte.length > 8 && texte.length < 170, id);
  });
});
