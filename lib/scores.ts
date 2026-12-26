import type { Niveau } from "./quiz";
import { ecrire, lire } from "./stockage";

export type JeuMarque =
  | "quiz" | "mots-meles" | "qui-suis-je" | "vrai-faux" | "memory" | "livres" | "frise" | "qui-a-dit" | "verset-a-trous"
  | "mots-croises" | "labyrinthe" | "voyages-paul";
type Records = Partial<Record<Niveau, number>>;

/** Enregistre le score et indique le record précédent de ce niveau. */
export function enregistrerScore(jeu: JeuMarque, niveau: Niveau, points: number) {
  const cle = `bibludo.${jeu}.records`;
  const records = lire<Records>(cle, {});
  const ancien = records[niveau] ?? 0;
  if (points > ancien) ecrire(cle, { ...records, [niveau]: points });
  return ancien;
}

/** Questions, thèmes, personnages, affirmations, événements, paroles, versets, mots ou voyages déjà joués, du plus ancien au plus récent. */
export const dejaVus = (jeu: JeuMarque) => lire<string[]>(`bibludo.${jeu}.vues`, []);

export function marquerVu(jeu: JeuMarque, id: string) {
  ecrire(`bibludo.${jeu}.vues`, [...dejaVus(jeu).filter((vu) => vu !== id), id]);
}
