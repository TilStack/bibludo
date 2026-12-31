import type { Niveau } from "./quiz.ts";

/**
 * « La harpe de David » (1 Samuel 16.14-23) : douze soirs au palais, une corde à gagner par soir.
 * Un soir, une épreuve. Les quatre épreuves se suivent, puis reviennent sous une autre forme. Tout ce qui se règle est dans `regles`.
 */

export const SOIRS = 12;
export const EPREUVES = ["accord", "melodie", "lumieres", "souffle"] as const;
export type NomEpreuve = (typeof EPREUVES)[number];
export const epreuveDuSoir = (soir: number) => EPREUVES[soir % EPREUVES.length];
/** 0 la première fois, puis 1 et 2 : à chaque retour, l'épreuve se joue autrement. */
export const formeDuSoir = (soir: number) => Math.floor(soir / EPREUVES.length);

/** Paix qu'il faut atteindre, sur 100, pour une, deux et trois étoiles. La première ouvre le soir suivant. */
export const SEUILS = [50, 75, 92] as const;
export const etoilesDe = (paix: number) => SEUILS.filter((seuil) => paix >= seuil).length;

const frequence = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Ré, mi, sol, la, si, ré, mi : avec ces cinq notes, toute mélodie sonne doux. */
export const GAMME = [62, 64, 67, 69, 71, 74, 76].map(frequence);
/** Les accords graves que joue David, un par mesure de quatre temps. */
export const ACCORDS = { mi: [40, 47, 52], do: [48, 52, 55], sol: [43, 50, 55], re: [50, 54, 57] };
export type NomAccord = keyof typeof ACCORDS;
export const accordDe = (nom: NomAccord) => ACCORDS[nom].map(frequence);
export const ACCORD_FINAL = [43, 50, 55, 59, 62, 67].map(frequence);

type Hasard = () => number;
/** Un hasard qui se répète : chaque soir garde sa mélodie. */
export function hasardFixe(graine: number): Hasard {
  let n = graine;
  return () => {
    n = (n * 16807 + 11) % 2147483647;
    return n / 2147483647;
  };
}

export interface Regles {
  /** Cordes de la harpe. */
  cordes: number;
  /** Cordes à accorder, justesse demandée en centièmes de demi-ton, flèche d'aide. */
  accorder: number; tolerance: number; fleche: boolean;
  /** Accord, autres formes : centièmes par seconde. La corde se relâche, ou la bonne note se promène. */
  relache: number; promenade: number;
  /** Mélodie : notes au premier tour, notes de plus par tour, secondes par note. */
  debut: number; ajout: number; tempo: number; tours: number;
  /** Mélodie, autres formes : à rejouer de la fin au début, ou à retenir en n'entendant que la note ajoutée. */
  envers: boolean; nouvelle: boolean;
  /** Lumières : phrases de seize temps, secondes par temps, secondes de chute, écart permis, deux notes à la fois. */
  phrases: number; temps: number; chute: number; fenetre: number; ensemble: boolean;
  /** Les lumières s'éteignent avant d'arriver. */
  eteintes: boolean;
  /** Lances jetées dans le soir, et secondes pour sauter. */
  lances: number; reflexe: number;
  /** Souffle : largeur permise autour de la lumière, secondes par demi-souffle au départ, souffle qui change de vitesse. */
  bande: number; demi: number; irregulier: boolean;
  /** La lumière du souffle se cache par moments. */
  cachee: boolean;
}

type Base = Pick<Regles, "cordes" | "accorder" | "tolerance" | "fleche" | "debut" | "tempo" | "phrases" | "temps" | "chute" | "fenetre" | "lances" | "reflexe" | "bande" | "demi">;
const BASES: Record<Niveau, Base> = {
  0: { cordes: 4, accorder: 3, tolerance: 20, fleche: true, debut: 2, tempo: 0.64, phrases: 2, temps: 0.82, chute: 2.9, fenetre: 0.32, lances: 1, reflexe: 3.4, bande: 0.18, demi: 2.4 },
  1: { cordes: 5, accorder: 4, tolerance: 13, fleche: false, debut: 3, tempo: 0.54, phrases: 3, temps: 0.72, chute: 2.4, fenetre: 0.25, lances: 2, reflexe: 2.4, bande: 0.14, demi: 2.1 },
  2: { cordes: 6, accorder: 5, tolerance: 8, fleche: false, debut: 4, tempo: 0.44, phrases: 3, temps: 0.64, chute: 1.95, fenetre: 0.19, lances: 2, reflexe: 1.7, bande: 0.11, demi: 1.8 },
};

