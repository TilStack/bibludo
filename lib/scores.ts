import type { IdJeu } from "./jeux";
import type { Etape } from "./pelerin";
import type { Niveau } from "./quiz";
import { ecrire, lire } from "./stockage";

type Records = Partial<Record<Niveau, number>>;

/** Enregistre le score et indique le record précédent de ce niveau. Le voyage du pèlerin garde un record par étape, et le chant sans fin de la harpe a le sien. */
export function enregistrerScore(jeu: IdJeu | `pelerin.${Etape}` | "harpe.chant", niveau: Niveau, points: number) {
  const cle = `bibludo.${jeu}.records`;
  const records = lire<Records>(cle, {});
  const ancien = records[niveau] ?? 0;
  if (points > ancien) ecrire(cle, { ...records, [niveau]: points });
  return ancien;
}

/** Questions, thèmes, personnages, affirmations, événements, paroles, versets, mots, voyages, cartes, filets, ballons ou étapes déjà joués, du plus ancien au plus récent. */
export const dejaVus = (jeu: IdJeu) => lire<string[]>(`bibludo.${jeu}.vues`, []);

export function marquerVu(jeu: IdJeu, id: string) {
  ecrire(`bibludo.${jeu}.vues`, [...dejaVus(jeu).filter((vu) => vu !== id), id]);
}
