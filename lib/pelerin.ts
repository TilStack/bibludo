import type { Niveau } from "./quiz.ts";

/**
 * Les règles du « Voyage du pèlerin », sans écran ni horloge : `avancer` fait passer un court instant.
 * Chrétien avance toujours, à la même vitesse : le joueur ne fait que sauter.
 * Les distances sont en unités du monde. L'axe `y` descend, comme à l'écran, et une position donne les pieds du pèlerin.
 */

/** Les six étapes du livre. Une étape se joue quand elle a un parcours dans `PARCOURS`. */
export const ETAPES = ["bourbier", "croix", "colline", "vallee", "foire", "fleuve"] as const;
export type Etape = (typeof ETAPES)[number];

export const HAUTEUR_MONDE = 400;
/** Surface de la boue : elle remplit tout ce qui n'est pas du sol. */
export const BOUE = 324;
/** Durée d'un pas de calcul, en secondes. */
export const PAS = 1 / 60;

export const TAILLE = { largeur: 22, hauteur: 42 };
const VITESSE_BOUE = 45;
const ACCELERATION = 1000;
const GRAVITE = 1500;
const CHUTE_MAXIMUM = 560;
/** Avec le fardeau, Chrétien saute bas. Il en sera libéré à la Croix. */
const SAUT = 470;
/** Pour sortir de la boue, tant qu'on n'est pas trop enfoncé. */
const SAUT_BOUE = 350;
/** Tolérances : sauter juste après le bord, ou appuyer juste avant de toucher le sol. */
const SURSIS = 0.1;
const MEMOIRE_SAUT = 0.13;
/** Enfoncé jusque-là, il faut l'aide de Secourable. */
export const NOYADE = 38;
const INVINCIBLE = 1.6;
const DUREE_SECOURS = 0.9;

export const POINTS = { lumiere: 5, rouleau: 25, coeur: 20 };

export interface Regles {
  coeurs: number;
  /** Vitesse de la marche. */
  vitesse: number;
  /** Vitesse à laquelle la boue avale le pèlerin, puis les touffes d'herbe qui le portent. */
  boue: number;
  touffe: number;
  doute: number;
  /** Rythme des troncs, qui montent et descendent. */
  tronc: number;
  /** Secondes de lumière données par un rouleau. */
  lampe: number;
  /** Peut-on repartir du dernier abri quand il n'y a plus de cœurs ? */
  relever: boolean;
  /** Force du brouillard, de 0 à 1. */
  brume: number;
}

export const REGLES: Record<Niveau, Regles> = {
  0: { coeurs: 5, vitesse: 130, boue: 26, touffe: 26, doute: 34, tronc: 1, lampe: 11, relever: true, brume: 0.35 },
  1: { coeurs: 4, vitesse: 150, boue: 34, touffe: 42, doute: 48, tronc: 1.15, lampe: 9, relever: true, brume: 0.65 },
  2: { coeurs: 3, vitesse: 170, boue: 44, touffe: 62, doute: 64, tronc: 1.3, lampe: 7, relever: false, brume: 0.85 },
};

export interface Sol { x: number; y: number; largeur: number }

/** Un appui au-dessus de la boue. On le traverse en sautant d'en bas. */
export interface Appui extends Sol {
  genre: "pierre" | "touffe" | "tronc";
  /** Un tronc monte et descend de cette hauteur, autour de sa place. Jamais de côté : le pèlerin ne peut pas l'attendre. */
  dy?: number;
  periode?: number;
}

export interface Doute {
  /** Il va et vient entre ces deux bornes. */
  de: number;
  a: number;
  y: number;
  /** Présent à partir de ce niveau. */
  niveau?: Niveau;
}

/** `y` : hauteur du sol à cet endroit, 300 par défaut. */
export interface Rencontre { id: string; x: number; y?: number; qui: "evangeliste" | "agneau" | "secourable" }

export interface Parcours {
  depart: number;
  arrivee: number;
  fin: number;
  sols: Sol[];
  appuis: Appui[];
  lumieres: { x: number; y: number }[];
  /** Un verset du fichier `pelerin.json` par rouleau. */
  rouleaux: { id: string; x: number; y: number }[];
  doutes: Doute[];
  rencontres: Rencontre[];
  /** Où commence et finit le brouillard. */
  brume: [number, number];
}