/** Les règles d'un soir, à partir de 0 : le jeu se corse un peu chaque soir, et change de forme tous les quatre soirs. */
export function regles(soir: number, niveau: Niveau): Regles {
  const b = BASES[niveau];
  const part = soir / (SOIRS - 1);
  const forme = formeDuSoir(soir);
  const tolerance = b.tolerance * (1 - 0.2 * part);
  return {
    ...b,
    cordes: b.cordes + (forme > 0 ? 1 : 0),
    tolerance,
    relache: forme === 1 ? tolerance * 1.5 : 0,
    promenade: forme === 2 ? tolerance * 1.8 : 0,
    ajout: 1,
    // À l'envers, c'est bien plus dur : un tour de moins.
    tours: forme === 1 ? 4 : 5,
    tempo: b.tempo * (1 - 0.2 * part),
    envers: forme === 1,
    nouvelle: forme === 2,
    temps: b.temps * (1 - 0.15 * part),
    chute: b.chute * (1 - 0.2 * part),
    fenetre: b.fenetre * (1 - 0.12 * part),
    ensemble: forme === 1,
    eteintes: forme === 2,
    // Saül lève sa lance deux fois au plus (1 Samuel 18.11).
    lances: forme > 0 ? 2 : b.lances,
    reflexe: b.reflexe * (1 - 0.15 * part),
    bande: b.bande * (1 - 0.15 * part),
    demi: b.demi * (1 - 0.12 * part),
    irregulier: forme === 1,
    cachee: forme === 2,
  };
}

/* --- La mélodie du soir --- */

export interface Note { corde: number; duree: number }
const RYTHMES = [[1, 1, 2, 1, 1, 2], [1, 1, 1, 1, 2, 2], [1.5, 0.5, 2, 1, 1, 2], [2, 1, 1, 2, 2], [1, 1, 2, 2, 2]];

/** Une promenade sur les cordes : le plus souvent une corde voisine, parfois un petit saut. */
function pas(corde: number, cordes: number, hasard: Hasard) {
  const saut = (hasard() < 0.75 ? 1 : 2) * (hasard() < 0.5 ? -1 : 1);
  const suite = corde + saut;
  return suite < 0 || suite >= cordes ? corde - saut : suite;
}

/** Quatre phrases de huit temps, A A B A, pour qu'on retienne l'air. Il finit sur le sol. */
export function composer(cordes: number, phrases: number, hasard: Hasard): Note[] {
  const rythme = () => RYTHMES[Math.floor(hasard() * RYTHMES.length)];
  const phrase = () => {
    let corde = 1 + Math.floor(hasard() * (cordes - 2));
    return rythme().map((duree) => {
      const note = { corde, duree };
      corde = pas(corde, cordes, hasard);
      return note;
    });
  };
  const [a, b] = [phrase(), phrase()];
  const air = Array.from({ length: phrases * 2 }, (_, i) => (i % 4 === 2 ? b : a)).flat();
  return air.map((note, i) => (i === air.length - 1 ? { ...note, corde: 2 } : { ...note }));
}

export const airDuSoir = (soir: number, niveau: Niveau) => {
  const { cordes, phrases } = regles(soir, niveau);
  return composer(cordes, phrases, hasardFixe(1234 + soir * 977 + niveau * 7919));
};

/* --- 1. Accorder la harpe --- */

