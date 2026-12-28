import assert from "node:assert/strict";
import test from "node:test";
import { avancer, calculerPoints, commencer, etapeOuverte, PARCOURS, REGLES, relever, scoreMaximum } from "../lib/pelerin.ts";

const parcours = PARCOURS.bourbier;

test("le pèlerin avance seul, et chaque saut est le même, bas à cause du fardeau", () => {
  const sommet = (tenu: number) => {
    const p = commencer(parcours, 0);
    let haut = p.y;
    for (let i = 0; i < 60; i++) {
      avancer(p, parcours, 0, i < tenu);
      haut = Math.min(haut, p.y);
    }
    assert.ok(p.auSol && p.x > parcours.depart + 100);
    return 300 - haut;
  };
  assert.ok(sommet(60) > 60 && sommet(60) < 80);
  assert.equal(sommet(1), sommet(60));
});

test("la boue avale peu à peu : un saut rapide en sort, sinon Secourable ramène à l'abri", () => {
  const tomber = () => {
    const p = commencer(parcours, 1);
    // Au bord de la première flaque, entre 760 et 825.
    Object.assign(p, { x: 790, y: 300 });
    while (!p.dansBoue) avancer(p, parcours, 1, false);
    return p;
  };
  const vif = tomber();
  assert.ok(avancer(vif, parcours, 1, true).some((e) => e.genre === "saut"));
  for (let i = 0; i < 90; i++) avancer(vif, parcours, 1, false);
  assert.equal(vif.coeurs, REGLES[1].coeurs);
  assert.ok(vif.auSol && vif.x > 825);

  const lent = tomber();
  const evenements = Array.from({ length: 120 }, () => avancer(lent, parcours, 1, false)).flat();
  assert.ok(evenements.some((e) => e.genre === "secours"));
  assert.equal(lent.coeurs, REGLES[1].coeurs - 1);
  assert.ok(lent.auSol);
  // Il attend le joueur pour repartir.
  const { x } = lent;
  for (let i = 0; i < 60; i++) avancer(lent, parcours, 1, false);
  assert.equal(lent.x, x);
  for (let i = 0; i < 60; i++) avancer(lent, parcours, 1, i === 0);
  assert.ok(lent.x > x + 50 && lent.auSol);
});

test("un doute coûte un cœur, mais la lumière d'un verset le dissipe", () => {
  const rencontrer = (lampe: number) => {
    const p = Object.assign(commencer(parcours, 0), { x: 1020, lampe });
    const evenements = Array.from({ length: 110 }, () => avancer(p, parcours, 0, false)).flat().map((e) => e.genre);
    return { p, evenements };
  };
  const seul = rencontrer(0);
  assert.ok(seul.evenements.includes("touche"));
  assert.ok(seul.p.coeurs < REGLES[0].coeurs);
  const eclaire = rencontrer(20);
  assert.ok(eclaire.evenements.includes("dissipe"));
  assert.equal(eclaire.p.coeurs, REGLES[0].coeurs);
});

test("sans cœur, la partie s'arrête", () => {
  const p = Object.assign(commencer(parcours, 0), { x: 1020, coeurs: 1 });
  for (let i = 0; i < 600; i++) avancer(p, parcours, 0, false);
  assert.equal(p.finie, "perdu");
  assert.deepEqual(avancer(p, parcours, 0, true), []);
  relever(p, 0);
  assert.equal(p.coeurs, REGLES[0].coeurs);
  assert.equal(p.finie, null);
});

test("les cœurs restants ne comptent qu'à l'arrivée, et le maximum est atteignable", () => {
  const p = commencer(parcours, 0);
  assert.equal(calculerPoints(p), 0);
  p.lumieres.fill(true);
  p.rouleaux.fill(true);
  p.finie = "arrivee";
  assert.equal(calculerPoints(p), scoreMaximum(parcours, 0));
  p.releves = 1;
  assert.ok(calculerPoints(p) < scoreMaximum(parcours, 0));
});

