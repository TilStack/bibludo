import assert from "node:assert/strict";
import test from "node:test";
import { fusionner } from "../lib/fusion.ts";
import {
  airDuSoir, avancer, cleSoirees, commencer, commencerChant, cordesGagnees, type Epreuve, EPREUVES, estOuvert, etoilesDe, glisser, longueur, lueur, NOUVEAUTES, nouveaute, paixDe, plusLongue,
  reecouter, regles, rejouer, reussite, sauter, SOIRS, soirSuivant, tendre, totalEtoiles, toucher,
} from "../lib/harpe.ts";
import type { Niveau } from "../lib/quiz.ts";
import { TEXTES } from "../textes/index.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const NIVEAUX: Niveau[] = [0, 1, 2];
const TOUS = Array.from({ length: SOIRS }, (_, i) => i);
const PAS = 1 / 60;

/** Joue une épreuve. `soin` : 1 ne se trompe jamais, 0 ne fait rien. */
function jouer(p: Epreuve, soin: number) {
  let secondes = 0;
  let pensee = 0;
  const prevues = new Map<object, number>();
  for (; !p.fini && secondes < 400; secondes += PAS) {
    avancer(p, PAS);
    pensee -= PAS;
    if (soin === 0) continue;
    if (p.genre === "accord") {
      const ecart = p.ecarts[p.rang];
      if (!p.fini && Math.abs(ecart) > p.r.tolerance / 2) tendre(p, -Math.sign(ecart) * Math.min(Math.abs(ecart), 60 * PAS * soin * soin));
    } else if (p.genre === "melodie") {
      if (p.phase === "joue" && pensee <= 0) {
        pensee = 0.4;
        rejouer(p, Math.random() < 0.9 + 0.1 * soin || soin === 1 ? p.notes[p.rang] : (p.notes[p.rang] + 1) % p.cordes);
      }
    } else if (p.genre === "lumieres") {
      if (p.lance) {
        if (p.lance.juste === null && p.lance.age > 0.8) sauter(p, Math.random() < soin ? p.lance.cote : -p.lance.cote);
        continue;
      }
      for (const note of p.notes) {
        if (!prevues.has(note)) prevues.set(note, note.temps + (Math.random() - 0.5) * 2.6 * (1 - soin) * 0.8);
        if (note.etat === "vient" && prevues.get(note)! <= p.horloge && p.horloge >= note.temps - p.r.fenetre) toucher(p, note.corde);
      }
    } else glisser(p, lueur(p) + Math.sin(secondes * 3) * (1 - soin) * 0.32);
  }
  assert.ok(p.fini || soin === 0, `${p.genre} ne finit pas`);
  return { secondes, part: reussite(p) };
}

test("chaque soir a son air, le même à chaque visite, sur les cordes de la harpe", () => {
  const airs = new Set<string>();
  for (const niveau of NIVEAUX) for (const soir of TOUS) {
    const air = airDuSoir(soir, niveau);
    const r = regles(soir, niveau);
    assert.deepEqual(air, airDuSoir(soir, niveau));
    assert.ok(air.every(({ corde }) => corde >= 0 && corde < r.cordes));
    assert.equal(air.reduce((somme, { duree }) => somme + duree, 0), r.phrases * 16);
    assert.ok(new Set(air.slice(0, 6).map(({ corde }) => corde)).size > 1, "un air varié");
    airs.add(JSON.stringify(air));
  }
  assert.ok(airs.size > 27, `${airs.size} airs différents`);
});

test("chaque niveau est plus dur que le précédent, et chaque soir au moins autant que la veille", () => {
  for (const soir of TOUS) for (const niveau of [0, 1] as const) {
    const [a, b] = [regles(soir, niveau), regles(soir, (niveau + 1) as Niveau)];
    assert.ok(b.cordes > a.cordes && b.tolerance < a.tolerance && b.debut > a.debut && b.chute < a.chute && b.fenetre < a.fenetre && b.reflexe < a.reflexe && b.bande < a.bande);
  }
  for (const niveau of NIVEAUX) for (const soir of TOUS.slice(1)) {
    const [a, b] = [regles(soir - 1, niveau), regles(soir, niveau)];
    assert.ok(b.cordes >= a.cordes && b.tolerance < a.tolerance && b.debut >= a.debut && b.chute < a.chute && b.lances >= a.lances && b.cordes <= 7);
  }
  assert.equal(regles(0, 0).lances, 0);
  for (const niveau of NIVEAUX) assert.ok(TOUS.filter((soir) => nouveaute(soir, niveau)).length >= 4);
});