export type EvenementHarpe =
  /** Une corde sonne, avec son écart de justesse. `guide` : c'est la note à retrouver, ou l'air à écouter. */
  | { genre: "corde"; corde: number; ecart?: number; guide?: boolean; retard?: number }
  | { genre: "accordee"; corde: number }
  | { genre: "touchee"; corde: number; parfaite: boolean }
  | { genre: "ratee" }
  | { genre: "tour" }
  | { genre: "accord"; nom: NomAccord }
  | { genre: "lance"; cote: number }
  | { genre: "saut"; cote: number; juste: boolean }
  | { genre: "calme" }
  | { genre: "souffle"; corde: number; tenu: boolean; demi: number };

export interface Accord {
  genre: "accord"; r: Regles;
  /** Les cordes à accorder, dans l'ordre, et l'écart de chacune. */
  aFaire: number[]; ecarts: number[];
  rang: number; juste: number; temps: number; rappel: number; sonne: number;
  /** Secondes depuis le début, pour la note qui se promène. */
  horloge: number;
  qualites: number[]; fini: boolean;
}
export const ECART_MAXIMUM = 260;
/** Secondes de justesse avant que la corde soit gardée. */
const TENIR = 0.4;
/** La même durée quand la corde ou la note bouge : il faut l'accompagner. */
const TENIR_MOUVANTE = 1.6;
export const aTenir = ({ r }: Accord) => (r.relache || r.promenade ? TENIR_MOUVANTE : TENIR);
/** Secondes par corde sans perdre de paix. */
const TRANQUILLE = 9;

export function commencerAccord(r: Regles, hasard: Hasard = Math.random): Accord {
  const libres = Array.from({ length: r.cordes }, (_, i) => i);
  const aFaire = Array.from({ length: Math.min(r.accorder, r.cordes) }, () => libres.splice(Math.floor(hasard() * libres.length), 1)[0]).sort((a, b) => a - b);
  return { genre: "accord", r, aFaire, ecarts: aFaire.map(() => (80 + hasard() * 150) * (hasard() < 0.5 ? -1 : 1)), rang: 0, juste: 0, temps: 0, rappel: 0.5, sonne: 0, horloge: 0, qualites: [], fini: false };
}

/** Tend (plus) ou détend (moins) la corde. */
export function tendre(p: Accord, centiemes: number): EvenementHarpe[] {
  if (p.fini) return [];
  p.ecarts[p.rang] = Math.max(-ECART_MAXIMUM, Math.min(ECART_MAXIMUM, p.ecarts[p.rang] + centiemes));
  p.rappel = Math.max(p.rappel, 1.4);
  if (p.sonne > 0) return [];
  p.sonne = 0.24;
  return [{ genre: "corde", corde: p.aFaire[p.rang], ecart: p.ecarts[p.rang] }];
}

function avancerAccord(p: Accord, dt: number): EvenementHarpe[] {
  const sorties: EvenementHarpe[] = [];
  const corde = p.aFaire[p.rang];
  p.temps += dt;
  p.sonne -= dt;
  p.rappel -= dt;
  if (p.rappel <= 0) {
    p.rappel = 2.8;
    sorties.push({ genre: "corde", corde, guide: true }, { genre: "corde", corde, ecart: p.ecarts[p.rang], retard: 0.8 });
  }
  p.horloge += dt;
  p.ecarts[p.rang] = Math.max(-ECART_MAXIMUM, Math.min(ECART_MAXIMUM, p.ecarts[p.rang] - (p.r.relache + p.r.promenade * Math.cos(p.horloge * 1.6)) * dt));
  const mouvante = aTenir(p) === TENIR_MOUVANTE;
  // Une corde qui bouge ne fait pas tout perdre quand elle s'échappe un instant.
  p.juste = Math.abs(p.ecarts[p.rang]) <= p.r.tolerance ? p.juste + dt : mouvante ? Math.max(0, p.juste - dt) : 0;
  if (p.juste < aTenir(p)) return sorties;
  p.ecarts[p.rang] = 0;
  p.qualites.push(Math.max(0.4, Math.min(1, 1 - (p.temps - TRANQUILLE - (mouvante ? 4 : 0)) / 25)));
  p.rang++;
  p.juste = p.temps = 0;
  p.rappel = 1.1;
  p.fini = p.rang === p.aFaire.length;
  return [{ genre: "accordee", corde }];
}

