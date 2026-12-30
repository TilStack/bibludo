import type { Niveau } from "./quiz.ts";

/**
 * La carrière de « Bâtis la muraille » : on échange deux tuiles voisines pour en aligner trois, ou plus.
 * Trois morceaux de pierre retirés font une pierre taillée, que la grue posera ensuite sur le mur.
 */

export const COTE = 7;
export const GENRES = ["pierre", "bois", "jarre", "truelle", "lampe", "corde"] as const;
export type Genre = (typeof GENRES)[number];
/** Morceaux de pierre pour une pierre taillée. */
export const MORCEAUX = 3;
/** Échanges permis à chaque visite, et sortes de tuiles. */
const REGLES: Record<Niveau, { coups: number; genres: number }> = { 0: { coups: 10, genres: 5 }, 1: { coups: 11, genres: 6 }, 2: { coups: 10, genres: 6 } };

/** Un marteau casse sa rangée et sa colonne. Un cor appelle toutes les tuiles de la sorte qu'on lui donne. */
export interface Tuile { id: number; genre: Genre; pouvoir?: "marteau" | "cor" }
/** Les cases, rangée après rangée, du haut vers le bas. */
export type Grille = readonly Tuile[];

export interface Carriere {
  niveau: Niveau;
  grille: Grille;
  coups: number;
  /** Morceaux de pierre récoltés pendant cette visite. */
  morceaux: number;
  prochain: number;
}

/** Une étape à montrer : les tuiles qui cassent, puis la grille après la chute. `morceaux` compte la récolte depuis le début de la visite. */
export interface Vague { cassees: ReadonlySet<number>; taillee: boolean; morceaux: number; grille: Grille }

const rang = (i: number) => Math.floor(i / COTE);
const colonne = (i: number) => i % COTE;
export const voisines = (a: number, b: number) => Math.abs(rang(a) - rang(b)) + Math.abs(colonne(a) - colonne(b)) === 1;
export const taillees = (morceaux: number) => Math.floor(morceaux / MORCEAUX);

const CASES = Array.from({ length: COTE * COTE }, (_, i) => i);
const LIGNES = Array.from({ length: COTE }, (_, n) => [CASES.filter((i) => rang(i) === n), CASES.filter((i) => colonne(i) === n)]).flat();

/** Les groupes alignés. Deux alignements de la même sorte qui se croisent ne font qu'un groupe. */
export function trouver(grille: Grille): number[][] {
  const groupes: Set<number>[] = [];
  for (const ligne of LIGNES) {
    for (let debut = 0; debut < COTE; ) {
      const premiere = grille[ligne[debut]];
      let fin = debut + 1;
      while (fin < COTE && premiere.pouvoir !== "cor" && grille[ligne[fin]].genre === premiere.genre && grille[ligne[fin]].pouvoir !== "cor") fin++;
      if (fin - debut >= 3) {
        const suite = ligne.slice(debut, fin);
        const croise = groupes.find((g) => suite.some((i) => g.has(i)));
        if (croise) suite.forEach((i) => croise.add(i));
        else groupes.push(new Set(suite));
      }
      debut = fin;
    }
  }
  return groupes.map((g) => [...g]);
}

function echangees(grille: Grille, a: number, b: number): Grille {
  const suite = [...grille];
  [suite[a], suite[b]] = [suite[b], suite[a]];
  return suite;
}

const vaut = (grille: Grille, a: number, b: number) => grille[a].pouvoir === "cor" || grille[b].pouvoir === "cor" || trouver(echangees(grille, a, b)).length > 0;

/** Un échange utile, de préférence avec de la pierre. Sert d'indice, et dit si la grille est bloquée. */
export function indice(grille: Grille): [number, number] | null {
  let secours: [number, number] | null = null;
  for (const a of CASES) {
    for (const b of [a + 1, a + COTE]) {
      if (b >= CASES.length || !voisines(a, b) || !vaut(grille, a, b)) continue;
      const suite = echangees(grille, a, b);
      if (trouver(suite).some((g) => suite[g[0]].genre === "pierre")) return [a, b];
      secours ??= [a, b];
    }
  }
  return secours;
}

