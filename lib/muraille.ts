import type { Niveau } from "./quiz.ts";

/**
 * « Bâtis la muraille », d'après le livre de Néhémie : dix portes à relever avec une grue.
 * On récolte d'abord des pierres dans la carrière (`carriere.ts`), puis on lâche chacune au bon moment
 * pour l'empiler sur la précédente. Une pierre manquée est perdue ; une pierre de trop sert à la porte suivante.
 */

/** Les dix portes de Néhémie 3, dans l'ordre du texte. Leurs noms sont dans `textes/`. */
export const PORTES = ["brebis", "poissons", "vieille", "vallee", "fumier", "source", "eaux", "chevaux", "orient", "miphkad"] as const;

/** Pierres à poser, porte après porte : cinquante-deux, comme les jours du chantier (Néhémie 6.15). */
export const PIERRES = [4, 4, 4, 5, 5, 5, 6, 6, 6, 7] as const;
export const JOURS = PIERRES.reduce<number>((somme, n) => somme + n, 0);
/** Pierres posées avant de commencer cette porte. */
export const joursAvant = (porte: number) => PIERRES.slice(0, porte).reduce<number>((somme, n) => somme + n, 0);

/** Chaque moment de la journée a sa difficulté : rien, le vent, une corde qui balance mal, puis les deux. */
export const AMBIANCES = ["matin", "vent", "soir", "nuit"] as const;
export const ambianceDe = (porte: number) => Math.min(AMBIANCES.length - 1, Math.floor(porte / 3));

/** Une pierre manquée coûte des points, sans jamais descendre sous zéro. */
export const POINTS = { parfaite: 10, posee: 6, ratee: 2 } as const;
export const scoreMaximum = JOURS * POINTS.parfaite;

/* --- Le chantier : ce qui se garde d'un jour à l'autre --- */

/** `reserve` : pierres récoltées et pas encore posées. */
export interface Chantier { portes: number; points: number; reserve: number }
export const chantierVide = (): Chantier => ({ portes: 0, points: 0, reserve: 0 });

/** Relit un chantier gardé. Une valeur abîmée ou finie redonne un chantier vide. */
export function relireChantier(valeur: unknown): Chantier {
  if (typeof valeur !== "object" || valeur === null) return chantierVide();
  const { portes, points, reserve } = valeur as Partial<Record<keyof Chantier, unknown>>;
  if (![portes, points, reserve].every((n) => Number.isInteger(n) && (n as number) >= 0)) return chantierVide();
  const lu = { portes, points, reserve } as Chantier;
  return lu.portes < PORTES.length ? { ...lu, points: Math.min(scoreMaximum, lu.points) } : chantierVide();
}

/* --- La grue --- */

/** Mesures d'une pierre, dans l'unité du dessin. */
export const PIERRE = { largeur: 2.1, hauteur: 0.72 } as const;
/** Hauteur d'où tombe la pierre, et course de la grue de chaque côté. */
export const SUSPENDUE = 2.35;
const COURSE = 1.9;
const GRAVITE = 20;
/** `vent` : de combien une pierre dérive pendant sa chute. */
const ADRESSE: Record<Niveau, { vitesse: number; marge: number; parfaite: number; vent: number }> = {
  0: { vitesse: 1.15, marge: 0.95, parfaite: 0.2, vent: 0.4 },
  1: { vitesse: 1.5, marge: 0.82, parfaite: 0.16, vent: 0.6 },
  2: { vitesse: 1.95, marge: 0.68, parfaite: 0.12, vent: 0.8 },
};

export interface Tour {
  niveau: Niveau;
  /** Numéro de la porte, de 0 à 9. */
  porte: number;
  total: number;
  /** Place de chaque pierre posée, de bas en haut. */
  posees: number[];
  /** La pierre en cours. `y` part de la pose. */
  bloc: { x: number; y: number; vy: number; etat: "tient" | "tombe" | "rate" };
  phase: number;
  /** Côté où souffle le vent : -1, 0 ou 1. Il change après chaque pierre. */
  vent: number;
  /** Pierres parfaites à la suite. */
  serie: number;
  /** Pierres qui attendent, avec celle de la grue. */
  reserve: number;
  points: number;
  /** `vide` : plus de pierres, il faut retourner à la carrière. */
  etat: "jeu" | "gagne" | "vide";
}

export type Evenement = { genre: "posee"; parfaite: boolean; serie: number } | { genre: "ratee" } | { genre: "gagne" } | { genre: "vide" };

const souffler = (porte: number, hasard: () => number) => (ambianceDe(porte) % 2 === 1 ? (hasard() < 0.5 ? -1 : 1) : 0);

export function commencerTour(porte: number, niveau: Niveau, reserve: number, hasard = Math.random): Tour {
  return {
    niveau, porte, total: PIERRES[porte], posees: [], bloc: { x: COURSE, y: SUSPENDUE, vy: 0, etat: "tient" }, phase: Math.PI / 2,
    vent: souffler(porte, hasard), serie: 0, reserve, points: 0, etat: reserve > 0 ? "jeu" : "vide",
  };
}