/* --- 2. Rejouer la mélodie, de plus en plus longue --- */

export interface Melodie {
  genre: "melodie";
  cordes: number; debut: number; ajout: number; tempo: number;
  /** Nombre de tours. `Infinity` : le chant sans fin. */
  tours: number;
  envers: boolean; nouvelle: boolean;
  /** Après une erreur, ou quand le joueur le demande, on réentend tout. */
  tout: boolean;
  /** À l'envers : la corde attendue s'allume, le temps de comprendre. */
  aide: boolean;
  notes: number[];
  tour: number; vies: number; erreurs: number; reecoutes: number;
  phase: "ecoute" | "joue";
  /** Notes entendues ou rejouées dans ce tour. */
  rang: number;
  attente: number;
  fini: boolean;
  hasard: Hasard;
}
export const VIES = 3;

export function commencerMelodie(r: Regles, air: readonly Note[]): Melodie {
  return { genre: "melodie", cordes: r.cordes, debut: r.debut, ajout: r.ajout, tempo: r.tempo, tours: r.tours, envers: r.envers, nouvelle: r.nouvelle, tout: true, aide: r.envers, notes: air.map(({ corde }) => corde), tour: 0, vies: VIES, erreurs: 0, reecoutes: 0, phase: "ecoute", rang: 0, attente: 0.8, fini: false, hasard: Math.random };
}

/** Le chant sans fin : une note de plus à chaque tour. Une seule erreur l'arrête, deux au niveau facile. */
export function commencerChant(niveau: Niveau, hasard: Hasard = Math.random): Melodie {
  const r = regles(niveau === 0 ? 0 : 4, niveau);
  return { genre: "melodie", cordes: r.cordes, debut: 2, ajout: 1, tempo: r.tempo, tours: Infinity, envers: false, nouvelle: false, tout: true, aide: false, notes: [2], tour: 0, vies: niveau === 0 ? 2 : 1, erreurs: 0, reecoutes: 0, phase: "ecoute", rang: 0, attente: 0.8, fini: false, hasard };
}

export function longueur(p: Melodie, tour = p.tour) {
  const n = p.debut + tour * p.ajout;
  while (p.notes.length < n) p.notes.push(pas(p.notes.at(-1)!, p.cordes, p.hasard));
  return n;
}
/** La plus longue mélodie rejouée en entier. */
export const plusLongue = (p: Melodie) => (p.tour === 0 ? 0 : p.debut + (p.tour - 1) * p.ajout);

/** La corde à toucher maintenant. */
export const attendue = (p: Melodie) => p.notes[p.envers ? longueur(p) - 1 - p.rang : p.rang];

/** Reprend l'écoute, depuis le début ou à la note ajoutée. */
function ecouter(p: Melodie, attente: number, tout: boolean) {
  p.phase = "ecoute";
  p.tout = tout;
  p.rang = p.nouvelle && !tout && p.tour > 0 ? longueur(p, p.tour - 1) : 0;
  p.attente = attente;
}

export function rejouer(p: Melodie, corde: number): EvenementHarpe[] {
  if (p.fini || p.phase !== "joue") return [];
  if (corde !== attendue(p)) {
    p.erreurs++;
    p.vies--;
    p.fini = p.vies === 0;
    p.aide = p.envers;
    ecouter(p, 1.3, true);
    return [{ genre: "ratee" }];
  }
  const sorties: EvenementHarpe[] = [{ genre: "touchee", corde, parfaite: true }];
  if (++p.rang < longueur(p)) return sorties;
  p.tour++;
  p.aide = false;
  ecouter(p, 1.3, false);
  p.fini = p.tour >= p.tours;
  return [...sorties, { genre: "tour" }];
}

export function reecouter(p: Melodie) {
  if (p.fini || p.phase !== "joue") return;
  p.reecoutes++;
  ecouter(p, 0.4, true);
}

function avancerMelodie(p: Melodie, dt: number): EvenementHarpe[] {
  if (p.phase === "joue") return [];
  p.attente -= dt;
  if (p.attente > 0) return [];
  if (p.rang === longueur(p)) {
    p.phase = "joue";
    p.rang = 0;
    return [];
  }
  p.attente = p.tempo;
  return [{ genre: "corde", corde: p.notes[p.rang++], guide: true }];
}

