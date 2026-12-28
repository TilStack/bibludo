import { useSyncExternalStore } from "react";

const PLEIN_ECRAN = "(display-mode: standalone)";

/** Bibludo est-il ouvert depuis l'écran d'accueil ? `standalone` est propre à l'iPhone. */
const estInstalle = () => matchMedia(PLEIN_ECRAN).matches || (navigator as { standalone?: boolean }).standalone === true;

function abonner(prevenir: () => void) {
  const ecran = matchMedia(PLEIN_ECRAN);
  ecran.addEventListener("change", prevenir);
  return () => ecran.removeEventListener("change", prevenir);
}

export const useInstalle = () => useSyncExternalStore(abonner, estInstalle, () => false);

/** La copie des jeux est-elle complète sur l'appareil ? */
let prete = false;

function attendreLaCopie(prevenir: () => void) {
  void navigator.serviceWorker?.ready.then(() => {
    prete = true;
    prevenir();
  });
  return () => {};
}

export const useHorsConnexion = () => useSyncExternalStore(attendreLaCopie, () => prete, () => false);
