import type { Textes } from "../textes/index.ts";
import type { Langue } from "./langues.ts";
import { enLettres } from "./texte.ts";

export const TYPES = ["Aventure", "Quiz", "Mots", "Réflexion", "Mémoire", "Adresse", "À plusieurs"] as const;
export type TypeJeu = (typeof TYPES)[number];
export type IdJeu = keyof Textes["jeux"];

/** Le nom du jeu et sa présentation sont dans `textes/`, langue par langue. */
export interface Jeu {
  id: IdJeu;
  type: TypeJeu;
  /** Couleur claire derrière le texte, accordée au décor. */
  teinte: string;
  /** Adresse du jeu. Absente tant que le jeu n'est pas sorti. */
  lien?: string;
  /** Signalé par une étiquette dans le catalogue. */
  nouveau?: boolean;
  /** Le jeu s'ouvre tout seul à cet instant, en millisecondes. Sans date, il est ouvert. */
  sortie?: number;
}

/** Le 1er janvier 2027 à minuit au Cameroun, une heure avant minuit en temps universel. */
export const NOUVEL_AN = Date.UTC(2026, 11, 31, 23);

/**
 * Le catalogue. Chaque jeu a son décor dans `public/decors/<id>.svg` (1440 × 810, sujet à droite).
 * Pour sortir un jeu, il suffit de lui donner un `lien`, et une date dans `sortie` pour qu'il s'ouvre plus tard, tout seul.
 */
export const JEUX: Jeu[] = [
  { id: "pelerin", type: "Aventure", teinte: "#ffe6b3", lien: "/jeux/pelerin", nouveau: true, sortie: NOUVEL_AN },
  { id: "berger", type: "Aventure", teinte: "#e4f3cf", lien: "/jeux/berger" },
  { id: "harpe", type: "Adresse", teinte: "#ece2f8", lien: "/jeux/harpe", nouveau: true },
  { id: "muraille", type: "Aventure", teinte: "#fdebc8", lien: "/jeux/muraille" },
  { id: "quiz", type: "Quiz", teinte: "#dff3f3", lien: "/jeux/quiz" },
  { id: "mots-meles", type: "Mots", teinte: "#ffe9b8", lien: "/jeux/mots-meles" },
  { id: "qui-suis-je", type: "Quiz", teinte: "#fbdccb", lien: "/jeux/qui-suis-je" },
  { id: "mots-croises", type: "Mots", teinte: "#dfeaff", lien: "/jeux/mots-croises" },
  { id: "pierres", type: "Mots", teinte: "#f3e6d3", lien: "/jeux/pierres" },
  { id: "memory", type: "Mémoire", teinte: "#dff4f3", lien: "/jeux/memory" },
  { id: "vrai-faux", type: "Quiz", teinte: "#e2f5ea", lien: "/jeux/vrai-faux" },
  { id: "verset-a-trous", type: "Mots", teinte: "#ffe7ea", lien: "/jeux/verset-a-trous" },
  { id: "livres", type: "Réflexion", teinte: "#f7e6cb", lien: "/jeux/livres" },
  { id: "labyrinthe", type: "Réflexion", teinte: "#ffecc0", lien: "/jeux/labyrinthe" },
  { id: "frise", type: "Réflexion", teinte: "#e0ecfa", lien: "/jeux/frise" },
  { id: "qui-a-dit", type: "Quiz", teinte: "#ffe3de", lien: "/jeux/qui-a-dit" },
  { id: "voyages-paul", type: "Réflexion", teinte: "#e2f3f0", lien: "/jeux/voyages-paul" },
  { id: "mot-du-jour", type: "Mots", teinte: "#dfeaff", lien: "/jeux/mot-du-jour" },
  { id: "arche", type: "Réflexion", teinte: "#d3eef0", lien: "/jeux/arche" },
  { id: "maison", type: "Réflexion", teinte: "#e9e2f7", lien: "/jeux/maison" },
  { id: "jericho", type: "Mémoire", teinte: "#fbe6c4", lien: "/jeux/jericho" },
  { id: "visee", type: "Adresse", teinte: "#e6f3d8", lien: "/jeux/visee" },
  { id: "peche", type: "Adresse", teinte: "#d6eef6", lien: "/jeux/peche" },
  { id: "couronne", type: "Adresse", teinte: "#ffe9b5", lien: "/jeux/couronne" },
  { id: "ballons", type: "Adresse", teinte: "#d9efff", lien: "/jeux/ballons" },
  { id: "deviner", type: "À plusieurs", teinte: "#fde0d2", lien: "/jeux/deviner" },
];

/** Décors où des mots sont dessinés : ils ont un fichier par langue, `<id>.<langue>.svg`. */
const DECORS_TRADUITS: readonly IdJeu[] = ["mots-meles", "mots-croises"];

/** De droite à gauche, les décors sont retournés : ceux-ci ont un signe dessiné à l'envers, pour rester lisible. */
const DECORS_RETOURNES: Partial<Record<Langue, readonly IdJeu[]>> = { ar: ["vrai-faux"], he: ["vrai-faux", "qui-suis-je"] };

export const decorDe = (id: IdJeu, langue: Langue) =>
  DECORS_TRADUITS.includes(id) ? `/decors/${id}.${langue}.svg`
  : DECORS_RETOURNES[langue]?.includes(id) ? `/decors/${id}.rtl.svg`
  : `/decors/${id}.svg`;

const simplifier = (texte: string) => enLettres(texte).trim();

/** `nom` donne le nom d'un jeu dans la langue du joueur. */
export function chercherJeux(jeux: Jeu[], nom: (jeu: Jeu) => string, texte: string, type: TypeJeu | null) {
  const cherche = simplifier(texte);
  return jeux.filter(
    (jeu) =>
      (type === null || jeu.type === type) &&
      simplifier(nom(jeu)).includes(cherche),
  );
}