test("à la Croix, le fardeau tombe : Chrétien s'arrête, attend le joueur, puis saute bien plus haut", () => {
  const { croix } = PARCOURS;
  const { x, y } = croix.croix!;
  const p = Object.assign(commencer(croix, 0), { x: x - 20, y });
  const evenements = Array.from({ length: 400 }, () => avancer(p, croix, 0, false)).flat().map((e) => e.genre);
  assert.equal(evenements.filter((e) => e === "liberation").length, 1);
  assert.ok(p.libre && p.attend && p.x < x + 10);
  let haut = p.y;
  for (let i = 0; i < 60; i++) {
    avancer(p, croix, 0, i === 0);
    haut = Math.min(haut, p.y);
  }
  assert.ok(y - haut > 110);
});

test("dans le ravin, l'agneau ramène au bord ; les ronces coûtent un cœur", () => {
  const { croix } = PARCOURS;
  const tombe = Object.assign(commencer(croix, 0), { x: 1100, y: 224 });
  const chute = Array.from({ length: 150 }, () => avancer(tombe, croix, 0, false)).flat().map((e) => e.genre);
  assert.ok(chute.includes("secours") && !chute.includes("boue"));
  assert.deepEqual([tombe.y, tombe.coeurs, tombe.attend], [224, REGLES[0].coeurs - 1, true]);

  const pique = Object.assign(commencer(croix, 0), { x: 500 });
  const marche = Array.from({ length: 100 }, () => avancer(pique, croix, 0, false)).flat().map((e) => e.genre);
  assert.equal(marche.filter((e) => e === "ronces").length, 1);
  assert.ok(pique.x > 600);
});

test("une étape s'ouvre quand la précédente est finie, ou à l'essai par l'adresse", () => {
  assert.ok(etapeOuverte("bourbier", []));
  assert.ok(!etapeOuverte("croix", []));
  assert.ok(etapeOuverte("croix", ["bourbier"]));
  assert.ok(etapeOuverte("croix", [], "croix"));
  assert.ok(!etapeOuverte("vallee", ["bourbier", "croix", "colline"], "vallee"));
});

test("sous la tonnelle, il faut toucher l'écran plusieurs fois pour réveiller Chrétien à temps", () => {
  const { colline } = PARCOURS;
  const { x, y } = colline.tonnelle!;
  const dormir = (toucher: (i: number) => boolean) => {
    const p = Object.assign(commencer(colline, 1), { x: x - 5, y });
    const evenements = Array.from({ length: 330 }, (_, i) => avancer(p, colline, 1, p.sommeil > 0 && toucher(i))).flat().map((e) => e.genre);
    return { p, evenements };
  };
  const reveille = dormir((i) => i % 12 === 0);
  assert.ok(reveille.evenements.includes("reveil") && !reveille.evenements.includes("saut"));
  assert.equal(reveille.p.coeurs, REGLES[1].coeurs);
  // Garder le doigt posé ne compte qu'une fois.
  for (const passif of [dormir(() => false), dormir(() => true)]) {
    assert.ok(passif.evenements.includes("retard"));
    assert.equal(passif.p.coeurs, REGLES[1].coeurs - 1);
    assert.ok(passif.p.dormi && passif.p.x > x);
  }
});

test("un rocher et un lion coûtent un cœur, mais on peut sauter par-dessus", () => {
  const { colline } = PARCOURS;
  for (const [genre, x, y] of [["rocher", 920, 215], ["lion", 6300, -870]] as const) {
    const p = Object.assign(commencer(colline, 0), { x, y, dormi: true });
    const evenements = Array.from({ length: 300 }, () => avancer(p, colline, 0, false)).flat().map((e) => e.genre);
    assert.ok(evenements.includes(genre));
    assert.ok(p.coeurs < REGLES[0].coeurs && p.y === y);
  }
});
