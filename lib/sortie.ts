import { useSyncExternalStore } from "react";
import { type IdJeu, type Jeu, JEUX } from "./jeux.ts";

/** Attente la plus longue qu'accepte `setTimeout`. */
const ATTENTE_MAXIMUM = 2 ** 31 - 1;

export const estSorti = ({ sortie = 0 }: Pick<Jeu, "sortie">, maintenant = Date.now()) => maintenant >= sortie;

/**
 * Le jeu est-il ouvert ? Il s'ouvre sous les yeux du joueur, sans recharger la page.
 * `null` avant l'hydratation : la page est fabriquée à l'avance, elle ne connaît pas l'heure.
 */
export function useSorti(id: IdJeu) {
  const jeu = JEUX.find((j) => j.id === id)!;
  function abonner(prevenir: () => void) {
    if (estSorti(jeu)) return () => {};
    const minuterie = setTimeout(prevenir, Math.min(ATTENTE_MAXIMUM, jeu.sortie! - Date.now() + 50));
    // Un téléphone en veille arrête les minuteries : on regarde l'heure à son réveil.
    document.addEventListener("visibilitychange", prevenir);
    return () => {
      clearTimeout(minuterie);
      document.removeEventListener("visibilitychange", prevenir);
    };
  }
  return useSyncExternalStore<boolean | null>(abonner, () => estSorti(jeu), () => (jeu.sortie === undefined ? true : null));
}