/** Des lumières en arc, au-dessus d'un saut. */
const arc = (x: number, y: number, nombre = 3, largeur = 60) =>
  Array.from({ length: nombre }, (_, i) => {
    const t = nombre === 1 ? 0 : (2 * i) / (nombre - 1) - 1;
    return { x: x + (t * largeur) / 2, y: y + 22 * t * t };
  });
const ligne = (x: number, y: number, nombre: number, ecart = 36) => Array.from({ length: nombre }, (_, i) => ({ x: x + i * ecart, y }));

export const PARCOURS: Partial<Record<Etape, Parcours>> = {
  bourbier: {
    depart: 40,
    arrivee: 5210,
    fin: 5400,
    sols: [
      { x: -200, y: 300, largeur: 780 },
      { x: 580, y: 262, largeur: 90 },
      { x: 670, y: 300, largeur: 90 },
      { x: 825, y: 300, largeur: 480 },
      { x: 1370, y: 300, largeur: 230 },
      // L'île au milieu du bourbier
      { x: 3030, y: 300, largeur: 330 },
      { x: 4690, y: 300, largeur: 270 },
      { x: 4960, y: 262, largeur: 90 },
      { x: 5050, y: 224, largeur: 550 },
    ],
    appuis: [
      { genre: "pierre", x: 960, y: 238, largeur: 66 },
      { genre: "pierre", x: 1660, y: 300, largeur: 66 },
      { genre: "pierre", x: 1788, y: 296, largeur: 62 },
      { genre: "pierre", x: 1915, y: 284, largeur: 66 },
      { genre: "touffe", x: 2045, y: 298, largeur: 60 },
      { genre: "touffe", x: 2168, y: 298, largeur: 60 },
      { genre: "pierre", x: 2292, y: 292, largeur: 80 },
      { genre: "tronc", x: 2432, y: 296, largeur: 78, dy: 10, periode: 3 },
      { genre: "tronc", x: 2570, y: 290, largeur: 78, dy: 14, periode: 3.8 },
      { genre: "pierre", x: 2708, y: 290, largeur: 76 },
      { genre: "pierre", x: 2824, y: 238, largeur: 60 },
      { genre: "pierre", x: 2912, y: 190, largeur: 58 },
      { genre: "pierre", x: 3420, y: 296, largeur: 56 },
      { genre: "touffe", x: 3538, y: 298, largeur: 54 },
      { genre: "touffe", x: 3654, y: 292, largeur: 54 },
      { genre: "tronc", x: 3772, y: 272, largeur: 64, dy: 14, periode: 3.4 },
      { genre: "pierre", x: 3896, y: 238, largeur: 60 },
      { genre: "pierre", x: 4022, y: 262, largeur: 60 },
      { genre: "touffe", x: 4146, y: 296, largeur: 54 },
      { genre: "tronc", x: 4262, y: 294, largeur: 76, dy: 12, periode: 3.2 },
      { genre: "tronc", x: 4400, y: 292, largeur: 76, dy: 14, periode: 2.8 },
      { genre: "pierre", x: 4538, y: 294, largeur: 90 },
    ],
    lumieres: [
      ...ligne(250, 272, 4), ...arc(625, 220), ...arc(792, 236), ...ligne(1090, 272, 4), ...arc(1337, 236), ...ligne(1450, 272, 3),
      ...arc(1630, 236), ...arc(1757, 232), ...arc(1882, 226), ...arc(2010, 228), ...arc(2136, 232), ...arc(2260, 230), ...arc(2402, 232), ...arc(2540, 226), ...arc(2678, 226),
      ...arc(2854, 192, 1), ...ligne(3120, 272, 4), ...arc(3390, 236), ...arc(3508, 232), ...arc(3623, 228), ...arc(3803, 188, 1), ...arc(3989, 184),
      ...arc(4115, 214), ...arc(4231, 230), ...arc(4369, 228), ...arc(4507, 228), ...arc(4658, 236), ...ligne(4740, 272, 4), ...arc(5005, 220), ...ligne(5080, 196, 3),
    ],
    rouleaux: [
      { id: "lampe", x: 993, y: 206 },
      { id: "boue", x: 2940, y: 156 },
      { id: "promesse", x: 3926, y: 178 },
    ],
    doutes: [
      { de: 1080, a: 1270, y: 300 },
      { de: 3190, a: 3330, y: 300 },
      { de: 4740, a: 4930, y: 300 },
      { de: 5070, a: 5150, y: 224, niveau: 1 },
    ],
    rencontres: [
      { id: "depart", x: 80, qui: "agneau" },
      { id: "evangeliste", x: 490, qui: "evangeliste" },
      { id: "doutes", x: 870, qui: "agneau" },
      { id: "bourbier", x: 1420, qui: "agneau" },
      { id: "touffes", x: 1918, y: 284, qui: "agneau" },
      { id: "secourable", x: 3075, qui: "secourable" },
      { id: "porte", x: 4720, qui: "agneau" },
    ],
    brume: [3380, 4680],
  },
};

