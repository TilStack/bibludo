import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  type Evenement, EVENEMENTS_A_PLACER, partieFinie, PERIODE, placer, preparerFrise, SCORE_MAXIMUM, VIES,
} from "../lib/frise.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];
const vraiePlace = (frise: readonly number[], e: number) => frise.filter((x) => x < e).length;

chaqueLangue((langue) => {
  const evenements = lireContenu<Evenement[]>(langue, "frise");

  test("chaque événement est unique, référencé et dessiné", () => {
    const dessins = readFileSync(new URL("../components/decors/IconeFrise.tsx", import.meta.url), "utf8");
    assert.equal(new Set(evenements.map((e) => e.id)).size, evenements.length);
    assert.equal(new Set(evenements.map((e) => e.nom)).size, evenements.length);
    for (const e of evenements) {
      assert.ok([1, 2, 3].includes(e.niveau), e.id);
      assert.match(e.reference, / \d+$/, e.id);
      assert.match(dessins, new RegExp(`^  ${e.icone}: "`, "m"), e.id);
    }
  });

  test("une partie tire des événements différents, adaptés au niveau", () => {
    for (const niveau of niveaux) {
      for (let essai = 0; essai < 200; essai++) {
        const { frise, pile } = preparerFrise(evenements, niveau);
        const tous = [...frise, ...pile];
        assert.equal(pile.length, EVENEMENTS_A_PLACER);
        assert.equal(new Set(tous).size, EVENEMENTS_A_PLACER + 1);
        if (niveau < 2) assert.ok(tous.every((e) => evenements[e].niveau <= niveau + 1));
        else assert.ok(Math.max(...tous) - Math.min(...tous) < PERIODE);
      }
    }
  });

  test("les événements jamais placés passent avant les anciens", () => {
    const vues = preparerFrise(evenements, 0).pile.map((e) => evenements[e].id);
    const { frise, pile } = preparerFrise(evenements, 0, vues);
    assert.ok([...frise, ...pile].every((e) => !vues.includes(evenements[e].id)));
  });

  test("tout bien placer donne le score maximum et une frise en ordre", () => {
    let etat = preparerFrise(evenements, 1);
    while (!partieFinie(etat)) etat = placer(etat, vraiePlace(etat.frise, etat.pile[0]));
    assert.equal(etat.points, SCORE_MAXIMUM);
    assert.equal(etat.vies, VIES);
    assert.deepEqual(etat.frise, [...etat.frise].sort((a, b) => a - b));
  });

  test("une erreur coûte une vie, remet l'événement à sa place, et trois arrêtent la partie", () => {
    let etat = preparerFrise(evenements, 2);
    for (let i = 1; i <= VIES; i++) {
      const vraie = vraiePlace(etat.frise, etat.pile[0]);
      etat = placer(etat, vraie === 0 ? 1 : 0);
      assert.equal(etat.vies, VIES - i);
      assert.equal(etat.dernier?.juste, false);
      assert.deepEqual(etat.frise, [...etat.frise].sort((a, b) => a - b));
    }
    assert.ok(partieFinie(etat));
    assert.equal(etat.points, 0);
    assert.equal(placer(etat, 0), etat);
  });
});
