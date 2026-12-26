import { sansAccents } from "./texte.ts";

export const TYPES = ["Quiz", "Mots", "Réflexion", "Mémoire"] as const;
export type TypeJeu = (typeof TYPES)[number];

export interface Jeu {
  id: string;
  nom: string;
  type: TypeJeu;
  couleur: string;
  /** Tracé SVG dessiné dans une boîte de 68 × 68. */
  icone: string;
  /** Adresse du jeu. Absente tant que le jeu n'est pas sorti. */
  lien?: string;
}

/** Le catalogue. Pour sortir un jeu, il suffit de lui donner un `lien`. */
export const JEUX: Jeu[] = [
  { id: "quiz", nom: "Quiz biblique", type: "Quiz", couleur: "#2f9fb2", icone: "M22 24a12 12 0 1 1 17 11c-4 2-5 4-5 8M34 55v.1", lien: "/jeux/quiz" },
  { id: "mots-meles", nom: "Mots mêlés", type: "Mots", couleur: "#d9813f", icone: "M12 12h44v44H12zM12 27h44M12 41h44M27 12v44M41 12v44", lien: "/jeux/mots-meles" },
  { id: "qui-suis-je", nom: "Qui suis-je\u00a0?", type: "Quiz", couleur: "#7a4fa3", icone: "M34 10a12 12 0 1 1 0 24 12 12 0 0 1 0-24M10 58c0-13 10-19 24-19s24 6 24 19", lien: "/jeux/qui-suis-je" },
  { id: "mots-croises", nom: "Mots croisés", type: "Mots", couleur: "#4a78c9", icone: "M10 26h48v15H10zM26 10h15v48H26z" },
  { id: "memory", nom: "Memory de l'arche", type: "Mémoire", couleur: "#c4452f", icone: "M8 14h22v40H8zM38 14h22v40H38zM49 27v14M42 34h14" },
  { id: "vrai-faux", nom: "Vrai ou faux", type: "Quiz", couleur: "#2d8a5b", icone: "M8 36l10 10 18-24M42 28l18 18M60 28L42 46" },
  { id: "verset-a-trous", nom: "Verset à trous", type: "Mots", couleur: "#b0527f", icone: "M8 18h22M40 18h20M8 34h10M50 34h10M8 50h30M26 28h16v12H26z" },
  { id: "livres", nom: "Les livres en ordre", type: "Réflexion", couleur: "#8b5a2b", icone: "M10 12h11v46H10zM26 18h11v40H26zM42 14l11-3 9 44-11 3z" },
  { id: "labyrinthe", nom: "Labyrinthe du désert", type: "Réflexion", couleur: "#a36a12", icone: "M10 10h48v48H22M10 22v36M22 22h24v24H34M22 22v24M34 34v12" },
  { id: "frise", nom: "La frise de la Bible", type: "Réflexion", couleur: "#35659b", icone: "M6 34h56M16 34v-14M34 34v14M52 34v-14M16 14v.1M34 54v.1M52 14v.1" },
  { id: "qui-a-dit", nom: "Qui a dit ça\u00a0?", type: "Quiz", couleur: "#c23b5e", icone: "M8 12h52v34H32L20 58V46H8zM20 26h28M20 34h18" },
  { id: "voyages-paul", nom: "Les voyages de Paul", type: "Réflexion", couleur: "#1f7d86", icone: "M34 8v36M34 12l18 26H34M30 18L18 38h12M8 46h52l-9 12H17z" },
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
