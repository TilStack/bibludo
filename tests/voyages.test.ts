import assert from "node:assert/strict";
import test from "node:test";
import { projeter } from "../lib/carte.ts";
import type { Niveau } from "../lib/quiz.ts";
import { sansAccents } from "../lib/texte.ts";
import { cadrer, choisirVoyage, ETAPES_PAR_VOYAGE, preparerVoyage, REGLES_VOYAGES, type Ville, type Voyage } from "../lib/voyages.ts";
import { chaqueLangue, lireContenu } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];

chaqueLangue((langue) => {
  const { villes, voyages } = lireContenu<{ villes: Ville[]; voyages: Voyage[] }>(langue, "voyages");

  test("chaque voyage a huit étapes complètes, et aucun indice ne nomme sa ville", () => {
    assert.equal(new Set(villes.map((v) => v.id)).size, villes.length);
    for (const voyage of voyages) {
      assert.equal(voyage.etapes.length, ETAPES_PAR_VOYAGE);
      for (const e of voyage.etapes) {
        const nom = villes.find((v) => v.id === e.ville)!.nom;
        for (const id of [voyage.depart, ...(e.ambigues ?? [])]) assert.ok(villes.some((v) => v.id === id), id);
        assert.match(e.reference, /^(Actes|Acts|Apostelgeschichte|Hechos|Atti|使徒行传|Деяния|أعمال الرسل|מעשי השליחים) \d+[.,:]\d+/);
        assert.notEqual(e.facile, e.difficile);
        for (const indice of [e.facile, e.difficile]) assert.ok(!sansAccents(indice).includes(sansAccents(nom)), indice);
      }
    }
  });

  test("chaque étape propose la bonne ville une seule fois, sans ville déjà traversée", () => {
    for (const voyage of voyages) {
      for (const niveau of niveaux) {
        for (let i = 0; i < 20; i++) {
          preparerVoyage(voyage, villes, niveau).forEach((e, rang) => {
            assert.equal(e.choix.length, REGLES_VOYAGES[niveau].choix);
            assert.equal(new Set(e.choix).size, e.choix.length);
            assert.ok(e.choix.includes(e.ville));
            const passees = [voyage.depart, ...voyage.etapes.slice(0, rang).map((p) => p.ville), ...(e.ambigues ?? [])];
            assert.ok(e.choix.every((id) => !passees.includes(id)));
            if (niveau !== 1) assert.equal(e.indice, niveau === 0 ? e.facile : e.difficile);
          });
        }
      }
    }
  });

  test("la carte montre toutes les villes du voyage", () => {
    for (const voyage of voyages) {
      const { x, y, largeur, hauteur } = cadrer(voyage, villes);
      for (const id of [voyage.depart, ...voyage.etapes.map((e) => e.ville)]) {
        const [vx, vy] = projeter(villes.find((v) => v.id === id)!.position);
        assert.ok(vx > x && vx < x + largeur && vy > y && vy < y + hauteur, id);
      }
    }
  });

  test("les quatre voyages passent avant qu'un voyage revienne", () => {
    const vus: string[] = [];
    for (let i = 0; i < voyages.length; i++) vus.push(choisirVoyage(voyages, vus).id);
    assert.equal(new Set(vus).size, voyages.length);
    assert.equal(choisirVoyage(voyages, vus).id, vus[0]);
  });
});
