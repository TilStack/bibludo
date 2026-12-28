import type { Niveau } from "./quiz.ts";

/**
 * Les règles du « Voyage du pèlerin », sans écran ni horloge : `avancer` fait passer un court instant.
 * Chrétien avance toujours, à la même vitesse : le joueur ne fait que sauter.
 * Les distances sont en unités du monde. L'axe `y` descend, comme à l'écran, et une position donne les pieds du pèlerin.
 */

/** Les six étapes du livre. Une étape se joue quand elle a un parcours dans `PARCOURS`. */
export const ETAPES = ["bourbier", "croix", "colline", "vallee", "foire", "fleuve"] as const;
export type Etape = (typeof ETAPES)[number];
/** Les étapes déjà construites. */
export type EtapeJouable = "bourbier" | "croix" | "colline";
/** Celles que tout le monde peut jouer. Les autres étapes construites ne s'ouvrent qu'à l'essai, par exemple avec `/jeux/pelerin#colline`. */
const SORTIES: readonly Etape[] = ["bourbier", "croix"];

export const HAUTEUR_MONDE = 400;
/** Surface de la boue : dans le bourbier, elle remplit tout ce qui n'est pas du sol. */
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
const SAUT_LIBRE = 610;
/** Pour sortir de la boue, tant qu'on n'est pas trop enfoncé. */
const SAUT_BOUE = 350;
/** Tolérances : sauter juste après le bord, ou appuyer juste avant de toucher le sol. */
const SURSIS = 0.1;
const MEMOIRE_SAUT = 0.13;
/** Enfoncé jusque-là, il faut l'aide de Secourable. */
export const NOYADE = 38;
/** Tombé d'autant sous le dernier abri, l'agneau le remonte du ravin. */
const RAVIN = 230;
/** Au-dessus d'un ravin, une planche tombe quand elle a cédé d'autant. */
const PLANCHE = 40;
/** Hauteur des ronces : il faut sauter par-dessus. */
const RONCES = 15;
/** Ce qui blesse d'un rocher ou d'un lion : un peu moins que ce qu'on voit, pour pardonner un saut trop juste. */
const ROCHER = { demi: 9, haut: 20 };
const LION = { demi: 17, haut: 26 };
/** Distance entre deux rochers qui se suivent, et celle parcourue en tombant de la marche du dessus. */
const ECART_ROCHERS = 330;
const ELAN_ROCHER = 44;
/** Temps d'arrêt au pied de la Croix, pendant que le fardeau roule dans le tombeau. */
export const DELIVRANCE = 5;
/** Place des pieds dans l'image quand la vue monte avec le pèlerin. */
const PIEDS = 292;
const INVINCIBLE = 1.6;
const DUREE_SECOURS = 0.9;

export const POINTS = { lumiere: 5, rouleau: 25, coeur: 20 };

export interface Regles {
  coeurs: number;
  /** Vitesse de la marche. */
  vitesse: number;
  /** Vitesse à laquelle la boue avale le pèlerin, puis les touffes d'herbe et les planches qui le portent. */
  boue: number;
  touffe: number;
  doute: number;
  /** Rythme des troncs et des nuages, qui montent et descendent. */
  tronc: number;
  /** Vitesse des rochers, puis celle des lions. */
  rocher: number;
  lion: number;
  /** Sous la tonnelle : combien de fois toucher l'écran pour réveiller Chrétien, et en combien de secondes. */
  reveil: number;
  sommeil: number;
  /** Secondes de lumière données par un rouleau. */
  lampe: number;
  /** Peut-on repartir du dernier abri quand il n'y a plus de cœurs ? */
  relever: boolean;
  /** Force du brouillard, de 0 à 1. */
  brume: number;
}

export const REGLES: Record<Niveau, Regles> = {
  0: { coeurs: 5, vitesse: 130, boue: 26, touffe: 26, doute: 34, tronc: 1, rocher: 60, lion: 26, reveil: 4, sommeil: 6, lampe: 11, relever: true, brume: 0.35 },
  1: { coeurs: 4, vitesse: 150, boue: 34, touffe: 42, doute: 48, tronc: 1.15, rocher: 80, lion: 36, reveil: 6, sommeil: 5, lampe: 9, relever: true, brume: 0.65 },
  2: { coeurs: 3, vitesse: 170, boue: 44, touffe: 62, doute: 64, tronc: 1.3, rocher: 100, lion: 46, reveil: 8, sommeil: 4, lampe: 7, relever: false, brume: 0.85 },
};

