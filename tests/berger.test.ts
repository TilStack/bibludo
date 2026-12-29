import assert from "node:assert/strict";
import test from "node:test";
import {
  avancer, bloque, BREBIS, calculerChemins, CASE, cible, type Commande, commencer, compter, type Evenement, guide, lireCase, type Partie, PAS, PIERRES, pointsZone, preparer, REGLES,
  scoreMaximum, type Zone, ZONES,
} from "../lib/berger.ts";
import type { Niveau } from "../lib/quiz.ts";
import { piloter, piloterEnRetard } from "./berger.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];
type Pilote = (p: Partie, zone: Zone) => Commande;
const ecart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

function jouer(zone: Zone, pilote: Pilote, secondes = 200) {
  const p = commencer(zone);
  while (p.etat === "jeu" && p.temps < secondes) avancer(p, zone, pilote(p, zone));
  return p;
}

test("les cartes sont fermées, et tout s'y rejoint à pied", () => {
  for (const numero of ZONES.keys()) {
    const { carte, depart, bergerie } = preparer(numero, 0);
    assert.ok(carte.every((ligne) => ligne.length === carte[0].length), ZONES[numero]);
    const chemins = calculerChemins(carte, depart);
    carte.forEach((ligne, r) => [...ligne].forEach((signe, c) => {
      const bord = r === 0 || c === 0 || r === carte.length - 1 || c === ligne.length - 1;
      if (bord) assert.ok("#F~".includes(signe), `${ZONES[numero]} ${c},${r}`);
      if ("sobB".includes(signe)) assert.notEqual(chemins[r][c], Infinity, `${ZONES[numero]} ${signe} ${c},${r}`);
    }));
    assert.equal(lireCase(carte, Math.floor(bergerie.x / CASE), Math.floor(bergerie.z / CASE)), "B");
  }
});

test("trois brebis se cachent loin les unes des autres, et les bêtes loin du départ", () => {
  for (const niveau of NIVEAUX) for (const numero of ZONES.keys()) for (let essai = 0; essai < 40; essai++) {
    const zone = preparer(numero, niveau);
    assert.equal(new Set(zone.brebis.map((b) => `${b.x},${b.z}`)).size, BREBIS);
    for (const a of zone.brebis) for (const b of zone.brebis) assert.ok(a === b || ecart(a, b) > 8);
    assert.equal(zone.betes.length, REGLES[niveau].betes[zone.id].length);
    assert.equal(new Set(zone.betes.map((b) => `${b.x},${b.z}`)).size, zone.betes.length, "une tanière par bête");
    assert.ok(zone.betes.every((b) => ecart(b, zone.depart) > 8));
  }
});

test("un joueur attentif ramène ses brebis partout, avec au moins trois étoiles", () => {
  for (const niveau of NIVEAUX) {
    for (let essai = 0; essai < 5; essai++) {
      let points = 0;
      for (const numero of ZONES.keys()) {
        const zone = preparer(numero, niveau);
        const p = jouer(zone, piloter);
        assert.equal(p.etat, "gagne", `niveau ${niveau}, ${zone.id}`);
        points += pointsZone(p, zone, false);
      }
      assert.ok(points <= scoreMaximum(niveau) && points > scoreMaximum(niveau) * 0.8, `${points} sur ${scoreMaximum(niveau)}`);
    }
  }
});

test("un joueur lent réussit au niveau facile", () => {
  for (const numero of ZONES.keys()) for (let essai = 0; essai < 6; essai++) assert.equal(jouer(preparer(numero, 0), piloterEnRetard()).etat, "gagne", ZONES[numero]);
});

test("sans la fronde, le niveau difficile est perdu presque à chaque fois", () => {
  let perdues = 0;
  for (let essai = 0; essai < 12; essai++) if (jouer(preparer(0, 2), (p, zone) => ({ ...piloter(p, zone), tir: false })).etat === "perdu") perdues++;
  assert.ok(perdues >= 9, `${perdues}`);
});

test("personne ne traverse un obstacle, et aucune bête n'entre dans la bergerie", () => {
  for (const numero of ZONES.keys()) {
    const zone = preparer(numero, 2);
    const p = commencer(zone);
    while (p.etat === "jeu" && p.temps < 90) {
      avancer(p, zone, piloter(p, zone));
      assert.ok(!bloque(zone.carte, p.david, 0.39));
      for (const b of p.betes) {
        assert.ok(!bloque(zone.carte, b, 0.44), `${b.genre} ${b.etat}`);
        assert.ok(ecart(b, zone.bergerie) > 3, b.genre);
      }
    }
  }
});

