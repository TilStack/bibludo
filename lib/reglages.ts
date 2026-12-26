import { useSyncExternalStore } from "react";
import type { Langue } from "./langues";
import type { Niveau } from "./quiz";
import { CLE_REGLAGES as CLE } from "./script-initial";
import { ecrire, lire } from "./stockage";

export type Theme = "clair" | "sombre" | "auto";

export interface Reglages {
  niveau: Niveau;
  theme: Theme;
  /** `null` : le décor de fête suit le calendrier. */
  decor: boolean | null;
  son: boolean;
  /** Absente tant que le joueur n'a pas choisi : l'adresse de la page décide. */
  langue?: Langue;
}

const DEFAUT: Reglages = { niveau: 0, theme: "clair", decor: null, son: true };

/** Le décor de fin d'année s'affiche du 1er décembre au 6 janvier. */
export function saisonDesFetes(date = new Date()) {
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);
}

export function decorActif(reglages: Reglages) {
  return reglages.decor ?? saisonDesFetes();
}

/** Toute modification ici doit être reportée dans `script-initial.ts`. */
function appliquer(reglages: Reglages) {
  const sombre =
    reglages.theme === "sombre" ||
    (reglages.theme === "auto" &&
      matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = sombre ? "sombre" : "clair";
  document.documentElement.dataset.decor = decorActif(reglages) ? "fetes" : "annee";
}

let courant: Reglages | null = null;
const abonnes = new Set<() => void>();

export function lireReglages(): Reglages {
  courant ??= { ...DEFAUT, ...lire<Partial<Reglages>>(CLE, {}) };
  return courant;
}

export function changerReglages(changement: Partial<Reglages>) {
  courant = { ...lireReglages(), ...changement };
  ecrire(CLE, courant);
  appliquer(courant);
  abonnes.forEach((prevenir) => prevenir());
}

function abonner(prevenir: () => void) {
  const systeme = matchMedia("(prefers-color-scheme: dark)");
  const surSysteme = () => appliquer(lireReglages());
  const surAutreOnglet = (e: StorageEvent) => {
    if (e.key !== CLE) return;
    courant = null;
    appliquer(lireReglages());
    prevenir();
  };
  abonnes.add(prevenir);
  systeme.addEventListener("change", surSysteme);
  addEventListener("storage", surAutreOnglet);
  return () => {
    abonnes.delete(prevenir);
    systeme.removeEventListener("change", surSysteme);
    removeEventListener("storage", surAutreOnglet);
  };
}

export function useReglages() {
  return useSyncExternalStore(abonner, lireReglages, () => DEFAUT);
}

const sansAbonnement = () => () => {};

/** Faux pendant le rendu serveur et l'hydratation, vrai ensuite. */
export function useMonte() {
  return useSyncExternalStore(sansAbonnement, () => true, () => false);
}