/* --- 3. Les lumières et la lance --- */

export interface Lumiere { temps: number; corde: number; etat: "vient" | "touchee" | "ratee" }
export interface Lance { cote: number; age: number; juste: boolean | null }
export interface Lumieres {
  genre: "lumieres"; r: Regles;
  notes: Lumiere[];
  accords: { temps: number; nom: NomAccord }[];
  lances: number[];
  /** Où en est la musique, en secondes. Elle attend pendant que la lance vole. */
  horloge: number; accord: number; prochaine: number;
  lance: Lance | null; touchees: number; vides: number; serie: number; esquives: number; valeur: number;
  fini: boolean; hasard: Hasard;
}
/** Un toucher à moins de cette part de l'écart permis est parfait. */
const PARFAIT = 0.45;
/** Secondes avant que la musique reprenne, après un saut. */
const REPRISE = 1.5;
const COUT_LANCE = 0.12;
/** Un toucher dans le vide coûte un peu : frapper partout ne sert à rien. */
const COUT_VIDE = 0.012;
const SUITES: NomAccord[] = ["sol", "do", "mi", "re"];

export function commencerLumieres(r: Regles, air: readonly Note[], hasard: Hasard = Math.random): Lumieres {
  const notes: Lumiere[] = [];
  let temps = Math.ceil(r.chute / r.temps) + 1;
  const debut = temps;
  air.forEach(({ corde, duree }, i) => {
    notes.push({ temps: temps * r.temps, corde, etat: "vient" });
    // Deux cordes à la fois, à la fin de certaines phrases.
    if (r.ensemble && duree === 2 && i % 3 === 2) notes.push({ temps: temps * r.temps, corde: corde >= 2 ? corde - 2 : corde + 2, etat: "vient" });
    temps += duree;
  });
  const fin = temps * r.temps;
  return {
    genre: "lumieres", r, notes,
    accords: Array.from({ length: Math.ceil((temps - debut) / 4) }, (_, i) => ({ temps: (debut + i * 4) * r.temps, nom: SUITES[i % 4] })),
    lances: Array.from({ length: r.lances }, (_, i) => {
      const vise = debut * r.temps + ((i + 1) / (r.lances + 1)) * (fin - debut * r.temps);
      // Juste après une note, jamais au moment d'en jouer une.
      return notes.filter((n) => n.temps <= vise).at(-1)!.temps + r.fenetre + 0.02;
    }),
    horloge: 0, accord: 0, prochaine: 0, lance: null, touchees: 0, vides: 0, serie: 0, esquives: 0, valeur: 0, fini: false, hasard,
  };
}

export function toucher(p: Lumieres, corde: number): EvenementHarpe[] {
  if (p.fini || p.lance) return [];
  const ecart = (n: Lumiere) => Math.abs(n.temps - p.horloge);
  const note = p.notes.filter((n) => n.corde === corde && n.etat === "vient" && ecart(n) <= p.r.fenetre).sort((a, b) => ecart(a) - ecart(b))[0];
  if (!note) {
    p.serie = 0;
    p.vides++;
    return [{ genre: "corde", corde }];
  }
  const parfaite = ecart(note) <= p.r.fenetre * PARFAIT;
  note.etat = "touchee";
  p.touchees++;
  p.serie++;
  p.valeur += parfaite ? 1 : 0.88;
  return [{ genre: "touchee", corde, parfaite }];
}

/** `cote` : -1 à gauche, 1 à droite. David n'est jamais touché : sans saut, la lance passe tout près. */
export function sauter(p: Lumieres, cote: number): EvenementHarpe[] {
  const { lance } = p;
  if (!lance || lance.juste !== null) return [];
  lance.juste = cote === lance.cote;
  lance.age = 0;
  if (lance.juste) p.esquives++;
  return [{ genre: "saut", cote: lance.cote, juste: lance.juste }];
}

