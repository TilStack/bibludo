import { melanger, type Niveau } from "./quiz.ts";

export interface Section {
  section: string;
  testament: "ancien" | "nouveau";
  /** Dans l'ordre de la Bible. */
  livres: string[];
}

export interface Etagere {
  titre: string;
  /** Les livres à ranger, dans le bon ordre. */
  ordre: string[];
  /** Les mêmes, mélangés. */
  depart: string[];
  /** Toute la section, pour l'apprendre une fois l'étagère rangée. */
  section?: string[];
}

/** Titres des étagères qui mélangent plusieurs sections. */
export type TitresEtageres = Record<"nouveau" | "ancien" | "tout", string>;

type Hasard = () => number;

export const ETAGERES_PAR_PARTIE = 3;
/** Nombre de livres par étagère selon le niveau. */
export const LIVRES_PAR_ETAGERE: Record<Niveau, number> = { 0: 5, 1: 6, 2: 7 };
export const POINTS_ETAGERE = 50;
export const COUT_VERIFICATION = 10;
export const SCORE_MAXIMUM = ETAGERES_PAR_PARTIE * POINTS_ETAGERE;

export const bienPlaces = (livres: readonly string[], ordre: readonly string[]) =>
  livres.filter((livre, i) => livre === ordre[i]).length;

/** Mélange les livres en n'en laissant pas plus d'un à sa place. */
function deranger(ordre: readonly string[], hasard: Hasard) {
  const depart = melanger(ordre, hasard);
  if (bienPlaces(depart, ordre) <= 1) return depart;
  // Décaler l'ordre d'un rang déplace tous les livres.
  return [...ordre.slice(1), ordre[0]];
}

/** Prend des livres au hasard, en gardant l'ordre de la Bible. */
function choisir(livres: readonly string[], nombre: number, hasard: Hasard) {
  const choisis = new Set(melanger(livres, hasard).slice(0, nombre));
  return livres.filter((livre) => choisis.has(livre));
}

/**
 * Facile : des livres qui se suivent. Moyen : des livres pris dans une longue section.
 * Difficile : des livres pris dans un testament entier, puis dans toute la Bible.
 */
export function preparerEtageres(
  sections: readonly Section[],
  titres: TitresEtageres,
  niveau: Niveau,
  hasard: Hasard = Math.random,
): Etagere[] {
  const nombre = LIVRES_PAR_ETAGERE[niveau];
  const etagere = (titre: string, ordre: string[], section?: string[]): Etagere =>
    ({ titre, ordre, depart: deranger(ordre, hasard), section });

  if (niveau === 2) {
    const livres = (testament?: Section["testament"]) =>
      sections.filter((s) => !testament || s.testament === testament).flatMap((s) => s.livres);
    return [
      etagere(titres.nouveau, choisir(livres("nouveau"), nombre, hasard)),
      etagere(titres.ancien, choisir(livres("ancien"), nombre, hasard)),
      etagere(titres.tout, choisir(livres(), nombre, hasard)),
    ];
  }
  // Au niveau moyen, une section doit être plus longue que l'étagère.
  const possibles = sections.filter((s) => niveau === 0 || s.livres.length > nombre);
  return melanger(possibles, hasard).slice(0, ETAGERES_PAR_PARTIE).map((s) => {
    const debut = Math.floor(hasard() * (s.livres.length - nombre + 1));
    const ordre = niveau === 0 ? s.livres.slice(debut, debut + nombre) : choisir(s.livres, nombre, hasard);
    return etagere(s.section, ordre, s.livres);
  });
}

export function echanger(livres: readonly string[], a: number, b: number) {
  const suite = [...livres];
  [suite[a], suite[b]] = [suite[b], suite[a]];
  return suite;
}

/** Chaque vérification ratée coûte dix points, mais une étagère rangée en rapporte au moins dix. */
export const pointsEtagere = (ratees: number) => Math.max(COUT_VERIFICATION, POINTS_ETAGERE - COUT_VERIFICATION * ratees);