export interface Sol { x: number; y: number; largeur: number }

/**
 * Un appui au-dessus du vide. On le traverse en sautant d'en bas.
 * Une pierre est un abri, une touffe d'herbe ou une planche s'enfonce, un tronc ou un nuage flotte.
 */
export interface Appui extends Sol {
  genre: "pierre" | "touffe" | "planche" | "tronc" | "nuage";
  /** Il monte et descend de cette hauteur, autour de sa place. Jamais de côté : le pèlerin ne peut pas l'attendre. */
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

/** Des rochers qui dévalent un palier, de droite à gauche, l'un derrière l'autre. Ils tombent d'une marche haute de `chute`. */
export interface Eboulis { de: number; a: number; y: number; chute: number }

/** Un lion va et vient au bout de sa chaîne, entre ces deux bornes. */
export interface Lion { de: number; a: number; y: number }

/** Des ronces en travers du chemin, présentes à partir de ce niveau. */
export interface Ronces extends Sol { niveau?: Niveau }

/** `y` : hauteur du sol à cet endroit, 300 par défaut. */
export interface Rencontre { id: string; x: number; y?: number; qui: "evangeliste" | "agneau" | "secourable" | "facile" | "interprete" | "formaliste" | "timide" | "vigilant" }

export interface Parcours {
  /** Le ciel et ce qu'on voit au bord du chemin. */
  decor: EtapeJouable;
  /** Ce qui attend le pèlerin entre les sols : la boue, dont on peut sortir en sautant, ou le ravin. */
  fond: "boue" | "ravin";
  depart: number;
  arrivee: number;
  fin: number;
  sols: Sol[];
  appuis: Appui[];
  lumieres: { x: number; y: number }[];
  /** Un verset du fichier `pelerin.json` par rouleau. */
  rouleaux: { id: string; x: number; y: number }[];
  doutes: Doute[];
  ronces: Ronces[];
  rencontres: Rencontre[];
  /** Où commence et finit le brouillard. */
  brume?: [number, number];
  /** Arrivé là, Chrétien perd son fardeau. */
  croix?: { x: number; y: number };
  /** Il est parti sans fardeau : il saute haut dès le départ. */
  libre?: boolean;
  /** Arrivé là, Chrétien s'endort. */
  tonnelle?: { x: number; y: number };
  eboulis?: Eboulis[];
  lions?: Lion[];
  /** Les versets reçus à chaque voyage, en plus de ceux des rouleaux. */
  versets: string[];
}

/** Des lumières en arc, au-dessus d'un saut. */
const arc = (x: number, y: number, nombre = 3, largeur = 60) =>
  Array.from({ length: nombre }, (_, i) => {
    const t = nombre === 1 ? 0 : (2 * i) / (nombre - 1) - 1;
    return { x: x + (t * largeur) / 2, y: y + 22 * t * t };
  });
const ligne = (x: number, y: number, nombre: number, ecart = 36) => Array.from({ length: nombre }, (_, i) => ({ x: x + i * ecart, y }));

export const PARCOURS: Record<EtapeJouable, Parcours> = {
  bourbier: {
    decor: "bourbier",
    fond: "boue",
    depart: 40,
    arrivee: 7550,
    fin: 7740,
    sols: [
      { x: -200, y: 300, largeur: 780 },
      { x: 580, y: 262, largeur: 90 },
      { x: 670, y: 300, largeur: 90 },
      { x: 825, y: 300, largeur: 480 },
      { x: 1370, y: 300, largeur: 230 },
      // L'îlot où Facile abandonne
      { x: 3030, y: 300, largeur: 200 },
      // L'île au milieu du bourbier
      { x: 4190, y: 300, largeur: 330 },
      { x: 5842, y: 300, largeur: 236 },
      { x: 7030, y: 300, largeur: 270 },
      { x: 7300, y: 262, largeur: 90 },
      { x: 7390, y: 224, largeur: 550 },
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
      { genre: "pierre", x: 3290, y: 296, largeur: 66 },
      { genre: "touffe", x: 3418, y: 298, largeur: 60 },
      { genre: "tronc", x: 3540, y: 294, largeur: 76, dy: 14, periode: 3.6 },
      { genre: "pierre", x: 3678, y: 284, largeur: 66 },
      { genre: "tronc", x: 3806, y: 292, largeur: 76, dy: 16, periode: 3.1 },
      { genre: "touffe", x: 3944, y: 298, largeur: 58 },
      { genre: "pierre", x: 4064, y: 292, largeur: 64 },
      { genre: "pierre", x: 4580, y: 296, largeur: 56 },
      { genre: "touffe", x: 4698, y: 298, largeur: 54 },
      { genre: "touffe", x: 4814, y: 292, largeur: 54 },
      { genre: "tronc", x: 4932, y: 272, largeur: 64, dy: 14, periode: 3.4 },
      { genre: "pierre", x: 5056, y: 238, largeur: 60 },
      { genre: "pierre", x: 5182, y: 262, largeur: 60 },
      { genre: "touffe", x: 5306, y: 296, largeur: 54 },
      { genre: "tronc", x: 5422, y: 294, largeur: 76, dy: 12, periode: 3.2 },
      { genre: "tronc", x: 5560, y: 292, largeur: 76, dy: 14, periode: 2.8 },
      { genre: "pierre", x: 5698, y: 294, largeur: 90 },
      { genre: "touffe", x: 6122, y: 298, largeur: 56 },
      { genre: "tronc", x: 6240, y: 290, largeur: 74, dy: 12, periode: 3 },
      { genre: "pierre", x: 6376, y: 262, largeur: 72 },
      { genre: "pierre", x: 6500, y: 226, largeur: 60 },
      { genre: "tronc", x: 6618, y: 262, largeur: 76, dy: 11, periode: 3.3 },
      { genre: "touffe", x: 6752, y: 296, largeur: 66 },
      { genre: "pierre", x: 6878, y: 294, largeur: 90 },
    ],
    lumieres: [
      ...ligne(250, 272, 4), ...arc(625, 220), ...arc(792, 236), ...ligne(1090, 272, 4), ...arc(1337, 236), ...ligne(1450, 272, 3),
      ...arc(1630, 236), ...arc(1757, 232), ...arc(1882, 226), ...arc(2010, 228), ...arc(2136, 232), ...arc(2260, 230), ...arc(2402, 232), ...arc(2540, 226), ...arc(2678, 226),
      ...arc(2854, 192, 1), ...ligne(3110, 272, 3), ...arc(3260, 236), ...arc(3387, 234),
      ...arc(3509, 232), ...arc(3647, 226), ...arc(3775, 224), ...arc(3913, 230), ...arc(4033, 232), ...arc(4159, 234), ...ligne(4280, 272, 4), ...arc(4550, 236), ...arc(4668, 232), ...arc(4783, 228), ...arc(4964, 196, 1), ...arc(5149, 184),
      ...arc(5275, 214), ...arc(5391, 230), ...arc(5529, 228), ...arc(5667, 228), ...arc(5815, 234), ...ligne(5880, 272, 3), ...arc(6100, 236),
      ...arc(6209, 232), ...arc(6345, 216), ...arc(6469, 180, 1), ...arc(6591, 172), ...arc(6729, 208), ...arc(6847, 232), ...arc(6998, 236), ...ligne(7080, 272, 4), ...arc(7345, 220), ...ligne(7420, 196, 3),
    ],
    rouleaux: [
      { id: "lampe", x: 993, y: 206 },
      { id: "boue", x: 2940, y: 156 },
      { id: "promesse", x: 5086, y: 178 },
      { id: "espoir", x: 6530, y: 166 },
    ],
    doutes: [
      { de: 1080, a: 1270, y: 300 },
      { de: 4350, a: 4490, y: 300 },
      { de: 5940, a: 6010, y: 300 },
      { de: 7080, a: 7270, y: 300 },
      { de: 7410, a: 7490, y: 224, niveau: 1 },
    ],
    ronces: [],
    rencontres: [
      { id: "depart", x: 80, qui: "agneau" },
      { id: "evangeliste", x: 490, qui: "evangeliste" },
      { id: "doutes", x: 870, qui: "agneau" },
      { id: "bourbier", x: 1420, qui: "agneau" },
      { id: "touffes", x: 1918, y: 284, qui: "agneau" },
      { id: "facile", x: 3165, qui: "facile" },
      { id: "secourable", x: 4235, qui: "secourable" },
      { id: "porte", x: 7060, qui: "agneau" },
    ],
    brume: [4540, 7020],
    versets: ["repos", "porte"],
  },
  croix: {
    decor: "croix",
    fond: "ravin",
    depart: 40,
    arrivee: 7400,
    fin: 7640,
    sols: [
      { x: -200, y: 300, largeur: 960 },
      { x: 760, y: 262, largeur: 240 },
      { x: 1000, y: 224, largeur: 180 },
      { x: 1240, y: 224, largeur: 320 },
      { x: 1866, y: 130, largeur: 294 },
      { x: 2596, y: 62, largeur: 304 },
      { x: 2900, y: 24, largeur: 180 },
      { x: 3080, y: -14, largeur: 160 },
      // Le tombeau, puis la Croix un peu plus haut
      { x: 3550, y: -72, largeur: 230 },
      { x: 3780, y: -110, largeur: 520 },
      // Sans le fardeau
      { x: 4390, y: -110, largeur: 188 },
      { x: 5300, y: -300, largeur: 400 },
      { x: 6400, y: -240, largeur: 400 },
      { x: 7040, y: -160, largeur: 700 },
    ],
    appuis: [
      { genre: "pierre", x: 1618, y: 200, largeur: 74 },
      { genre: "pierre", x: 1746, y: 164, largeur: 62 },
      { genre: "planche", x: 2222, y: 128, largeur: 60 },
      { genre: "planche", x: 2344, y: 122, largeur: 60 },
      { genre: "pierre", x: 2466, y: 98, largeur: 78 },
      { genre: "pierre", x: 3302, y: -40, largeur: 64 },
      { genre: "pierre", x: 3428, y: -70, largeur: 62 },
      { genre: "nuage", x: 4650, y: -176, largeur: 80, dy: 14, periode: 3.4 },
      { genre: "pierre", x: 4814, y: -246, largeur: 90 },
      { genre: "nuage", x: 4980, y: -300, largeur: 80, dy: 16, periode: 3.8 },
      { genre: "pierre", x: 5140, y: -380, largeur: 66 },
      { genre: "planche", x: 5790, y: -300, largeur: 64 },
      { genre: "planche", x: 5940, y: -280, largeur: 64 },
      { genre: "pierre", x: 6090, y: -340, largeur: 66 },
      { genre: "nuage", x: 6240, y: -300, largeur: 80, dy: 16, periode: 3 },
      { genre: "pierre", x: 6890, y: -200, largeur: 70 },
    ],
    lumieres: [
      ...ligne(170, 272, 3), ...arc(577, 232), ...arc(730, 234), ...ligne(850, 234, 3), ...arc(972, 196), ...arc(1210, 160), ...arc(1397, 156), ...ligne(1470, 196, 2),
      ...arc(1591, 150), ...arc(1717, 116, 1), ...arc(1839, 74), ...ligne(1900, 102, 3), ...arc(2191, 66), ...arc(2314, 62), ...arc(2436, 50), ...arc(2570, 26),
      ...ligne(2620, 34, 2), ...arc(2717, -6), ...arc(2872, -4), ...ligne(2950, -4, 2), ...arc(3052, -42), ...arc(3271, -88), ...arc(3397, -116), ...arc(3520, -142),
      ...ligne(3600, -100, 3), ...ligne(4150, -138, 3), ...arc(4345, -200, 3, 80), ...arc(4606, -240, 3, 80), ...arc(4776, -306, 3, 80), ...arc(4936, -364, 3, 80), ...arc(5096, -430, 1),
      ...arc(5256, -430, 1), ...ligne(5310, -328, 2), ...arc(5412, -400, 3, 80), ...arc(5746, -396, 3, 80), ...arc(5898, -388, 3, 80), ...arc(6048, -396, 1),
      ...arc(6202, -430, 1), ...arc(6362, -380, 1), ...ligne(6420, -268, 2), ...arc(6522, -336, 3, 80), ...arc(6846, -320, 3, 80), ...arc(7000, -290, 3, 80), ...ligne(7110, -188, 5),
    ],
    rouleaux: [
      { id: "fardeau", x: 1777, y: 98 },
      { id: "aigles", x: 5173, y: -496 },
      { id: "creature", x: 6123, y: -456 },
    ],
    doutes: [
      { de: 1960, a: 2130, y: 130 },
      { de: 5550, a: 5680, y: -300 },
      { de: 7160, a: 7300, y: -160, niveau: 1 },
    ],
    ronces: [
      { x: 560, y: 300, largeur: 34 },
      { x: 1380, y: 224, largeur: 34 },
      { x: 2700, y: 62, largeur: 34 },
      { x: 5390, y: -300, largeur: 44 },
      { x: 6500, y: -240, largeur: 44 },
      { x: 6680, y: -240, largeur: 34, niveau: 1 },
    ],
    rencontres: [
      { id: "interprete", x: 270, qui: "interprete" },
      { id: "ronces", x: 470, qui: "agneau" },
      { id: "ravin", x: 1090, y: 224, qui: "agneau" },
      { id: "planches", x: 2090, y: 130, qui: "agneau" },
      { id: "sommet", x: 2930, y: 24, qui: "agneau" },
      { id: "nuages", x: 4440, y: -110, qui: "agneau" },
      { id: "source", x: 7070, y: -160, qui: "agneau" },
    ],
    croix: { x: 3900, y: -110 },
    versets: ["libre", "source"],
  },
  colline: {
    decor: "colline",
    fond: "ravin",
    libre: true,
    depart: 40,
    arrivee: 7250,
    fin: 7560,
    sols: [
      { x: -200, y: 300, largeur: 1100 },
      { x: 900, y: 215, largeur: 660 },
      { x: 1560, y: 125, largeur: 200 },
      { x: 2110, y: -60, largeur: 590 },
      { x: 2700, y: -145, largeur: 170 },
      // Le palier de la tonnelle
      { x: 3225, y: -310, largeur: 485 },
      { x: 3710, y: -390, largeur: 440 },
      { x: 4660, y: -610, largeur: 640 },
      { x: 5300, y: -700, largeur: 190 },
      // Les lions, puis le palais
      { x: 6135, y: -870, largeur: 1500 },
    ],
    appuis: [
      { genre: "pierre", x: 1830, y: 55, largeur: 78 },
      { genre: "pierre", x: 1974, y: -15, largeur: 80 },
      { genre: "planche", x: 2944, y: -200, largeur: 66 },
      { genre: "pierre", x: 3080, y: -255, largeur: 78 },
      { genre: "pierre", x: 4222, y: -450, largeur: 78 },
      { genre: "planche", x: 4374, y: -505, largeur: 66 },
      { genre: "pierre", x: 4512, y: -570, largeur: 80 },
      { genre: "pierre", x: 5560, y: -760, largeur: 80 },
      { genre: "planche", x: 5716, y: -800, largeur: 66 },
      { genre: "planche", x: 5856, y: -815, largeur: 66 },
      { genre: "pierre", x: 5994, y: -860, largeur: 78 },
    ],
    lumieres: [
      ...ligne(330, 272, 4), ...arc(637, 200, 3, 80), ...arc(870, 150), ...ligne(980, 187, 3), ...ligne(1230, 187, 3), ...arc(1530, 60), ...ligne(1610, 97, 3),
      ...arc(1798, -20, 1), ...arc(1942, -90, 1), ...arc(2084, -130, 1), ...ligne(2200, -88, 3), ...ligne(2450, -88, 3), ...arc(2670, -200), ...ligne(2750, -173, 3),
      ...arc(2908, -272, 1), ...arc(3046, -325, 1), ...arc(3192, -375, 1), ...ligne(3290, -338, 3), ...ligne(3540, -338, 3), ...arc(3684, -450), ...ligne(3770, -418, 2), ...ligne(4040, -418, 2),
      ...arc(4186, -520, 1), ...arc(4338, -575, 1), ...arc(4478, -640, 1), ...ligne(4740, -638, 3), ...ligne(5000, -638, 3), ...arc(5270, -755), ...ligne(5350, -728, 3),
      ...arc(5526, -830, 1), ...arc(5680, -872, 1), ...arc(5820, -890, 1), ...arc(5958, -930, 1), ...arc(6104, -950, 1), ...ligne(6210, -898, 3), ...arc(6430, -985, 3, 80),
      ...ligne(6580, -898, 3), ...arc(6760, -985, 3, 80), ...ligne(6980, -898, 6),
    ],
    rouleaux: [
      { id: "montagnes", x: 2012, y: -130 },
      { id: "biches", x: 4576, y: -685 },
      { id: "lions", x: 6030, y: -975 },
    ],
    doutes: [
      { de: 3850, a: 4080, y: -390 },
    ],
    ronces: [
      { x: 615, y: 300, largeur: 44 },
    ],
    eboulis: [
      { de: 910, a: 1550, y: 215, chute: 90 },
      { de: 2200, a: 2690, y: -60, chute: 85 },
      { de: 4680, a: 5290, y: -610, chute: 90 },
    ],
    lions: [
      { de: 6370, a: 6490, y: -870 },
      { de: 6700, a: 6820, y: -870 },
    ],
    tonnelle: { x: 3440, y: -310 },
    rencontres: [
      { id: "formaliste", x: 300, qui: "formaliste" },
      { id: "eboulis", x: 780, qui: "agneau" },
      { id: "grimper", x: 1590, y: 125, qui: "agneau" },
      { id: "timide", x: 3650, y: -310, qui: "timide" },
      { id: "nuit", x: 5400, y: -700, qui: "agneau" },
      { id: "vigilant", x: 6250, y: -870, qui: "vigilant" },
      { id: "palais", x: 6960, y: -870, qui: "agneau" },
    ],
    brume: [5900, 6950],
    versets: ["reveil", "perseverer"],
  },
};

/** L'étape est-elle ouverte à ce joueur ? `finies` : celles qu'il a déjà terminées ; `essai` : celle demandée dans l'adresse. */
export function etapeOuverte(etape: Etape, finies: readonly string[], essai?: string): etape is EtapeJouable {
  if (!(etape in PARCOURS)) return false;
  const rang = ETAPES.indexOf(etape);
  return etape === essai || (SORTIES.includes(etape) && (rang === 0 || finies.includes(ETAPES[rang - 1])));
}

/** Construite et sortie, mais pas forcément encore ouverte à ce joueur. */
export const etapeSortie = (etape: Etape) => SORTIES.includes(etape);

export interface Partie {
  temps: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  auSol: boolean;
  dansBoue: boolean;
  /** Hauteur du bord haut de l'image : elle suit le pèlerin quand il grimpe. */
  vue: number;
  /** Le dernier endroit où il a posé les pieds. */
  pose: number;
  /** Rang de l'appui sous les pieds, ou -1. */
  appui: number;
  /** Enfoncement de chaque appui. Seules les touffes et les planches bougent. */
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
  /** A-t-il perdu son fardeau ? */
  libre: boolean;
  /** Secondes d'arrêt restantes au pied de la Croix. */
  delivrance: number;
  /** Secondes de sommeil restantes sous la tonnelle, et combien de fois toucher encore l'écran. */
  sommeil: number;
  reveil: number;
  /** Il s'est déjà arrêté sous la tonnelle. */
  dormi: boolean;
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
  | { genre: "saut" | "lumiere" | "boue" | "secours" | "touche" | "ronces" | "rocher" | "lion" | "dissipe" | "liberation" | "sommeil" | "reveil" | "retard" | "arrivee" | "perdu" }
  | { genre: "rouleau" | "rencontre"; id: string };

export function commencer(parcours: Parcours, niveau: Niveau): Partie {
  return {
    temps: 0, x: parcours.depart, y: 300, vx: 0, vy: 0, auSol: true, dansBoue: false, vue: 0, pose: 300, appui: -1,
    enfonces: parcours.appuis.map(() => 0), sursis: 0, memoireSaut: 0, sautAvant: false, invincible: 0, lampe: 0,
    abri: { x: parcours.depart, y: 300 }, secours: 0, attend: false, libre: parcours.libre ?? false, delivrance: 0, sommeil: 0, reveil: 0, dormi: false, coeurs: REGLES[niveau].coeurs, releves: 0,
    lumieres: parcours.lumieres.map(() => false), rouleaux: parcours.rouleaux.map(() => false),
    dissipes: parcours.doutes.map(() => false), rencontres: parcours.rencontres.map(() => false), finie: null,
  };
}

/** Repart du dernier abri, avec tous ses cœurs. */
export function relever(partie: Partie, niveau: Niveau) {
  Object.assign(partie, {
    ...partie.abri, pose: partie.abri.y, vx: 0, vy: 0, auSol: true, dansBoue: false, appui: -1, secours: 0, attend: true, invincible: INVINCIBLE,
    coeurs: REGLES[niveau].coeurs, releves: partie.releves + 1, finie: null,
  });
}

/** Place d'un appui à cet instant. */
export function placeAppui(appui: Appui, enfonce: number, temps: number, niveau: Niveau) {
  if (appui.genre !== "tronc" && appui.genre !== "nuage") return { x: appui.x, y: appui.y + enfonce };
  const phase = Math.sin((temps * REGLES[niveau].tronc * 2 * Math.PI) / (appui.periode ?? 5));
  return { x: appui.x, y: appui.y + (appui.dy ?? 0) * phase };
}

export const placeDoute = ({ de, a }: Doute, temps: number, niveau: Niveau) => vaEtVient(de, a, temps * REGLES[niveau].doute);

/** Les rochers d'un éboulis à cet instant, du plus avancé au dernier parti. `reste` : distance avant de se briser. */
export function placeRochers({ de, a, y, chute }: Eboulis, temps: number, niveau: Niveau) {
  const trajet = Math.ceil((a - de) / ECART_ROCHERS) * ECART_ROCHERS;
  return Array.from({ length: trajet / ECART_ROCHERS }, (_, i) => (temps * REGLES[niveau].rocher + i * ECART_ROCHERS) % trajet)
    .filter((parcouru) => parcouru < a - de)
    .map((parcouru) => ({ x: a - parcouru, y: y - chute * Math.max(0, 1 - (parcouru / ELAN_ROCHER) ** 2), reste: a - de - parcouru }));
}

/** Aller et retour entre deux bornes. */
function vaEtVient(de: number, a: number, distance: number) {
  const trajet = a - de;
  const parcouru = distance % (2 * trajet);
  return parcouru < trajet ? { x: de + parcouru, sens: 1 } : { x: a - (parcouru - trajet), sens: -1 };
}

export const placeLion = ({ de, a }: Lion, temps: number, niveau: Niveau) => vaEtVient(de, a, temps * REGLES[niveau].lion);

/** Ce doute ou ces ronces sont-ils là à ce niveau ? */
export const present = (obstacle: Doute | Ronces, niveau: Niveau) => niveau >= (obstacle.niveau ?? 0);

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
  if (parcours.fond === "ravin") p.vue += (Math.min(0, p.pose - PIEDS) - p.vue) * Math.min(1, 3.5 * PAS);
  parcours.appuis.forEach((appui, i) => {
    if (appui.genre === "touffe" || appui.genre === "planche") p.enfonces[i] = Math.min(70, Math.max(0, p.enfonces[i] + (p.appui === i ? regles.touffe : -40) * PAS));
  });