test("un joueur parfait a trois étoiles chaque soir, un joueur moyen avance, un joueur absent non", () => {
  for (const niveau of NIVEAUX) for (const soir of TOUS) {
    const jouerSoir = (soin: number) => {
      const parties = EPREUVES.map((nom) => jouer(commencer(nom, soir, niveau), soin));
      return { paix: paixDe(parties.map(({ part }) => part)), secondes: parties.reduce((somme, { secondes }) => somme + secondes, 0) };
    };
    const parfait = jouerSoir(1);
    assert.equal(etoilesDe(parfait.paix), 3, `soir ${soir}, niveau ${niveau} : ${parfait.paix}`);
    assert.ok(parfait.secondes > 50 && parfait.secondes < 200, `soir ${soir}, niveau ${niveau} : ${parfait.secondes} s`);
    if (niveau < 2) {
      const moyen = Array.from({ length: 5 }, () => jouerSoir(0.8).paix).sort((a, b) => a - b)[2];
      assert.ok(moyen >= 50, `soir ${soir}, niveau ${niveau}, joueur moyen : ${moyen}`);
    }
  }
  assert.equal(jouer(commencer("lumieres", 3, 1), 0).part, 0);
  assert.equal(jouer(commencer("melodie", 3, 1), 0).part, 0);
});

test("frapper toutes les cordes sans écouter ne calme pas le roi", () => {
  const p = commencer("lumieres", 2, 1);
  assert.ok(p.genre === "lumieres");
  for (let i = 0; !p.fini; i++) {
    avancer(p, PAS);
    if (i % 9 === 0) for (let corde = 0; corde < p.r.cordes; corde++) toucher(p, corde);
  }
  assert.ok(reussite(p) < 0.4, String(reussite(p)));
});

test("la mélodie s'allonge à chaque tour, une erreur la fait réécouter", () => {
  const p = commencer("melodie", 0, 1);
  assert.ok(p.genre === "melodie");
  const attendre = () => { while (p.phase === "ecoute" && !p.fini) avancer(p, PAS); };
  assert.deepEqual(rejouer(p, 0), [], "on écoute d'abord");
  attendre();
  rejouer(p, (p.notes[0] + 1) % p.cordes);
  assert.deepEqual([p.vies, p.phase, p.tour], [2, "ecoute", 0]);
  attendre();
  reecouter(p);
  assert.equal(p.phase, "ecoute");
  const longueurs = [];
  while (!p.fini) {
    attendre();
    longueurs.push(longueur(p));
    for (let i = longueur(p); i > 0; i--) rejouer(p, p.notes[p.rang]);
  }
  assert.deepEqual(longueurs, [3, 4, 5]);
  assert.equal(reussite(p), 1 - 0.08 - 0.04);
});

test("le chant sans fin grandit d'une note et s'arrête à l'erreur", () => {
  for (const niveau of NIVEAUX) {
    const p = commencerChant(niveau);
    while (p.tour < 20) {
      while (p.phase === "ecoute") avancer(p, PAS);
      rejouer(p, p.notes[p.rang]);
    }
    assert.equal(plusLongue(p), 21);
    for (let vies = p.vies; vies > 0; vies--) {
      while (p.phase === "ecoute") avancer(p, PAS);
      rejouer(p, (p.notes[p.rang] + 1) % p.cordes);
    }
    assert.ok(p.fini);
    assert.equal(plusLongue(p), 21);
  }
});

test("un soir s'ouvre quand la veille est réussie, et deux appareils gardent le meilleur", () => {
  const soirees = { 0: 80, 1: 50, 2: 49 };
  assert.deepEqual([0, 1, 2, 3].map((soir) => estOuvert(soirees, soir)), [true, true, true, false]);
  assert.equal(soirSuivant(soirees), 2);
  assert.equal(soirSuivant({}), 0);
  assert.equal(cordesGagnees(soirees), 2);
  assert.equal(totalEtoiles(soirees), 3);
  const cle = cleSoirees(1);
  assert.deepEqual(fusionner({ [cle]: { 0: 80, 1: 20 } }, { [cle]: { 0: 60, 1: 90 } })[cle], { 0: 80, 1: 90 });
});

chaqueLangue((langue) => {
  test("un verset par soir et des textes complets", () => {
    const versets = lireContenu<{ texte: string; reference: string }[]>(langue, "harpe");
    assert.equal(versets.length, SOIRS);
    for (const { texte, reference } of versets) assert.ok(texte.length > 10 && VERSET.test(reference));
    const t = TEXTES[langue].harpe;
    for (const nom of EPREUVES) assert.ok(t.epreuves[nom].nom && t.epreuves[nom].aide);
    for (const nom of NOUVEAUTES) assert.ok(t.nouveautes[nom]);
  });
});