export function ouvrirCarriere(niveau: Niveau, hasard = Math.random): Carriere {
  let prochain = 0;
  for (;;) {
    const grille: Tuile[] = CASES.map(() => ({ id: prochain++, genre: tirer(niveau, hasard) }));
    if (trouver(grille).length === 0 && indice(grille)) return { niveau, grille, coups: REGLES[niveau].coups, morceaux: 0, prochain };
  }
}

/** La pierre sort deux fois plus souvent que le reste : c'est elle qu'on cherche. */
const tirer = (niveau: Niveau, hasard: () => number) => GENRES[Math.max(0, Math.floor(hasard() * (REGLES[niveau].genres + 1)) - 1)];

/** Échange deux tuiles voisines et joue toutes les chutes. `null` si l'échange n'aligne rien : il ne coûte alors aucun coup. */
export function echanger(p: Carriere, a: number, b: number, hasard = Math.random): Vague[] | null {
  if (p.coups === 0 || !voisines(a, b) || !vaut(p.grille, a, b)) return null;
  p.coups--;
  let grille = echangees(p.grille, a, b);
  const vagues: Vague[] = [];
  /** Tuiles appelées par un cor, au premier passage seulement. */
  let appelees: number[] = [];
  for (const [cor, autre] of [[a, b], [b, a]]) {
    if (grille[cor].pouvoir !== "cor") continue;
    const { genre, pouvoir } = grille[autre];
    appelees = [cor, ...(pouvoir === "cor" ? CASES : CASES.filter((i) => grille[i].genre === genre))];
  }
  for (;;) {
    const groupes = trouver(grille);
    const aCasser = new Set([...appelees, ...groupes.flat()]);
    appelees = [];
    if (aCasser.size === 0) break;
    // Un marteau touché casse à son tour, et peut en toucher un autre.
    for (const i of aCasser) {
      if (grille[i].pouvoir === "marteau") for (const j of CASES) if (rang(j) === rang(i) || colonne(j) === colonne(i)) aCasser.add(j);
    }
    const cassees = new Set([...aCasser].map((i) => grille[i].id));
    const morceaux = [...aCasser].filter((i) => grille[i].genre === "pierre" && grille[i].pouvoir !== "cor").length;
    const taillee = taillees(p.morceaux + morceaux) > taillees(p.morceaux);
    p.morceaux += morceaux;
    // Quatre tuiles laissent un marteau, cinq un cor, là où le joueur a poussé.
    const cadeaux = new Map<number, Tuile>();
    for (const groupe of groupes) {
      if (groupe.length < 4) continue;
      const place = groupe.find((i) => vagues.length === 0 && (i === a || i === b)) ?? groupe[1];
      cadeaux.set(place, { id: p.prochain++, genre: grille[place].genre, pouvoir: groupe.length === 4 ? "marteau" : "cor" });
    }
    const suite = [...grille];
    for (let c = 0; c < COTE; c++) {
      const restent: Tuile[] = [];
      for (let r = COTE - 1; r >= 0; r--) {
        const i = r * COTE + c;
        const tuile = cadeaux.get(i) ?? (aCasser.has(i) ? undefined : grille[i]);
        if (tuile) restent.push(tuile);
      }
      while (restent.length < COTE) restent.push({ id: p.prochain++, genre: tirer(p.niveau, hasard) });
      restent.forEach((tuile, n) => { suite[(COTE - 1 - n) * COTE + c] = tuile; });
    }
    grille = suite;
    vagues.push({ cassees, taillee, morceaux: p.morceaux, grille });
  }
  // Plus rien à échanger : les tuiles se mélangent.
  while (!indice(grille) || trouver(grille).length > 0) {
    const melange = [...grille];
    for (let i = melange.length - 1; i > 0; i--) {
      const j = Math.floor(hasard() * (i + 1));
      [melange[i], melange[j]] = [melange[j], melange[i]];
    }
    grille = melange;
    if (!GENRES.some((genre) => grille.filter((t) => t.genre === genre).length >= 3)) grille = ouvrirCarriere(p.niveau, hasard).grille.map((t) => ({ ...t, id: p.prochain++ }));
    vagues.push({ cassees: new Set(), taillee: false, morceaux: p.morceaux, grille });
  }
  p.grille = grille;
  return vagues;
}
