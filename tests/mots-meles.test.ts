import assert from "node:assert/strict";
import test from "node:test";
import {
  choisirTheme, COLONNES, contientMotExclu, creerGrille, enLettres, ligneEntre, motSelectionne,
  pointsMots, REGLES, type Theme, trouver,
} from "../lib/mots-meles.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, cite, lireContenu, motDeGrille, VERSET } from "./langues.ts";

const niveaux: Niveau[] = [0, 1, 2];
const envers = (mot: string) => [...mot].reverse().join("");

chaqueLangue((langue) => {
  const themes = lireContenu<Theme[]>(langue, "mots-meles");

  test("chaque thème a dix mots complets qui ne se confondent pas", () => {
    assert.equal(new Set(themes.map((t) => t.id)).size, themes.length);
    for (const theme of themes) {
      const mots = theme.mots.map((m) => enLettres(m.mot));
      assert.equal(new Set(mots).size, 10, theme.id);
      for (const m of theme.mots) assert.ok(m.indice && VERSET.test(m.reference) && !cite(enLettres(m.indice), enLettres(m.mot), langue), m.mot);
      for (const mot of mots) {
        assert.match(mot, motDeGrille(langue));
        assert.notEqual(mot, envers(mot), "un palindrome se lirait deux fois");
        for (const autre of mots) {
          if (autre !== mot) assert.ok(!autre.includes(mot) && !autre.includes(envers(mot)), `${mot} dans ${autre}`);
        }
      }
    }
  });

  test("chaque grille cache une seule fois ses mots, dans les directions du niveau", () => {
    for (const theme of themes) {
      for (const niveau of niveaux) {
        for (let i = 0; i < 20; i++) {
          const { lignes, mots, directions } = REGLES[niveau];
          const grille = creerGrille(theme, niveau, langue);
          assert.equal(grille.lettres.length, COLONNES * lignes);
          assert.ok(grille.lettres.every((l) => (langue === "zh" ? /^\p{Script=Han}$/u : /^[A-Z]$/).test(l)));
          assert.equal(grille.mots.length, mots);
          for (const m of grille.mots) {
            assert.deepEqual(trouver(grille.lettres, enLettres(m.mot)), [m.cases]);
            const pas = m.cases[1] - m.cases[0];
            assert.ok(directions.some(([dx, dy]) => dy * COLONNES + dx === pas), m.mot);
          }
          assert.ok(!contientMotExclu(grille.lettres, grille.mots));
        }
      }
    }
  });

  test("un mot se sélectionne dans les deux sens", () => {
    const grille = creerGrille(themes[0], 2, langue);
    grille.mots.forEach(({ cases }, i) => {
      const [debut, fin] = [cases[0], cases[cases.length - 1]];
      assert.equal(motSelectionne(grille, ligneEntre(debut, fin, 11)!), i);
      assert.equal(motSelectionne(grille, ligneEntre(fin, debut, 11)!), i);
    });
    assert.equal(motSelectionne(grille, [0]), -1);
  });

  test("une ligne de travers est refusée au toucher et redressée au glissé", () => {
    assert.equal(ligneEntre(0, 14, 9), null);
    assert.deepEqual(ligneEntre(0, 14, 9, true), [0, 1, 2, 3, 4, 5]);
    assert.deepEqual(ligneEntre(0, 22, 9, true), [0, 10, 20, 30, 40]);
    assert.deepEqual(ligneEntre(72, 58, 9, true), [72, 64, 56, 48, 40]);
    // La diagonale s'arrête au bord de la grille.
    assert.deepEqual(ligneEntre(54, 76, 9, true), [54, 64, 74]);
  });

  test("les dix thèmes passent avant qu'un thème revienne", () => {
    const vus: string[] = [];
    for (let i = 0; i < themes.length; i++) vus.push(choisirTheme(themes, vus).id);
    assert.equal(new Set(vus).size, themes.length);
    assert.equal(choisirTheme(themes, vus).id, vus[0]);
  });

  test("points : aide et essais manqués", () => {
    assert.equal(pointsMots([0, 1, 2], [1, 5], 3), 44);
    assert.equal(pointsMots([], [], 4), 0);
  });
});

test("un mot exclu est repéré, sauf à l'intérieur d'un mot caché", () => {
  const lettres = [..."TARSEZZZZ", ..."Z".repeat(COLONNES)];
  assert.ok(contientMotExclu(lettres, []));
  assert.ok(!contientMotExclu(lettres, [{ cases: [0, 1, 2, 3, 4] }]));
});