export const dernierePlace = (p: Tour) => p.posees.at(-1) ?? 0;
export const manquantes = (p: Tour) => p.total - p.posees.length;

/** De nouvelles pierres arrivent de la carrière : la porte reprend où elle en était. */
export function livrer(p: Tour, pierres: number) {
  p.reserve += pierres;
  if (p.etat === "vide" && p.reserve > 0) p.etat = "jeu";
}

/** Où se poserait la pierre lâchée maintenant. */
export const chute = (p: Tour) => p.bloc.x + p.vent * ADRESSE[p.niveau].vent;

export function lacher(p: Tour) {
  if (p.etat !== "jeu" || p.bloc.etat !== "tient") return false;
  p.bloc.etat = "tombe";
  p.bloc.vy = 0;
  return true;
}

export function avancerTour(p: Tour, dt: number, hasard = Math.random): Evenement[] {
  if (p.etat !== "jeu") return [];
  const { bloc } = p;
  const { vitesse, marge, parfaite, vent } = ADRESSE[p.niveau];
  // La grue continue pendant la chute : on ne peut pas compter toujours le même temps.
  const balance = ambianceDe(p.porte) >= 2 ? 1 + 0.45 * Math.sin(p.phase * 0.37) : 1;
  p.phase += dt * vitesse * (1 + p.porte * 0.035) * balance;
  const reprendre = () => {
    Object.assign(bloc, { x: Math.sin(p.phase) * COURSE, y: SUSPENDUE, vy: 0, etat: "tient" });
    p.vent = souffler(p.porte, hasard);
  };
  if (bloc.etat === "tient") {
    bloc.x = Math.sin(p.phase) * COURSE;
    return [];
  }
  const avant = Math.min(SUSPENDUE, bloc.y);
  bloc.vy += GRAVITE * dt;
  bloc.y -= bloc.vy * dt;
  const place = dernierePlace(p);
  if (bloc.etat === "rate") {
    bloc.x += Math.sign(bloc.x - place || 1) * dt * 2;
    if (bloc.y > -(p.posees.length + 1) * PIERRE.hauteur) return [];
    reprendre();
    if (p.reserve > 0) return [];
    p.etat = "vide";
    return [{ genre: "vide" }];
  }
  // Le vent pousse en proportion de la hauteur perdue : la dérive ne dépend pas de la vitesse de l'appareil.
  bloc.x += (p.vent * vent * (avant - Math.max(0, bloc.y))) / SUSPENDUE;
  if (bloc.y > 0) return [];
  const ecart = Math.abs(bloc.x - place);
  if (ecart > marge) {
    bloc.etat = "rate";
    bloc.vy = -2;
    p.reserve--;
    p.points = Math.max(0, p.points - POINTS.ratee);
    p.serie = 0;
    return [{ genre: "ratee" }];
  }
  const juste = ecart <= parfaite;
  p.posees.push(juste ? place : bloc.x);
  p.reserve--;
  p.points += juste ? POINTS.parfaite : POINTS.posee;
  p.serie = juste ? p.serie + 1 : 0;
  reprendre();
  const evenements: Evenement[] = [{ genre: "posee", parfaite: juste, serie: p.serie }];
  if (p.posees.length === p.total) {
    p.etat = "gagne";
    evenements.push({ genre: "gagne" });
  } else if (p.reserve === 0) {
    p.etat = "vide";
    evenements.push({ genre: "vide" });
  }
  return evenements;
}

/* --- L'histoire --- */

export type Qui = "agneau" | "nehemie" | "hanani" | "dieu" | "roi" | "peuple" | "tobija";
/** Une réplique : une parole de la Bible (`muraille.json`), ou une phrase de `textes/`. */
export type Replique = { qui: Qui; verset: string } | { qui: Qui; phrase: number };

/** Dieu n'a pas de visage : une lumière, et seulement les mots de la Bible. */
export const HISTOIRE: readonly (readonly Replique[])[] = [
  [{ qui: "agneau", phrase: 0 }, { qui: "hanani", verset: "nouvelle" }],
  [{ qui: "nehemie", verset: "priere" }, { qui: "dieu", verset: "promesse" }],
  [{ qui: "roi", verset: "roi" }, { qui: "nehemie", verset: "demande" }],
  [{ qui: "nehemie", verset: "appel" }, { qui: "peuple", verset: "reponse" }, { qui: "tobija", verset: "moquerie" }, { qui: "agneau", phrase: 1 }],
];
/** Tous les versets du jeu : l'histoire, puis le bilan. */
export const VERSETS = [...HISTOIRE.flat().flatMap((r) => ("verset" in r ? [r.verset] : [])), "fin"];