  // Secourable tend la main : rien d'autre ne bouge pour le pèlerin.
  if (p.secours > 0) {
    p.secours = Math.max(0, p.secours - PAS);
    p.sautAvant = saut;
    return evenements;
  }

  // Au pied de la Croix, le fardeau tombe : on regarde, puis on repart quand on veut.
  if (p.delivrance > 0) {
    p.delivrance = Math.max(0, p.delivrance - PAS);
    p.sautAvant = saut;
    return evenements;
  }

  const perdreCoeur = () => {
    p.coeurs--;
    p.invincible = INVINCIBLE;
    if (p.coeurs > 0) return;
    p.finie = "perdu";
    evenements.push({ genre: "perdu" });
  };

  const appuie = saut && !p.sautAvant;
  // Sous la tonnelle, toucher l'écran réveille Chrétien. S'il dort trop longtemps, il perd un cœur.
  if (p.sommeil > 0) {
    p.sautAvant = saut;
    p.sommeil = Math.max(0, p.sommeil - PAS);
    if (appuie) p.reveil--;
    if (p.reveil > 0 && p.sommeil > 0) return evenements;
    evenements.push({ genre: p.reveil > 0 ? "retard" : "reveil" });
    if (p.reveil > 0) perdreCoeur();
    p.sommeil = 0;
    return evenements;
  }

