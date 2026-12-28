import { melanger, type Niveau } from "./quiz.ts";

/** Un objet se pose sur une surface, ou s'accroche à un mur. */
export type Support = "pose" | "mur";

/** Ce qu'il faut retirer de la maison (`garder: false`) et ce qui doit y rester. Les dessins sont dans `maison-objets.ts`. */
export const OBJETS = [
  { id: "idole", support: "pose", garder: false },
  { id: "ivresse", support: "pose", garder: false },
  { id: "orgueil", support: "pose", garder: false },
  { id: "avarice", support: "pose", garder: false },
  { id: "colere", support: "pose", garder: false },
  { id: "mensonge", support: "mur", garder: false },
  { id: "divination", support: "pose", garder: false },
  { id: "regard", support: "pose", garder: false },
  { id: "vol", support: "pose", garder: false },
  { id: "paresse", support: "mur", garder: false },
  { id: "rancune", support: "pose", garder: false },
  { id: "tentation", support: "pose", garder: false },
  { id: "bible", support: "pose", garder: true },
  { id: "lampe", support: "pose", garder: true },
  { id: "pain", support: "pose", garder: true },
  { id: "croix", support: "mur", garder: true },
  { id: "colombe", support: "pose", garder: true },
  { id: "harpe", support: "pose", garder: true },
  { id: "cruche", support: "pose", garder: true },
  { id: "amour", support: "mur", garder: true },
] as const satisfies readonly { id: string; support: Support; garder: boolean }[];

export type IdObjet = (typeof OBJETS)[number]["id"];

/** Ce que dit `content/<langue>/maison.json` : `objet` est ce qu'on voit, `nom` ce qu'il représente. */
export interface FicheObjet {
  id: IdObjet;
  nom: string;
  objet: string;
  reference: string;
  verset: string;
}

type Point = readonly [x: number, y: number, z: number];

export interface Cachette {
  id: string;
  support: Support;
  /** 1 : visible dès le départ. 2 : il faut tourner la maison. 3 : il faut vraiment chercher. */
  difficulte: 1 | 2 | 3;
  /** Point d'appui de l'objet. */
  position: Point;
  /** Rotation autour de la verticale, en degrés. 0 regarde le côté ouvert de la maison. */
  angle?: number;
  /** Suspendu la tête en bas, sous le jardin. */
  dessous?: true;
}

/** Hauteurs des trois sols et du dessous du jardin. La maison est ouverte vers les z positifs. */
export const SOLS = { cuisine: 0.1, chambre: 1.6, grenier: 3.1, dessous: -0.7 } as const;

