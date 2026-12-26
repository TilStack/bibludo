import { sansAccents } from "./texte.ts";

export const TYPES = ["Quiz", "Mots", "Réflexion", "Mémoire"] as const;
export type TypeJeu = (typeof TYPES)[number];

export interface Jeu {
  id: string;
  nom: string;
  type: TypeJeu;
  /** Une phrase qui donne envie de jouer. */
  texte: string;
  /** Couleur claire derrière le texte, accordée au décor. */
  teinte: string;
  /** Adresse du jeu. Absente tant que le jeu n'est pas sorti. */
  lien?: string;
}

/**
 * Le catalogue. Chaque jeu a son décor dans `public/decors/<id>.svg` (1440 × 810, sujet à droite).
 * Pour sortir un jeu, il suffit de lui donner un `lien`.
 */
export const JEUX: Jeu[] = [
  { id: "quiz", nom: "Quiz biblique", type: "Quiz", teinte: "#dff3f3", texte: "Dix questions, de plus en plus difficiles. Les pièges aussi.", lien: "/jeux/quiz" },
  { id: "mots-meles", nom: "Mots mêlés", type: "Mots", teinte: "#ffe9b8", texte: "Pas de liste de mots\u00a0: seulement des indices à déchiffrer.", lien: "/jeux/mots-meles" },
  { id: "qui-suis-je", nom: "Qui suis-je\u00a0?", type: "Quiz", teinte: "#fbdccb", texte: "Cinq indices, huit suspects. Devine le plus tôt possible.", lien: "/jeux/qui-suis-je" },
  { id: "mots-croises", nom: "Mots croisés", type: "Mots", teinte: "#dfeaff", texte: "Neuf mots de la Bible à croiser, avec des indices malins.", lien: "/jeux/mots-croises" },
  { id: "memory", nom: "Memory de l'arche", type: "Mémoire", teinte: "#dff4f3", texte: "Retrouve les animaux deux par deux et fais-les monter à bord.", lien: "/jeux/memory" },
  { id: "vrai-faux", nom: "Vrai ou faux", type: "Quiz", teinte: "#e2f5ea", texte: "On croit le savoir, et pourtant. Attention aux idées reçues.", lien: "/jeux/vrai-faux" },
  { id: "verset-a-trous", nom: "Verset à trous", type: "Mots", teinte: "#ffe7ea", texte: "Complète le parchemin, mais des mots sont en trop.", lien: "/jeux/verset-a-trous" },
  { id: "livres", nom: "Les livres en ordre", type: "Réflexion", teinte: "#f7e6cb", texte: "Range l'étagère de la Bible en échangeant les livres.", lien: "/jeux/livres" },
  { id: "labyrinthe", nom: "Labyrinthe du désert", type: "Réflexion", teinte: "#ffecc0", texte: "Trouve trois cruches d'eau, puis rejoins l'oasis.", lien: "/jeux/labyrinthe" },
  { id: "frise", nom: "La frise de la Bible", type: "Réflexion", teinte: "#e0ecfa", texte: "Place les événements dans l'ordre. Tu as trois vies.", lien: "/jeux/frise" },
  { id: "qui-a-dit", nom: "Qui a dit ça\u00a0?", type: "Quiz", teinte: "#ffe3de", texte: "Une parole, quatre personnages. À qui est-elle\u00a0?", lien: "/jeux/qui-a-dit" },
  { id: "voyages-paul", nom: "Les voyages de Paul", type: "Réflexion", teinte: "#e2f3f0", texte: "Suis l'apôtre de ville en ville et trace sa route.", lien: "/jeux/voyages-paul" },
];

const simplifier = (texte: string) => sansAccents(texte).toLowerCase().trim();

export function chercherJeux(jeux: Jeu[], texte: string, type: TypeJeu | null) {
  const cherche = simplifier(texte);
  return jeux.filter(
    (jeu) =>
      (type === null || jeu.type === type) &&
      simplifier(jeu.nom).includes(cherche),
  );
}