  // Marche
  if (appuie) p.attend = false;
  if (p.attend) p.invincible = INVINCIBLE;
  p.vx = approcher(p.vx, p.attend ? 0 : p.dansBoue ? VITESSE_BOUE : regles.vitesse, ACCELERATION * PAS);

  // Saut
  p.sursis = p.auSol || p.dansBoue ? SURSIS : Math.max(0, p.sursis - PAS);
  p.memoireSaut = appuie ? MEMOIRE_SAUT : Math.max(0, p.memoireSaut - PAS);
  if (p.memoireSaut > 0 && p.sursis > 0) {
    p.vy = -(p.dansBoue ? SAUT_BOUE : p.libre ? SAUT_LIBRE : SAUT);
    p.memoireSaut = 0;
    p.sursis = 0;
    p.auSol = false;
    p.dansBoue = false;
    p.appui = -1;
    evenements.push({ genre: "saut" });
  }
  p.sautAvant = saut;

  // Le tronc et le nuage emportent celui qu'ils portent.
  if (p.appui >= 0) p.y = placeAppui(parcours.appuis[p.appui], p.enfonces[p.appui], p.temps, niveau).y;

  // Marche, arrêtée par les marches du sol jusqu'au prochain saut
  p.x += p.vx * PAS;
  for (const sol of parcours.sols) {
    if (p.y <= sol.y + 1 || !surUnAppui(sol.largeur, sol.x)) continue;
    p.x = sol.x - demi;
    p.vx = 0;
  }