export interface Partie {
  temps: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  auSol: boolean;
  dansBoue: boolean;
  /** Rang de l'appui sous les pieds, ou -1. */
  appui: number;
  /** Enfoncement de chaque appui. Seules les touffes bougent. */
  enfonces: number[];
  sursis: number;
  memoireSaut: number;
  sautAvant: boolean;
  invincible: number;
  /** Secondes de lumière restantes. */
  lampe: number;
  /** Le dernier endroit sûr, au bord du prochain saut, où Secourable ramène le pèlerin. */
  abri: { x: number; y: number };
  secours: number;
  /** Ramené à l'abri, le pèlerin attend le prochain saut pour repartir. */
  attend: boolean;
  coeurs: number;
  /** Combien de fois le pèlerin s'est relevé après avoir perdu tous ses cœurs. */
  releves: number;
  lumieres: boolean[];
  rouleaux: boolean[];
  dissipes: boolean[];
  rencontres: boolean[];
  finie: "arrivee" | "perdu" | null;
}

export type Evenement =
  | { genre: "saut" | "lumiere" | "boue" | "secours" | "touche" | "dissipe" | "arrivee" | "perdu" }
  | { genre: "rouleau" | "rencontre"; id: string };

export function commencer(parcours: Parcours, niveau: Niveau): Partie {
  return {
    temps: 0, x: parcours.depart, y: 300, vx: 0, vy: 0, auSol: true, dansBoue: false, appui: -1,
    enfonces: parcours.appuis.map(() => 0), sursis: 0, memoireSaut: 0, sautAvant: false, invincible: 0, lampe: 0,
    abri: { x: parcours.depart, y: 300 }, secours: 0, attend: false, coeurs: REGLES[niveau].coeurs, releves: 0,
    lumieres: parcours.lumieres.map(() => false), rouleaux: parcours.rouleaux.map(() => false),
    dissipes: parcours.doutes.map(() => false), rencontres: parcours.rencontres.map(() => false), finie: null,
  };
}

/** Repart du dernier abri, avec tous ses cœurs. */
export function relever(partie: Partie, niveau: Niveau) {
  Object.assign(partie, {
    ...partie.abri, vx: 0, vy: 0, auSol: true, dansBoue: false, appui: -1, secours: 0, attend: true, invincible: INVINCIBLE,
    coeurs: REGLES[niveau].coeurs, releves: partie.releves + 1, finie: null,
  });
}

/** Place d'un appui à cet instant. */
export function placeAppui(appui: Appui, enfonce: number, temps: number, niveau: Niveau) {
  if (appui.genre !== "tronc") return { x: appui.x, y: appui.y + enfonce };
  const phase = Math.sin((temps * REGLES[niveau].tronc * 2 * Math.PI) / (appui.periode ?? 5));
  return { x: appui.x, y: appui.y + (appui.dy ?? 0) * phase };
}

