import assert from "node:assert/strict";
import test from "node:test";
import {
  avancer, calculerPoints, commencer, type Partie, PARCOURS, REGLES, relever, scoreMaximum,
} from "../lib/pelerin.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const parcours = PARCOURS.bourbier!;

const copier = (p: Partie): Partie => ({
  ...p, enfonces: [...p.enfonces], abri: { ...p.abri }, lumieres: [...p.lumieres], rouleaux: [...p.rouleaux], dissipes: [...p.dissipes], rencontres: [...p.rencontres],
});

/** Un choix tous les dixièmes de seconde pour tout le parcours, deux fois plus souvent pour un seul obstacle. */
const PAS_PAR_CHOIX = 6;

/**
 * Joue toutes les façons de sauter, sans jamais perdre un cœur ni toucher la boue. Le pèlerin avance toujours :
 * à chaque instant, on ne garde que la meilleure récolte pour une même place. `null` si l'arrivée est hors d'atteinte.
 */
function meilleurePartie(depart: Partie, niveau: Niveau) {
  let etats = [depart];
  while (etats.length > 0) {
    const suivants = new Map<string, Partie>();
    let arrivee: Partie | null = null;
    for (const etat of etats) {
      for (const saute of etat.auSol ? [false, true] : [false]) {
        const p = copier(etat);
        let sur = true;
        for (let i = 0; i < PAS_PAR_CHOIX && sur && !p.finie; i++) {
          avancer(p, parcours, niveau, saute && i === 0);
          sur = !p.dansBoue && p.coeurs === etat.coeurs;
        }
        if (!sur || p.temps - depart.temps > 90) continue;
        if (p.finie) {
          if (!arrivee || calculerPoints(p) > calculerPoints(arrivee)) arrivee = p;
          continue;
        }
        const cle = [Math.round(p.x / 4), Math.round(p.y / 6), Math.round(p.vy / 80), p.dissipes].join();
        const rival = suivants.get(cle);
        if (!rival || calculerPoints(p) > calculerPoints(rival)) suivants.set(cle, p);
      }
    }
    if (arrivee) return arrivee;
    etats = [...suivants.values()];
  }
  return null;
}

/** Peut-on rejoindre `but` depuis cet état ? Essaie de sauter le plus tard possible, puis de plus en plus tôt. */
function peutRejoindre(depart: Partie, niveau: Niveau, but: number) {
  const vus = new Set<string>();
  const pile = [depart];
  for (let etat = pile.pop(); etat; etat = pile.pop()) {
    for (const saute of etat.auSol ? [true, false] : [false]) {
      const p = copier(etat);
      for (let i = 0; i < PAS_PAR_CHOIX / 2 && !p.finie; i++) avancer(p, parcours, niveau, saute && i === 0);
      if (p.dansBoue || p.coeurs < etat.coeurs || p.temps - depart.temps > 20) continue;
      if (p.finie || (p.x > but && p.auSol)) return true;
      const cle = [Math.round(p.x), Math.round(p.y), Math.round(p.temps * 20)].join();
      if (vus.has(cle)) continue;
      vus.add(cle);
      pile.push(p);
    }
  }
  return false;
}

for (const niveau of [0, 1, 2] as const) {
  test(`le bourbier peut être traversé sans perdre un cœur, avec presque tout (niveau ${niveau})`, () => {
    const partie = meilleurePartie(commencer(parcours, niveau), niveau);
    assert.ok(partie, "la porte est hors d'atteinte");
    assert.deepEqual(partie.rouleaux, [true, true, true]);
    const part = calculerPoints(partie) / scoreMaximum(parcours, niveau);
    assert.ok(part > 0.93, `seulement ${Math.round(part * 100)} % des points`);
  });

  test(`Secourable ramène toujours à un endroit d'où l'on peut repartir (niveau ${niveau})`, () => {
    const bords = [...parcours.sols, ...parcours.appuis.filter((a) => a.genre === "pierre")].map((a) => ({ x: a.x + a.largeur - 11, y: a.y }));
    for (const abri of bords.filter(({ x }) => x < parcours.arrivee)) {
      // Les troncs et les doutes peuvent être n'importe où dans leur trajet.
      for (let temps = 0; temps < 12; temps += 0.7) {
        const p = Object.assign(commencer(parcours, niveau), { ...abri, abri, attend: true, temps });
        avancer(p, parcours, niveau, false);
        avancer(p, parcours, niveau, true);
        assert.ok(peutRejoindre(p, niveau, abri.x + 260), `bloqué en ${abri.x}, à ${temps.toFixed(1)} s`);
      }
    }
  });
}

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