  // S'il arrive en sautant, il tombe tout droit sous la tonnelle.
  if (parcours.tonnelle && !p.dormi && p.x >= parcours.tonnelle.x) Object.assign(p, { x: parcours.tonnelle.x, vx: 0 });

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
        const perdu = parcours.fond === "boue" ? ici.y > BOUE + 12 : p.enfonces[i] > PLANCHE;
        if (p.auSol || perdu || !surUnAppui(appui.largeur, ici.x)) return;
        if (piedsAvant > plusBas + (i === ancienAppui ? 4 : 1) || p.y < ici.y) return;
        p.y = ici.y;
        p.vy = 0;
        p.auSol = true;
        p.appui = i;
        if (appui.genre === "pierre") p.abri = { x: ici.x + appui.largeur - demi, y: ici.y };
      });
    }
    if (p.auSol) p.pose = p.y;
    else if (parcours.fond === "boue" && p.y >= BOUE) {
      p.dansBoue = true;
      if (!etaitDansBoue) {
        p.y = BOUE;
        evenements.push({ genre: "boue" });
      }
    }
  }

  if (parcours.croix && !p.libre && p.auSol && p.x >= parcours.croix.x) {
    Object.assign(p, { libre: true, delivrance: DELIVRANCE, vx: 0, attend: true });
    evenements.push({ genre: "liberation" });
    return evenements;
  }

  if (parcours.tonnelle && !p.dormi && p.auSol && p.x >= parcours.tonnelle.x) {
    Object.assign(p, { dormi: true, sommeil: regles.sommeil, reveil: regles.reveil, vx: 0 });
    evenements.push({ genre: "sommeil" });
    return evenements;
  }

  if (parcours.fond === "boue" ? p.dansBoue && p.y > BOUE + NOYADE : p.y > p.abri.y + RAVIN) {
    Object.assign(p, { ...p.abri, pose: p.abri.y, vx: 0, vy: 0, dansBoue: false, auSol: true, appui: -1, secours: DUREE_SECOURS, attend: true });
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
  /** Le choc l'arrête un instant, sans le jeter dans le vide. */
  const heurter = (genre: "touche" | "ronces" | "rocher" | "lion") => {
    Object.assign(p, { vx: 0, vy: -170, auSol: false, appui: -1 });
    evenements.push({ genre });
    perdreCoeur();
  };
  for (const ronces of parcours.ronces) {
    if (p.invincible > 0 || !present(ronces, niveau) || !surUnAppui(ronces.largeur, ronces.x)) continue;
    if (p.y > ronces.y - RONCES && p.y < ronces.y + 1) heurter("ronces");
  }
  const contre = (x: number, y: number, { demi: large, haut }: typeof LION) => p.invincible === 0 && Math.abs(p.x - x) < demi + large && p.y > y - haut && p.y - TAILLE.hauteur < y;
  for (const eboulis of parcours.eboulis ?? []) {
    if (placeRochers(eboulis, p.temps, niveau).some(({ x, y }) => contre(x, y, ROCHER))) heurter("rocher");
  }
  for (const lion of parcours.lions ?? []) if (contre(placeLion(lion, p.temps, niveau).x, lion.y, LION)) heurter("lion");
  parcours.doutes.forEach((doute, i) => {
    if (p.dissipes[i] || !present(doute, niveau)) return;
    const { x } = placeDoute(doute, p.temps, niveau);
    if (p.lampe > 0 && proche(x, doute.y - 14, 34)) {
      p.dissipes[i] = true;
      evenements.push({ genre: "dissipe" });
    } else if (p.invincible === 0 && proche(x, doute.y - 13, 9)) {
      heurter("touche");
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