/** Les cachettes suivent les meubles de `maison-decor.ts` : déplacer un meuble demande de déplacer les siennes. */
export const CACHETTES: readonly Cachette[] = [
  // Rez-de-chaussée
  { id: "table", support: "pose", difficulte: 1, position: [-1.05, 0.64, 0.4], angle: 15 },
  { id: "plan-de-travail", support: "pose", difficulte: 1, position: [-1.75, 0.68, -1.05] },
  { id: "sous-la-table", support: "pose", difficulte: 2, position: [-1.05, 0.1, 0.35], angle: -20 },
  { id: "canape", support: "pose", difficulte: 1, position: [1.5, 0.4, -0.1], angle: -10 },
  { id: "derriere-le-canape", support: "pose", difficulte: 3, position: [1.45, 0.1, -0.88], angle: 90 },
  { id: "bibliotheque", support: "pose", difficulte: 1, position: [0.42, 0.9, -1.03], angle: 20 },
  { id: "tapis", support: "pose", difficulte: 1, position: [0.6, 0.12, 0.85], angle: 20 },
  // Étage
  { id: "lit", support: "pose", difficulte: 1, position: [-1.35, 2.16, 0], angle: 10 },
  { id: "sous-le-lit", support: "pose", difficulte: 3, position: [-1.45, 1.6, -0.2], angle: 30 },
  { id: "armoire", support: "pose", difficulte: 1, position: [-0.2, 2.42, -1.02] },
  { id: "bureau", support: "pose", difficulte: 1, position: [1.7, 2.14, -0.98], angle: -15 },
  { id: "coin-de-l-etage", support: "pose", difficulte: 2, position: [0.55, 1.6, -0.95], angle: 30 },
  { id: "bord-de-l-etage", support: "pose", difficulte: 1, position: [1.75, 1.6, 0.85], angle: -20 },
  // Grenier
  { id: "malle", support: "pose", difficulte: 1, position: [-0.45, 3.45, -0.45], angle: 10 },
  { id: "derriere-la-malle", support: "pose", difficulte: 3, position: [-0.45, 3.1, -0.98], angle: 180 },
  { id: "derriere-les-cartons", support: "pose", difficulte: 2, position: [0.75, 3.1, -0.88], angle: 180 },
  // Toit et jardin
  { id: "faitage", support: "pose", difficulte: 2, position: [0, 4.58, 0.5], angle: 30 },
  { id: "toit-gauche", support: "pose", difficulte: 2, position: [-1.3, 3.98, -0.55], angle: -90 },
  { id: "derriere-la-cheminee", support: "pose", difficulte: 3, position: [1.3, 3.98, -1.05], angle: 150 },
  { id: "derriere-l-arbre", support: "pose", difficulte: 3, position: [-3.15, 0, -1.3], angle: 200 },
  { id: "derriere-le-puits", support: "pose", difficulte: 2, position: [3.35, 0, -0.35], angle: 120 },
  { id: "caisse", support: "pose", difficulte: 2, position: [1.2, 0.5, -1.95], angle: 180 },
  { id: "derriere-la-maison", support: "pose", difficulte: 2, position: [-1.1, 0, -2], angle: 170 },
  { id: "jardin", support: "pose", difficulte: 1, position: [-1.7, 0, 2.3], angle: -10 },
  // Sous le jardin, comme le butin d'Acan (Josué 7)
  { id: "dessous-gauche", support: "pose", difficulte: 3, position: [-1.7, SOLS.dessous, 0.7], dessous: true },
  { id: "dessous-fond", support: "pose", difficulte: 3, position: [0.2, SOLS.dessous, -1.2], angle: 90, dessous: true },
  { id: "dessous-droite", support: "pose", difficulte: 3, position: [1.8, SOLS.dessous, 0.5], angle: -60, dessous: true },
  // Murs
  { id: "mur-cuisine", support: "mur", difficulte: 1, position: [-0.5, 1.05, -1.3] },
  { id: "mur-salon", support: "mur", difficulte: 1, position: [1.75, 1.1, -1.3] },
  { id: "mur-chambre", support: "mur", difficulte: 1, position: [-0.95, 2.6, -1.3] },
  { id: "mur-de-cote", support: "mur", difficulte: 2, position: [2.1, 2.55, -0.1], angle: -90 },
  { id: "mur-dehors", support: "mur", difficulte: 2, position: [2.2, 2.35, 0.3], angle: 90 },
  { id: "mur-arriere", support: "mur", difficulte: 2, position: [0.05, 1.5, -1.4], angle: 180 },
  { id: "pignon", support: "mur", difficulte: 2, position: [0.14, 3.8, -1.4], angle: 180 },
];

export interface Place {
  objet: IdObjet;
  garder: boolean;
  cachette: Cachette;
}

export const VIES = 3;
export const POINTS_OBJET = 10;
export const POINTS_VIE = 10;
/** Prix d'un coup de lampe, qui montre un objet. */
export const PRIX_LAMPE = 5;

/** Ce que chaque niveau demande. `secondes` : le temps avant la nuit. */
export const REGLES: Record<Niveau, { retirer: number; garder: number; liste: boolean; secondes: number | null }> = {
  0: { retirer: 6, garder: 4, liste: true, secondes: null },
  1: { retirer: 9, garder: 6, liste: false, secondes: null },
  2: { retirer: 12, garder: 8, liste: false, secondes: 240 },
};

/** Facile : rien de très caché. Moyen : tout est possible. Difficile : les meilleures cachettes d'abord. */
const ordre = (niveau: Niveau, { difficulte }: Cachette) =>
  niveau === 0 ? Number(difficulte === 3) : niveau === 2 ? Number(difficulte === 1) : 0;

/** Tire les objets et leurs cachettes. Les objets à retirer choisissent les premiers. */
export function preparerMaison(niveau: Niveau, hasard = Math.random): Place[] {
  const { retirer, garder } = REGLES[niveau];
  const choisis = [
    ...melanger(OBJETS.filter((o) => !o.garder), hasard).slice(0, retirer),
    ...melanger(OBJETS.filter((o) => o.garder), hasard).slice(0, garder),
  ];
  const libres = melanger(CACHETTES, hasard).sort((a, b) => ordre(niveau, a) - ordre(niveau, b));
  return choisis.map((objet) => {
    const [cachette] = libres.splice(libres.findIndex((c) => c.support === objet.support), 1);
    return { objet: objet.id, garder: objet.garder, cachette };
  });
}

export const scoreMaximum = (niveau: Niveau) => REGLES[niveau].retirer * POINTS_OBJET + VIES * POINTS_VIE;

/** Le bonus des vies ne compte que si la maison est propre. */
export const scoreFinal = (retires: number, lampes: number, vies: number, propre: boolean) =>
  Math.max(0, retires * POINTS_OBJET - lampes * PRIX_LAMPE + (propre ? vies * POINTS_VIE : 0));

/** Temps restant, en minutes et secondes : « 3:05 ». */
export const horloge = (secondes: number) => `${Math.floor(secondes / 60)}:${String(Math.floor(secondes % 60)).padStart(2, "0")}`;
