import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import type { Langue } from "../lib/langues.ts";
import { enLettres, type Theme } from "../lib/mots-meles.ts";
import {
  AGNEAU, ANGULAIRE, CASES, chercherCoups, conseil, COTE, coupAgneau, creerPartie, echanger, evaluer, indexerTresors, lettresPossibles,
  lireDictionnaire, LONGUEUR_MAXIMUM, MAIN, type Partie, PASSES_MAXIMUM, type Pierre, PIERRES_BLANCHES, PLATEAU, poser, POINTS_MAISON,
  POINTS_TRESOR, type Pose, SACS, type Tresor,
} from "../lib/pierres.ts";
import type { Niveau } from "../lib/quiz.ts";
import { chaqueLangue, lireContenu, VERSET } from "./langues.ts";

const chargerTresors = (langue: Langue) => indexerTresors([
  lireContenu<Tresor[]>(langue, "pierres"), lireContenu<Tresor[]>(langue, "mots-croises"),
  lireContenu<Theme[]>(langue, "mots-meles").flatMap((t) => t.mots),
]);
const lireMots = (langue: Langue) => readFileSync(new URL(`../public/mots/${langue}.txt`, import.meta.url), "utf8");
const charger = (langue: Langue) => {
  const tresors = chargerTresors(langue);
  return { tresors, dico: lireDictionnaire(lireMots(langue), tresors.keys()) };
};

/** Un hasard qui se répète d'une exécution à l'autre. */
function hasardFixe(graine: number) {
  let n = graine;
  return () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
}

const { tresors, dico } = charger("fr");
const vide = Array<Pierre | null>(CASES).fill(null);
let numero = 1000;
const enPose = (mot: string, debut: number, pas = 1): Pose => [...mot].map((lettre, i) => ({ case: debut + i * pas, pierre: { id: numero++, lettre } }));
const avec = (...poses: Pose[]) => {
  const cases = [...vide];
  for (const p of poses.flat()) cases[p.case] = p.pierre;
  return cases;
};
const essayer = (cases: Partie["cases"], pose: Pose) => evaluer("fr", cases, pose, dico, tresors);

test("le plateau est symétrique, avec la pierre angulaire au milieu", () => {
  assert.equal(PLATEAU[ANGULAIRE], "M2");
  for (let c = 0; c < CASES; c++) {
    const x = c % COTE;
    const y = Math.floor(c / COTE);
    for (const autre of [y * COTE + COTE - 1 - x, (COTE - 1 - y) * COTE + x, x * COTE + y]) assert.equal(PLATEAU[c], PLATEAU[autre]);
  }
});

test("les poses interdites ont chacune leur raison", () => {
  const erreur = (cases: Partie["cases"], pose: Pose) => essayer(cases, pose).erreur;
  assert.equal(erreur(vide, enPose("SEL", 0)), "angulaire");
  assert.equal(erreur(vide, enPose("A", ANGULAIRE)), "court");
  assert.equal(erreur(vide, enPose("SXL", ANGULAIRE)), "inconnu");
  assert.equal(erreur(vide, [...enPose("S", ANGULAIRE), ...enPose("E", ANGULAIRE + 2)]), "aligne");
  assert.equal(erreur(vide, [...enPose("S", ANGULAIRE), ...enPose("E", ANGULAIRE + COTE + 1)]), "aligne");
  const cases = avec(enPose("SEL", ANGULAIRE));
  assert.equal(erreur(cases, enPose("ROI", 0)), "touche");
  // Un mot ne déborde pas d'une ligne sur la suivante.
  assert.equal(erreur(cases, enPose("ROI", COTE - 1)), "aligne");
  assert.equal(erreur(vide, enPose("ROI", ANGULAIRE)), undefined);
});

test("les primes, les mots croisés, les trésors et les sept pierres sont comptés", () => {
  // MUR n'est pas un trésor : M3 sur la case M2, U2, R1.
  const mur = essayer(vide, enPose("MUR", ANGULAIRE));
  assert.ok(mur.erreur === undefined);
  const brut = 3 + 2 + 1;
  assert.equal(PLATEAU[ANGULAIRE + 1], undefined);
  assert.equal(PLATEAU[ANGULAIRE + 2], "L3");
  assert.equal(mur.points, (brut + 2) * 2);

  const sel = essayer(vide, enPose("SEL", ANGULAIRE));
  assert.ok(sel.erreur === undefined && sel.mots[0].tresor);
  assert.equal(sel.points, (1 + 1 + 3 * 3) * 2 + POINTS_TRESOR);

  // Le S de MURS sert aussi à SA, vers le bas : deux mots comptés, et les primes déjà couvertes ne servent plus.
  const cases = avec(enPose("MUR", ANGULAIRE));
  const double = essayer(cases, enPose("SA", ANGULAIRE + 3, COTE));
  assert.ok(double.erreur === undefined);
  assert.deepEqual(double.mots.map((m) => m.mot), ["SA", "MURS"]);

  const maison = essayer(vide, enPose("MAISONS", ANGULAIRE - 3));
  assert.ok(maison.erreur === undefined && maison.maison);
  assert.equal(maison.points, maison.mots[0].points + POINTS_MAISON);
});

test("une pierre seule se rattache dans les deux sens", () => {
  const cases = avec(enPose("MUR", ANGULAIRE));
  const s = essayer(cases, enPose("S", ANGULAIRE + 3));
  assert.ok(s.erreur === undefined);
  assert.deepEqual(s.mots.map((m) => m.mot), ["MURS"]);
});