function avancerLumieres(p: Lumieres, dt: number): EvenementHarpe[] {
  if (p.lance) {
    p.lance.age += dt;
    if (p.lance.juste === null) return p.lance.age > p.r.reflexe ? sauter(p, -p.lance.cote) : [];
    if (p.lance.age < REPRISE) return [];
    p.lance = null;
    return [{ genre: "calme" }];
  }
  const sorties: EvenementHarpe[] = [];
  p.horloge += dt;
  for (; p.accord < p.accords.length && p.accords[p.accord].temps <= p.horloge; p.accord++) sorties.push({ genre: "accord", nom: p.accords[p.accord].nom });
  for (const note of p.notes) {
    if (note.etat !== "vient" || p.horloge - note.temps <= p.r.fenetre) continue;
    note.etat = "ratee";
    p.serie = 0;
  }
  if (p.prochaine < p.lances.length && p.lances[p.prochaine] <= p.horloge) {
    p.prochaine++;
    p.lance = { cote: p.hasard() < 0.5 ? -1 : 1, age: 0, juste: null };
    sorties.push({ genre: "lance", cote: p.lance.cote });
  }
  p.fini = p.horloge > p.notes.at(-1)!.temps + 1.6;
  return sorties;
}

/* --- 4. Le souffle du roi --- */

export interface Souffle {
  genre: "souffle"; r: Regles;
  /** Demi-souffles passés : la partie entière compte, la partie décimale avance. */
  phase: number;
  /** Où est le doigt, de 0 à 1. */
  main: number | null;
  tenu: boolean; tenues: number; duree: number; fini: boolean;
}
export const CORDES_SOUFFLE = 9;
export const DEMI_SOUFFLES = 12;
/** Suivre la lumière neuf dixièmes du temps suffit pour toute la paix. */
const PRESQUE = 0.9;

export const commencerSouffle = (r: Regles): Souffle => ({ genre: "souffle", r, phase: 0, main: null, tenu: false, tenues: 0, duree: 0, fini: false });
/** Où est la lumière, de 0 à 1 : à droite quand le roi a inspiré. */
export const lueur = (p: Souffle) => (1 - Math.cos(p.phase * Math.PI)) / 2;
/** La lumière se cache un demi-souffle sur trois : une fois à l'aller, une fois au retour. */
export const cachee = (p: Souffle) => p.r.cachee && Math.floor(p.phase) % 3 === 2;
export const inspire = (p: Souffle) => Math.floor(p.phase) % 2 === 0;
/** Le souffle ralentit à mesure que le roi s'apaise. */
const dureeDemi = (p: Souffle) => p.r.demi * (1 + (0.6 * p.phase) / DEMI_SOUFFLES) * (p.r.irregulier ? [1, 0.75, 1.25, 0.85][Math.floor(p.phase) % 4] : 1);

export function glisser(p: Souffle, main: number | null): EvenementHarpe[] {
  const avant = p.main;
  p.main = main === null ? null : Math.max(0, Math.min(1, main));
  if (avant === null || p.main === null || p.fini) return [];
  const [de, a] = [Math.min(avant, p.main), Math.max(avant, p.main)];
  const demi = Math.floor(p.phase);
  return Array.from({ length: CORDES_SOUFFLE }, (_, i) => i).filter((i) => i / (CORDES_SOUFFLE - 1) > de && i / (CORDES_SOUFFLE - 1) <= a)
    .map((corde) => ({ genre: "souffle" as const, corde, tenu: p.tenu, demi }));
}

function avancerSouffle(p: Souffle, dt: number): EvenementHarpe[] {
  // La lumière attend le doigt du joueur.
  if (p.main === null && p.duree === 0) return [];
  p.phase += dt / dureeDemi(p);
  p.duree += dt;
  p.tenu = p.main !== null && Math.abs(p.main - lueur(p)) <= p.r.bande;
  if (p.tenu) p.tenues += dt;
  p.fini = p.phase >= DEMI_SOUFFLES;
  return [];
}
/** Les accords de la harpe pendant le souffle : un par demi-souffle. */
const SOUFFLES = [[52, 55, 59, 62, 64, 67, 71, 74, 76], [48, 55, 60, 62, 64, 67, 72, 74, 76], [50, 55, 59, 62, 67, 69, 71, 74, 79], [50, 54, 57, 62, 64, 66, 69, 74, 78]].map((notes) => notes.map(frequence));
export const noteDuSouffle = (corde: number, demi: number) => SOUFFLES[demi % 4][corde];

