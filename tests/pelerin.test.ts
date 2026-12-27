import assert from "node:assert/strict";
import test from "node:test";
import {
  avancer, calculerPoints, commencer, type Commandes, type Parcours, type Partie, PARCOURS, placeAppui, REGLES, relever, scoreMaximum,
} from "../lib/pelerin.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const parcours = PARCOURS.bourbier!;
const RIEN: Commandes = { gauche: false, droite: false, saut: false };
const DROITE = { ...RIEN, droite: true };

const copier = (p: Partie): Partie => ({
  ...p, enfonces: [...p.enfonces], abri: { ...p.abri }, lumieres: [...p.lumieres], rouleaux: [...p.rouleaux], dissipes: [...p.dissipes], rencontres: [...p.rencontres],
});

const GESTES: Commandes[] = [DROITE, { ...DROITE, saut: true }, RIEN, { ...RIEN, saut: true }, { ...RIEN, gauche: true }, { ...RIEN, gauche: true, saut: true }];
const PAS_PAR_GESTE = 8;

/**
 * Explore tous les gestes possibles, un huitième de seconde à la fois, sans jamais perdre un cœur ni toucher la boue.
 * Rend ce qui a pu être atteint : cela prouve que le parcours est faisable.
 */
function explorer(monde: Parcours, niveau: Niveau) {
  const lumieres = new Set<number>();
  const rouleaux = new Set<number>();
  let arrivee: Partie | null = null;
  const vus = new Set<string>();
  // Par tranches de distance : on explore d'abord les états les plus avancés, puis tous les autres.
  const tranches: Partie[][] = [];
  const ranger = (p: Partie) => (tranches[Math.floor(p.x / 40)] ??= []).push(p);
  ranger(commencer(monde, niveau));
  for (let tranche = tranches.length - 1; tranche >= 0; tranche = tranches.findLastIndex((t) => t?.length > 0)) {
    // Le plus ancien d'abord : les détours les plus courts passent avant les longs.
    const depart = tranches[tranche].shift()!;
    for (const geste of GESTES) {
      const p = copier(depart);
      let sur = true;
      for (let i = 0; i < PAS_PAR_GESTE && sur && !p.finie; i++) {
        avancer(p, monde, niveau, geste);
        sur = !p.dansBoue && p.coeurs === REGLES[niveau].coeurs;
      }
      if (!sur) continue;
      p.lumieres.forEach((prise, i) => { if (prise) lumieres.add(i); });
      p.rouleaux.forEach((pris, i) => { if (pris) rouleaux.add(i); });
      if (p.finie) { arrivee ??= p; continue; }
      const cle = [Math.round(p.x / 10), Math.round(p.y / 10), Math.round(p.vy / 160), Math.round(p.vx / 150), Math.floor(p.temps % 6), p.sautAvant].join();
      if (p.temps > 150 || vus.has(cle)) continue;
      vus.add(cle);
      ranger(p);
    }
    if (arrivee && lumieres.size === monde.lumieres.length && rouleaux.size === monde.rouleaux.length) break;
  }
  return { arrivee, lumieres, rouleaux };
}

for (const niveau of [0, 1, 2] as const) {
  test(`le bourbier peut être traversé sans perdre un cœur, et tout peut être ramassé (niveau ${niveau})`, () => {
    const { arrivee, lumieres, rouleaux } = explorer(parcours, niveau);
    assert.ok(arrivee, "la porte est hors d'atteinte");
    assert.deepEqual(parcours.lumieres.filter((_, i) => !lumieres.has(i)), []);
    assert.deepEqual(parcours.rouleaux.filter((_, i) => !rouleaux.has(i)), []);
  });
}

test("avec le fardeau, le saut est bas, et un appui bref donne un saut plus petit", () => {
  const sommet = (tenu: number) => {
    const p = commencer(parcours, 0);
    let haut = p.y;
    for (let i = 0; i < 60; i++) {
      avancer(p, parcours, 0, { ...RIEN, saut: i < tenu });
      haut = Math.min(haut, p.y);
    }
    assert.ok(p.auSol);
    return 300 - haut;
  };
  assert.ok(sommet(60) > 60 && sommet(60) < 80);
  assert.ok(sommet(4) < sommet(60) * 0.6);
});

test("la boue avale peu à peu : un saut rapide en sort, sinon Secourable ramène à l'abri", () => {
  const tomber = () => {
    const p = commencer(parcours, 1);
    // Au bord de la première flaque, entre 760 et 825.
    Object.assign(p, { x: 790, y: 300 });
    while (!p.dansBoue) avancer(p, parcours, 1, RIEN);
    return p;
  };
  const vif = tomber();
  assert.ok(avancer(vif, parcours, 1, { ...RIEN, saut: true }).some((e) => e.genre === "saut"));
  for (let i = 0; i < 90; i++) avancer(vif, parcours, 1, { ...DROITE, saut: true });
  assert.equal(vif.coeurs, REGLES[1].coeurs);
  assert.ok(vif.auSol && vif.x > 825);

  const lent = tomber();
  const evenements = Array.from({ length: 120 }, () => avancer(lent, parcours, 1, RIEN)).flat();
  assert.ok(evenements.some((e) => e.genre === "secours"));
  assert.equal(lent.coeurs, REGLES[1].coeurs - 1);
  assert.ok(lent.auSol);
});

test("un doute coûte un cœur, mais la lumière d'un verset le dissipe", () => {
  const rencontrer = (lampe: number) => {
    const p = Object.assign(commencer(parcours, 0), { x: 1180, lampe });
    const evenements = Array.from({ length: 600 }, () => avancer(p, parcours, 0, RIEN)).flat().map((e) => e.genre);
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
  const p = Object.assign(commencer(parcours, 0), { x: 1180, coeurs: 1 });
  for (let i = 0; i < 600; i++) avancer(p, parcours, 0, RIEN);
  assert.equal(p.finie, "perdu");
  assert.deepEqual(avancer(p, parcours, 0, DROITE), []);
  relever(p, 0);
  assert.equal(p.coeurs, REGLES[0].coeurs);
  assert.equal(p.finie, null);
});

test("un tronc emporte le pèlerin", () => {
  const rang = parcours.appuis.findIndex((a) => a.dx);
  const tronc = parcours.appuis[rang];
  const p = Object.assign(commencer(parcours, 0), { x: tronc.x + 38, y: tronc.y, appui: rang });
  for (let i = 0; i < 80; i++) avancer(p, parcours, 0, RIEN);
  assert.equal(p.appui, rang);
  assert.ok(Math.abs(p.x - placeAppui(tronc, 0, p.temps, 0).x - 38) < 1);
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

chaqueLangue((langue) => {
  const versets = lireContenu<{ id: string; texte: string; reference: string }[]>(langue, "pelerin");
  test("un verset pour chaque rouleau, plus celui d'Évangéliste et celui de la porte", () => {
    for (const id of [...parcours.rouleaux.map((r) => r.id), "repos", "porte"]) assert.ok(versets.some((v) => v.id === id), id);
    for (const { texte, reference } of versets) {
      assert.ok(texte.length > 5);
      assert.match(reference, VERSET);
    }
  });
});
