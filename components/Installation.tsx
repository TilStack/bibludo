"use client";

import { useEffect } from "react";
import { useHorsConnexion, useInstalle } from "@/lib/installation";
import { Icone } from "./Icones";
import { useTextes } from "./Langue";

/**
 * Prépare le jeu hors connexion quand Bibludo est ouvert depuis l'écran d'accueil.
 * Dans un simple onglet, rien n'est téléchargé d'avance.
 */
export function HorsConnexion() {
  const installe = useInstalle();
  useEffect(() => {
    if (!installe || !("serviceWorker" in navigator)) return;
    // Sans réseau, ou si le téléphone refuse, on joue simplement en ligne.
    const inscription = navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    // Demande au téléphone de ne pas effacer les records quand il manque de place.
    void navigator.storage?.persist?.().catch(() => false);
    // L'app reste souvent ouverte plusieurs jours : on cherche une nouvelle version à chaque retour.
    const revenir = () => {
      if (document.visibilityState === "visible") void inscription.then((i) => i?.update()).catch(() => {});
    };
    document.addEventListener("visibilitychange", revenir);
    return () => document.removeEventListener("visibilitychange", revenir);
  }, [installe]);
  return null;
}

/** Dans les Réglages : comment installer Bibludo, ou si la copie hors connexion est prête. */
export function Installation() {
  const { mobile: t } = useTextes().reglages;
  const installe = useInstalle();
  const prete = useHorsConnexion();
  if (installe) return <p role="status">{prete ? t.prete : t.preparation}</p>;
  return (
    <>
      <p>{t.iphone}</p>
      <ol className="etapes">
        <li>{t.partager} <Icone nom="partager" taille={22} /></li>
        <li>{t.ajouter}</li>
      </ol>
      <p className="note">{t.records}</p>
      <p>{t.android}</p>
    </>
  );
}