/* --- La soirée --- */

export type Epreuve = Accord | Melodie | Lumieres | Souffle;

export function commencer(soir: number, niveau: Niveau, hasard: Hasard = Math.random): Epreuve {
  const r = regles(soir, niveau);
  switch (epreuveDuSoir(soir)) {
    case "accord": return commencerAccord(r, hasard);
    case "melodie": return commencerMelodie(r, airDuSoir(soir, niveau));
    case "lumieres": return commencerLumieres(r, airDuSoir(soir, niveau), hasard);
    case "souffle": return commencerSouffle(r);
  }
}

export function avancer(p: Epreuve, dt: number): EvenementHarpe[] {
  if (p.fini) return [];
  switch (p.genre) {
    case "accord": return avancerAccord(p, dt);
    case "melodie": return avancerMelodie(p, dt);
    case "lumieres": return avancerLumieres(p, dt);
    case "souffle": return avancerSouffle(p, dt);
  }
}

/** Part de la paix gagnée, de 0 à 1. */
export function reussite(p: Epreuve): number {
  const borner = (part: number) => Math.max(0, Math.min(1, part));
  switch (p.genre) {
    case "accord": return p.qualites.reduce((somme, q) => somme + q, 0) / p.aFaire.length;
    case "melodie": {
      if (p.tours === Infinity) return borner(plusLongue(p) / 12);
      const total = Array.from({ length: p.tours }, (_, i) => longueur(p, i)).reduce((a, b) => a + b, 0);
      const faites = Array.from({ length: p.tour }, (_, i) => longueur(p, i)).reduce((a, b) => a + b, 0) + (p.phase === "joue" ? p.rang : 0);
      return borner(faites / total - p.erreurs * 0.08 - p.reecoutes * 0.04);
    }
    case "lumieres": return borner(p.valeur / p.notes.length - (p.prochaine - (p.lance?.juste === null ? 1 : 0) - p.esquives) * COUT_LANCE - p.vides * COUT_VIDE);
    case "souffle": {
      // Pendant l'épreuve, la barre monte avec le souffle ; à la fin, c'est la part du temps bien suivie.
      const faite = Math.min(1, p.phase / DEMI_SOUFFLES);
      return p.duree === 0 ? 0 : borner(p.tenues / p.duree / PRESQUE) * faite;
    }
  }
}

/** La paix du roi, de 0 à 100. */
export const paixDe = (p: Epreuve) => Math.round(reussite(p) * 100);

/* --- Ce qu'on garde --- */

/** Meilleure paix de chaque soir. Rangé comme des records, pour que `fusionner` garde le meilleur. */
export type Soirees = Partial<Record<number, number>>;
export const cleSoirees = (niveau: Niveau) => `bibludo.harpe.${niveau}.records`;

export const estOuvert = (soirees: Soirees, soir: number) => soir === 0 || (soirees[soir - 1] ?? 0) >= SEUILS[0];
/** Le premier soir ouvert qu'on n'a pas encore réussi, ou le dernier. */
export const soirSuivant = (soirees: Soirees) => {
  const premier = Array.from({ length: SOIRS }, (_, i) => i).find((soir) => (soirees[soir] ?? 0) < SEUILS[0]);
  return premier ?? SOIRS - 1;
};
export const cordesGagnees = (soirees: Soirees) => Array.from({ length: SOIRS }, (_, i) => soirees[i] ?? 0).filter((paix) => paix >= SEUILS[0]).length;
export const totalEtoiles = (soirees: Soirees) => Array.from({ length: SOIRS }, (_, i) => etoilesDe(soirees[i] ?? 0)).reduce((a, b) => a + b, 0);
export const pointsDe = (soirees: Soirees) => Array.from({ length: SOIRS }, (_, i) => soirees[i] ?? 0).reduce((a, b) => a + b, 0);