test("une pierre blanche ne vaut rien, et perd sa lettre dans le sac", () => {
  const partie = creerPartie("fr", hasardFixe(3));
  const blanche: Pierre = { id: 999, lettre: "R", blanche: true };
  const avecElle: Partie = { ...partie, mains: [[blanche, ...partie.mains[0].slice(1)], partie.mains[1]] };
  const suite = echanger("fr", avecElle, [999], hasardFixe(4));
  assert.equal(suite.sac.find((p) => p.id === 999)?.lettre, "");
  assert.equal(suite.sac.length, partie.sac.length);
  assert.equal(suite.mains[0].length, MAIN);
  assert.equal(suite.tour, 1);
});

test("la partie s'arrête quand tout le monde passe, et les pierres restantes sont retirées", () => {
  let partie: Partie = { ...creerPartie("fr", hasardFixe(5)), scores: [100, 100] };
  for (let i = 0; i < PASSES_MAXIMUM; i++) {
    assert.equal(partie.finie, false);
    partie = echanger("fr", partie, []);
  }
  assert.ok(partie.finie && partie.scores[0] < 100 && partie.scores[1] < 100);
});

test("celui qui pose sa dernière pierre gagne les points restants de l'autre", () => {
  const pose = enPose("SEL", ANGULAIRE);
  const partie: Partie = { cases: vide, sac: [], mains: [pose.map((p) => p.pierre), [{ id: 1, lettre: "Z" }]], scores: [0, 20], tour: 0, passes: 0, finie: false };
  const suite = poser("fr", partie, pose, 5);
  assert.ok(suite.finie);
  assert.deepEqual(suite.scores, [5 + 6, 20 - 6]);
});

test("l'agneau connaît plus de mots, et joue mieux, à chaque niveau", () => {
  assert.ok(AGNEAU[0].frequence > AGNEAU[1].frequence && AGNEAU[1].frequence > AGNEAU[2].frequence);
  assert.ok(AGNEAU[0].force < AGNEAU[1].force && AGNEAU[1].force < AGNEAU[2].force);
  const partie = creerPartie("fr", hasardFixe(8));
  const points = ([0, 1, 2] as Niveau[]).map((niveau) => coupAgneau("fr", partie, dico, tresors, niveau)?.points ?? 0);
  assert.ok(points[0] <= points[1] && points[1] <= points[2]);
});

chaqueLangue((langue) => {
  const { tresors, dico } = charger(langue);

  test("les trésors propres à ce jeu sont courts, sourcés, et faciles à écrire", () => {
    const courts = lireContenu<Tresor[]>(langue, "pierres");
    assert.equal(new Set(courts.map((t) => enLettres(t.mot))).size, courts.length);
    const seul = lireDictionnaire(lireMots(langue), []);
    for (const { mot, indice, reference } of courts) {
      // La liste chinoise ignore des mots de la Bible, que les trésors ajoutent : il faut au moins leurs caractères.
      assert.ok(langue === "zh" ? [...mot].every((l) => lettresPossibles(langue).includes(l)) : seul.has(enLettres(mot)), mot);
      assert.ok(indice.length > 4 && indice.length < 90 && VERSET.test(reference), mot);
      assert.ok(!enLettres(indice).split(/[^\p{L}]+/u).includes(enLettres(mot)), mot);
    }
  });

  test("les mots du dictionnaire s'écrivent avec les lettres du jeu, du plus petit au plus grand", () => {
    const lettres = new Set(lettresPossibles(langue));
    const mots = [...lireDictionnaire(lireMots(langue), []).keys()];
    assert.ok(mots.length > (langue === "zh" ? 300 : 50000));
    assert.deepEqual(mots, [...new Set(mots)].sort());
    assert.ok(mots.every((mot) => mot.length >= 2 && mot.length <= LONGUEUR_MAXIMUM && [...mot].every((l) => lettres.has(l))));
  });

  test("une partie entière va au bout sans perdre de pierre, avec des coups toujours valables", () => {
    const hasard = hasardFixe(11);
    const total = Object.values(SACS[langue]).join("").length + PIERRES_BLANCHES;
    let partie = creerPartie(langue, hasard);
    let poses = 0;
    for (let tour = 0; !partie.finie; tour++) {
      assert.ok(tour < 200);
      const coup = coupAgneau(langue, partie, dico, tresors, 1);
      if (coup) {
        const verifie = evaluer(langue, partie.cases, coup.pose, dico, tresors);
        assert.ok(verifie.erreur === undefined && verifie.points === coup.points);
        // Seul le chinois laisse des pierres voisines sans former de mot.
        if (langue === "zh") assert.ok(verifie.mots.every((m) => dico.has(m.mot)));
        partie = poser(langue, partie, coup.pose, coup.points);
        poses++;
      } else partie = echanger(langue, partie, partie.mains[partie.tour].map((p) => p.id), hasard);
      const ids = [...partie.cases.filter((p) => p !== null), ...partie.sac, ...partie.mains.flat()].map((p) => p.id);
      assert.deepEqual([ids.length, new Set(ids).size], [total, total]);
    }
    assert.ok(poses >= 10);
  });

  test("le premier tour offre presque toujours un conseil", () => {
    const trouves = Array.from({ length: 20 }, (_, i) => conseil(langue, creerPartie(langue, hasardFixe(100 + i)), dico, tresors)).filter(Boolean);
    assert.ok(trouves.length >= 18);
  });

  test("les coups cherchés respectent la fréquence demandée", () => {
    for (const { mots } of chercherCoups(langue, creerPartie(langue, hasardFixe(21)), dico, tresors, 3)) assert.equal(dico.get(mots[0].mot), 3);
  });
});
