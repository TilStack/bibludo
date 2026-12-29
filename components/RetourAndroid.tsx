"use client";

import { useEffect } from "react";

/**
 * Bouton Retour du téléphone : ferme la fenêtre ouverte, sinon la page précédente, puis l'application se range quand il n'y en a plus.
 * Seulement dans l'application mobile. Sans cela, le bouton ne fait rien sur la première page.
 */
export function RetourAndroid() {
  useEffect(() => {
    let parti = false;
    let retirer = () => {};
    void import("@capacitor/app").then(async ({ App }) => {
      const ecoute = await App.addListener("backButton", ({ canGoBack }) => {
        const fenetre = document.querySelector<HTMLDialogElement>("dialog[open]");
        if (fenetre) fenetre.close();
        else if (canGoBack) history.back();
        else void App.minimizeApp();
      });
      retirer = () => void ecoute.remove();
      if (parti) retirer();
    });
    return () => {
      parti = true;
      retirer();
    };
  }, []);
  return null;
}
