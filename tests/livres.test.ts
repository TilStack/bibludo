import assert from "node:assert/strict";
import test from "node:test";
import {
  bienPlaces, echanger, ETAGERES_PAR_PARTIE, LIVRES_PAR_ETAGERE, pointsEtagere, preparerEtageres, SCORE_MAXIMUM, type Section,
} from "../lib/livres.ts";
import type { Niveau } from "../lib/quiz.ts";
import { TEXTES } from "../textes/index.ts";
import { chaqueLangue, lireContenu } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];

chaqueLangue((langue) => {
  const sections = lireContenu<Section[]>(langue, "livres");
  const bible = sections.flatMap((s) => s.livres);
  const { etageres: titres } = TEXTES[langue].livres;

  test("la Bible compte 39 livres dans l'Ancien Testament et 27 dans le Nouveau", () => {
    const compte = (testament: string) => sections.filter((s) => s.testament === testament).flatMap((s) => s.livres).length;
    assert.deepEqual([compte("ancien"), compte("nouveau")], [39, 27]);
    assert.equal(new Set(bible).size, 66);
  });

  test("chaque étagère a le bon nombre de livres, dans l'ordre de la Bible, puis mélangés", () => {
    for (const niveau of niveaux) {
      for (let essai = 0; essai < 200; essai++) {
        const etageres = preparerEtageres(sections, titres, niveau);
        assert.equal(etageres.length, ETAGERES_PAR_PARTIE);
        assert.equal(new Set(etageres.map((e) => e.titre)).size, ETAGERES_PAR_PARTIE);
        for (const { ordre, depart } of etageres) {
          assert.equal(ordre.length, LIVRES_PAR_ETAGERE[niveau]);
          assert.deepEqual(ordre, bible.filter((livre) => ordre.includes(livre)));
          assert.deepEqual([...depart].sort(), [...ordre].sort());
          assert.ok(bienPlaces(depart, ordre) <= 1);
        }
      }
    }
  });

  test("au niveau facile, les livres se suivent dans la Bible", () => {
    for (const { ordre } of preparerEtageres(sections, titres, 0)) {
      const debut = bible.indexOf(ordre[0]);
      assert.deepEqual(ordre, bible.slice(debut, debut + ordre.length));
    }
  });

  test("échanger deux livres ne touche pas aux autres", () => {
    assert.deepEqual(echanger(["a", "b", "c", "d"], 0, 2), ["c", "b", "a", "d"]);
  });

  test("une étagère rapporte de 50 à 10 points", () => {
    assert.deepEqual([0, 1, 4, 9].map(pointsEtagere), [50, 40, 10, 10]);
    assert.equal(SCORE_MAXIMUM, 150);
  });
});