/** Un grand pré vide, pour essayer une règle à la fois. */
function pre(genre: Zone["betes"][number]["genre"] | null, niveau: Niveau = 1): Zone {
  const carte = Array.from({ length: 20 }, (_, r) => (r === 0 || r === 19 ? "#".repeat(30) : `#${".".repeat(28)}#`));
  return {
    id: "paturages", numero: 0, niveau, carte, depart: { x: 20, z: 20 }, bergerie: { x: 52, z: 6 }, tas: [{ x: 20, z: 23 }],
    brebis: [{ x: 5, z: 35 }, { x: 30, z: 35 }, { x: 50, z: 35 }], betes: genre ? [{ genre, x: 25, z: 20 }] : [],
  };
}
function passer(p: Partie, zone: Zone, secondes: number, commande: Partial<Commande> = {}) {
  const evenements: Evenement[] = [];
  for (let i = 0; i < secondes / PAS; i++) evenements.push(...avancer(p, zone, { x: 0, z: 0, tir: false, ...commande }));
  return evenements;
}

test("une pierre suffit au loup, l'ours en demande trois, et la bête revient plus tard", () => {
  for (const [genre, pierres] of [["loup", 1], ["ours", 3]] as const) {
    const zone = pre(genre);
    const p = commencer(zone);
    p.david.dx = 1;
    p.david.dz = 0;
    p.coeurs = 50;
    const evenements: Evenement[] = [];
    while (p.chassees === 0 && p.temps < 12) evenements.push(...passer(p, zone, PAS, { tir: true }));
    assert.equal(evenements.filter((e) => e.genre === "touchee").length, pierres - 1, genre);
    assert.equal(p.betes[0].etat, "fuit");
    passer(p, zone, 4);
    assert.equal(p.betes[0].etat, "dort");
    passer(p, zone, REGLES[1].repos);
    assert.notEqual(p.betes[0].etat, "dort");
    assert.equal(p.chassees, 1);
  }
});

test("la fronde vise devant David, et les pierres se ramassent", () => {
  const zone = pre("loup");
  const p = commencer(zone);
  Object.assign(p.david, { dx: -1, dz: 0 });
  assert.equal(cible(p, zone), undefined);
  Object.assign(p.david, { dx: 1, dz: 0 });
  assert.equal(cible(p, zone), p.betes[0]);

  const seul = pre(null);
  const q = commencer(seul);
  const vus = passer(q, seul, 5, { tir: true });
  assert.equal(vus.filter((e) => e.genre === "tir").length, PIERRES);
  assert.ok(vus.some((e) => e.genre === "vide"));
  assert.ok(passer(q, seul, 1, { z: 1 }).some((e) => e.genre === "pierres"));
  assert.equal(q.pierres, PIERRES);
});

test("une brebis suit David, une bête l'effraie, la bergerie la met à l'abri", () => {
  const zone = pre("loup");
  zone.brebis[0] = { x: 21, z: 20 };
  const p = commencer(zone);
  Object.assign(p.betes[0], { etat: "dort", depuis: -1000 });
  assert.ok(passer(p, zone, 3, { x: 1, z: -0.1 }).some((e) => e.genre === "trouvee"));
  assert.ok(ecart(p.brebis[0], p.david) < 1.6);
  Object.assign(p.betes[0], { x: p.brebis[0].x, z: p.brebis[0].z + 0.6, etat: "chasse", depuis: 0 });
  assert.ok(passer(p, zone, 0.5).some((e) => e.genre === "apeuree"));
  assert.equal(p.coeurs, REGLES[1].coeurs, "la brebis a peur, David n'est pas blessé");
  Object.assign(p.betes[0], { x: 4, z: 4, etat: "dort", depuis: -1000 });
  while (compter(p, "rentree") === 0 && p.temps < 40) {
    const but = compter(p, "suit") ? zone.bergerie : p.brebis[0];
    passer(p, zone, PAS, { x: (but.x - p.david.x) / 4, z: (but.z - p.david.z) / 4 });
  }
  assert.equal(compter(p, "rentree"), 1);
});

test("la flèche est toujours là en facile, et seulement quand une brebis bêle ensuite", () => {
  for (const niveau of NIVEAUX) {
    const zone = pre(null, niveau);
    const p = commencer(zone);
    let vue = 0;
    for (let i = 0; i < 600; i++) {
      passer(p, zone, PAS);
      if (guide(p, zone)) vue++;
    }
    assert.ok(niveau === 0 ? vue === 600 : vue > 100 && vue < 300, `${vue}`);
  }
});

chaqueLangue((langue) => {
  test("chaque zone a son verset, et le bilan aussi", () => {
    const versets = lireContenu<{ id: string; texte: string; reference: string }[]>(langue, "berger");
    assert.deepEqual(versets.map((v) => v.id), [...ZONES, "berger"]);
    for (const { id, texte, reference } of versets) assert.ok(VERSET.test(reference) && texte.length > 8 && texte.length < 170, id);
  });
});
