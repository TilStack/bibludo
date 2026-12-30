import assert from "node:assert/strict";
import test from "node:test";
import { COTE, echanger, GENRES, type Grille, indice, ouvrirCarriere, taillees, trouver } from "../lib/carriere.ts";
import {
  ambianceDe, avancerTour, chute, commencerTour, dernierePlace, type Evenement, HISTOIRE, JOURS, lacher, livrer, manquantes, PIERRE, PIERRES, POINTS, PORTES, relireChantier, scoreMaximum,
  type Tour, VERSETS,
} from "../lib/muraille.ts";
import type { Niveau } from "../lib/quiz.ts";
import { TEXTES } from "../textes/index.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];
const PAS = 1 / 60;

/** Lâche chaque pierre dès qu'elle tomberait à moins de `ecart` de la précédente. */
function poser(p: Tour, ecart: number) {
  const evenements: Evenement[] = [];
  for (let i = 0; p.etat === "jeu" && i < 60 * 300; i++) {
    if (Math.abs(chute(p) - dernierePlace(p)) < ecart) lacher(p);
    evenements.push(...avancerTour(p, PAS));
  }
  return evenements;
}

/** Une visite à la carrière, en suivant l'indice. */
function recolter(niveau: Niveau) {
  const p = ouvrirCarriere(niveau);
  while (p.coups > 0) {
    const [a, b] = indice(p.grille)!;
    assert.ok(echanger(p, a, b));
  }
  return taillees(p.morceaux);
}

/** Une grille sans alignement, où l'on place quelques tuiles. */
function grille(poses: Record<number, (typeof GENRES)[number]>): Grille {
  return Array.from({ length: COTE * COTE }, (_, i) => ({ id: i, genre: poses[i] ?? (["bois", "jarre", "truelle"] as const)[(i + Math.floor(i / COTE)) % 3] }));
}

test("dix portes, cinquante-deux pierres, comme les cinquante-deux jours", () => {
  assert.equal(PIERRES.length, PORTES.length);
  assert.equal(JOURS, 52);
  assert.deepEqual([0, 2, 3, 6, 9].map(ambianceDe), [0, 0, 1, 2, 3]);
});

test("la carrière s'ouvre sans alignement, avec un échange possible, et reste jouable", () => {
  for (const niveau of NIVEAUX) for (let essai = 0; essai < 30; essai++) {
    const p = ouvrirCarriere(niveau);
    while (p.coups > 0) {
      assert.deepEqual(trouver(p.grille), []);
      assert.equal(new Set(p.grille.map(({ id }) => id)).size, COTE * COTE);
      const [a, b] = indice(p.grille)!;
      const vagues = echanger(p, a, b)!;
      assert.equal(vagues.at(-1)!.grille, p.grille);
      assert.equal(vagues.at(-1)!.morceaux, p.morceaux);
    }
    assert.equal(echanger(p, ...indice(p.grille)!), null, "plus de coup");
  }
});

test("trois pierres alignées en donnent une, et un échange inutile ne coûte rien", () => {
  const p = { ...ouvrirCarriere(1), grille: grille({ 42: "pierre", 43: "pierre", 37: "pierre" }) };
  const { coups } = p;
  assert.equal(echanger(p, 0, 1), null);
  assert.equal(echanger(p, 0, 2), null, "pas voisines");
  assert.equal(p.coups, coups);
  const [premiere] = echanger(p, 37, 44)!;
  assert.deepEqual([premiere.cassees.size, premiere.morceaux, premiere.taillee], [3, 3, true]);
  assert.equal(p.coups, coups - 1);
});

test("quatre tuiles laissent un marteau, cinq un cor, et leurs pouvoirs marchent", () => {
  const quatre = { ...ouvrirCarriere(1), grille: grille({ 42: "pierre", 43: "pierre", 45: "pierre", 37: "pierre" }) };
  assert.deepEqual(echanger(quatre, 37, 44)![0].grille[44], { id: quatre.grille[44].id, genre: "pierre", pouvoir: "marteau" });
  const cinq = { ...ouvrirCarriere(1), grille: grille({ 42: "pierre", 43: "pierre", 45: "pierre", 46: "pierre", 37: "pierre" }) };
  assert.equal(echanger(cinq, 37, 44)![0].grille[44].pouvoir, "cor");

  const frappe = { ...ouvrirCarriere(1), grille: grille({ 42: "pierre", 43: "pierre", 37: "pierre" }).map((t, i) => (i === 43 ? { ...t, pouvoir: "marteau" as const } : t)) };
  assert.equal(echanger(frappe, 37, 44)![0].cassees.size, 2 * COTE - 1);
  const appel = { ...ouvrirCarriere(1), grille: grille({}).map((t, i) => (i === 0 ? { ...t, pouvoir: "cor" as const } : t)) };
  const genre = appel.grille[1].genre;
  const appelees = appel.grille.filter((t, i) => t.genre === genre || i === 0).map(({ id }) => id);
  const { cassees } = echanger(appel, 0, 1)![0];
  assert.ok(appelees.every((id) => cassees.has(id)));
});