export function placeDoute(doute: Doute, temps: number, niveau: Niveau) {
  const trajet = doute.a - doute.de;
  const parcouru = (temps * REGLES[niveau].doute) % (2 * trajet);
  return parcouru < trajet ? { x: doute.de + parcouru, sens: 1 } : { x: doute.a - (parcouru - trajet), sens: -1 };
}

export const doutePresent = (doute: Doute, niveau: Niveau) => niveau >= (doute.niveau ?? 0);

const approcher = (valeur: number, but: number, pas: number) => (valeur < but ? Math.min(but, valeur + pas) : Math.max(but, valeur - pas));

/** Fait passer un pas de temps ; `saut` dit si le joueur appuie. Modifie la partie et rend ce qui vient d'arriver. */
export function avancer(partie: Partie, parcours: Parcours, niveau: Niveau, saut: boolean): Evenement[] {
  const evenements: Evenement[] = [];
  if (partie.finie) return evenements;
  const p = partie;
  const regles = REGLES[niveau];
  const demi = TAILLE.largeur / 2;
  const avant = p.temps;
  p.temps += PAS;
  p.invincible = Math.max(0, p.invincible - PAS);
  p.lampe = Math.max(0, p.lampe - PAS);

  const surUnAppui = (largeur: number, x: number) => p.x + demi > x && p.x - demi < x + largeur;
  parcours.appuis.forEach((appui, i) => {
    if (appui.genre === "touffe") p.enfonces[i] = Math.min(70, Math.max(0, p.enfonces[i] + (p.appui === i ? regles.touffe : -40) * PAS));
  });

  // Secourable tend la main : rien d'autre ne bouge pour le pèlerin.
  if (p.secours > 0) {
    p.secours = Math.max(0, p.secours - PAS);
    p.sautAvant = saut;
    return evenements;
  }

  // Marche
  const appuie = saut && !p.sautAvant;
  if (appuie) p.attend = false;
  if (p.attend) p.invincible = INVINCIBLE;
  p.vx = approcher(p.vx, p.attend ? 0 : p.dansBoue ? VITESSE_BOUE : regles.vitesse, ACCELERATION * PAS);

  // Saut
  p.sursis = p.auSol || p.dansBoue ? SURSIS : Math.max(0, p.sursis - PAS);
  p.memoireSaut = appuie ? MEMOIRE_SAUT : Math.max(0, p.memoireSaut - PAS);
  if (p.memoireSaut > 0 && p.sursis > 0) {
    p.vy = -(p.dansBoue ? SAUT_BOUE : SAUT);
    p.memoireSaut = 0;
    p.sursis = 0;
    p.auSol = false;
    p.dansBoue = false;
    p.appui = -1;
    evenements.push({ genre: "saut" });
  }
  p.sautAvant = saut;

  // Le tronc emporte celui qu'il porte.
  if (p.appui >= 0) p.y = placeAppui(parcours.appuis[p.appui], p.enfonces[p.appui], p.temps, niveau).y;

  // Marche, arrêtée par les marches du sol jusqu'au prochain saut
  p.x += p.vx * PAS;
  for (const sol of parcours.sols) {
    if (p.y <= sol.y + 1 || !surUnAppui(sol.largeur, sol.x)) continue;
    p.x = sol.x - demi;
    p.vx = 0;
  }

  // Chute
  const piedsAvant = p.y;
  if (p.dansBoue) {
    p.vy = regles.boue;
  } else p.vy = Math.min(CHUTE_MAXIMUM, p.vy + GRAVITE * PAS);
  p.y += p.vy * PAS;
  const etaitDansBoue = p.dansBoue;
  p.auSol = false;
  p.dansBoue = false;
  const ancienAppui = p.appui;
  p.appui = -1;
  if (p.vy >= 0) {
    for (const sol of parcours.sols) {
      if (surUnAppui(sol.largeur, sol.x) && piedsAvant <= sol.y + 1 && p.y >= sol.y) {
        p.y = sol.y;
        p.vy = 0;
        p.auSol = true;
        p.abri = { x: Math.max(sol.x + demi, Math.min(sol.x + sol.largeur - demi, p.x)), y: sol.y };
      }
    }
    if (!p.auSol) {
      parcours.appuis.forEach((appui, i) => {
        const ici = placeAppui(appui, p.enfonces[i], p.temps, niveau);
        // Un appui qui monte vient à la rencontre des pieds : on compare à sa place d'avant.
        const plusBas = Math.max(ici.y, placeAppui(appui, p.enfonces[i], avant, niveau).y);
        if (p.auSol || ici.y > BOUE + 12 || !surUnAppui(appui.largeur, ici.x)) return;
        if (piedsAvant > plusBas + (i === ancienAppui ? 4 : 1) || p.y < ici.y) return;
        p.y = ici.y;
        p.vy = 0;
        p.auSol = true;
        p.appui = i;
        if (appui.genre === "pierre") p.abri = { x: ici.x + appui.largeur - demi, y: ici.y };
      });
    }
    if (!p.auSol && p.y >= BOUE) {
      p.dansBoue = true;
      if (!etaitDansBoue) {
        p.y = BOUE;
        evenements.push({ genre: "boue" });
      }
    }
  }

  const perdreCoeur = () => {
    p.coeurs--;
    p.invincible = INVINCIBLE;
    if (p.coeurs > 0) return;
    p.finie = "perdu";
    evenements.push({ genre: "perdu" });
  };

  if (p.dansBoue && p.y > BOUE + NOYADE) {
    Object.assign(p, { ...p.abri, vx: 0, vy: 0, dansBoue: false, auSol: true, appui: -1, secours: DUREE_SECOURS, attend: true });
    evenements.push({ genre: "secours" });
    perdreCoeur();
    return evenements;
  }

  // Rencontres et objets
  const milieu = p.y - TAILLE.hauteur / 2;
  const proche = (x: number, y: number, rayon: number) => Math.abs(p.x - x) < demi + rayon && Math.abs(milieu - y) < TAILLE.hauteur / 2 + rayon;
  parcours.lumieres.forEach(({ x, y }, i) => {
    if (p.lumieres[i] || !proche(x, y, 9)) return;
    p.lumieres[i] = true;
    evenements.push({ genre: "lumiere" });
  });
  parcours.rouleaux.forEach(({ id, x, y }, i) => {
    if (p.rouleaux[i] || !proche(x, y, 13)) return;
    p.rouleaux[i] = true;
    p.lampe = regles.lampe;
    evenements.push({ genre: "rouleau", id });
  });
  parcours.rencontres.forEach(({ id, x }, i) => {
    if (p.rencontres[i] || p.x < x - 50) return;
    p.rencontres[i] = true;
    evenements.push({ genre: "rencontre", id });
  });
  parcours.doutes.forEach((doute, i) => {
    if (p.dissipes[i] || !doutePresent(doute, niveau)) return;
    const { x } = placeDoute(doute, p.temps, niveau);
    if (p.lampe > 0 && proche(x, doute.y - 14, 34)) {
      p.dissipes[i] = true;
      evenements.push({ genre: "dissipe" });
    } else if (p.invincible === 0 && proche(x, doute.y - 13, 9)) {
      // Le choc l'arrête un instant, sans le jeter dans la boue.
      p.vx = 0;
      p.vy = -170;
      p.auSol = false;
      p.appui = -1;
      evenements.push({ genre: "touche" });
      perdreCoeur();
    }
  });
  if (!p.finie && p.auSol && p.x >= parcours.arrivee) {
    p.finie = "arrivee";
    evenements.push({ genre: "arrivee" });
  }
  return evenements;
}

const compter = (liste: readonly boolean[]) => liste.filter(Boolean).length;

/** Les cœurs ne comptent qu'une fois la porte franchie, et si le pèlerin ne s'est jamais relevé. */
export const calculerPoints = (partie: Partie) =>
  compter(partie.lumieres) * POINTS.lumiere + compter(partie.rouleaux) * POINTS.rouleau + (partie.finie === "arrivee" && partie.releves === 0 ? partie.coeurs * POINTS.coeur : 0);

export const scoreMaximum = (parcours: Parcours, niveau: Niveau) =>
  parcours.lumieres.length * POINTS.lumiere + parcours.rouleaux.length * POINTS.rouleau + REGLES[niveau].coeurs * POINTS.coeur;