test("la réserve baisse à chaque pierre, posée ou manquée, et la porte attend les suivantes", () => {
  const p = commencerTour(0, 1, 1);
  p.phase = 0;
  avancerTour(p, 0);
  lacher(p);
  assert.ok(!lacher(p), "une seule pierre à la fois");
  while (p.etat === "jeu") avancerTour(p, PAS);
  assert.deepEqual([p.etat, p.reserve, p.posees.length, manquantes(p)], ["vide", 0, 1, 3]);
  livrer(p, 3);
  assert.ok(poser(p, 0.05).some((e) => e.genre === "gagne"));
  assert.equal(p.reserve, 0);
  assert.equal(p.points, 4 * POINTS.parfaite);

  const rate = commencerTour(0, 1, 2);
  rate.phase = Math.PI / 2;
  avancerTour(rate, 0);
  lacher(rate);
  while (rate.bloc.etat !== "tient") avancerTour(rate, PAS);
  assert.deepEqual([rate.reserve, rate.posees.length, rate.points, rate.etat], [1, 0, 0, "jeu"]);
  assert.equal(commencerTour(0, 1, 0).etat, "vide");
});

test("le vent pousse la pierre d'autant, quelle que soit la vitesse de l'appareil", () => {
  for (const dt of [1 / 240, 1 / 60, 1 / 25]) for (const sens of [0, 0.9]) {
    const p = commencerTour(3, 2, 5, () => sens);
    assert.equal(p.vent, sens ? 1 : -1);
    p.phase = 0;
    avancerTour(p, 0);
    const prevue = chute(p);
    assert.ok(Math.abs(prevue) > 0.5);
    lacher(p);
    const { bloc } = p;
    while (bloc.etat === "tombe" && bloc.y > 0.4) avancerTour(p, dt);
    // À mi-chute, la pierre est entre son départ et son arrivée.
    assert.ok(Math.abs(bloc.x) > 0.3 && Math.abs(bloc.x) <= Math.abs(prevue) + 1e-9 && bloc.x * prevue > 0);
  }
  assert.equal(commencerTour(0, 2, 5).vent, 0);
});

test("un joueur attentif finit la muraille à chaque niveau, un joueur moyen aussi", () => {
  for (const niveau of NIVEAUX) for (const [ecart, seuil] of [[0.06, 0.95], [0.5, 0.55]] as const) {
    let [points, reserve, visites] = [0, 0, 0];
    for (const porte of PORTES.keys()) {
      const p = commencerTour(porte, niveau, reserve);
      while (p.etat !== "gagne") {
        if (p.reserve < manquantes(p)) {
          livrer(p, recolter(niveau));
          visites++;
        }
        assert.ok(visites < 40, `niveau ${niveau}`);
        poser(p, ecart);
      }
      assert.ok(p.posees.every((x) => Math.abs(x) < PIERRE.largeur * 2), "la tour reste dans l'image");
      points += p.points;
      reserve = p.reserve;
    }
    assert.ok(points <= scoreMaximum && points >= scoreMaximum * seuil, `niveau ${niveau}, écart ${ecart} : ${points}`);
  }
});

test("un chantier abîmé ou fini recommence, un bon chantier reprend", () => {
  const bon = { portes: 4, points: 120, reserve: 3 };
  assert.deepEqual(relireChantier(bon), bon);
  for (const mauvais of [null, "x", {}, { ...bon, portes: 10 }, { ...bon, portes: -1 }, { ...bon, reserve: 1.5 }, { ...bon, points: "9" }]) {
    assert.deepEqual(relireChantier(mauvais), { portes: 0, points: 0, reserve: 0 });
  }
});

chaqueLangue((langue) => {
  test("l'histoire a toutes ses paroles, et Dieu ne parle qu'avec la Bible", () => {
    const versets = lireContenu<{ id: string; texte: string; reference: string }[]>(langue, "muraille");
    assert.deepEqual(versets.map(({ id }) => id), VERSETS);
    for (const { id, texte, reference } of versets) assert.ok(VERSET.test(reference) && texte.length > 3 && texte.length < 190, id);
    const { portes, tuiles, phrases } = TEXTES[langue].muraille;
    assert.deepEqual([portes.length, tuiles.length, phrases.length], [PORTES.length, GENRES.length, 2]);
    assert.ok(HISTOIRE.flat().every((r) => r.qui !== "dieu" || "verset" in r));
  });
});
