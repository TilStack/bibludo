"use client";

import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { Icone } from "./Icones";
import { Lien, useTextes } from "./Langue";

/**
 * Avec `vers`, le bouton mène toujours à cette page. Sinon il revient à la page
 * précédente du site, ou à l'accueil si l'on est arrivé directement.
 */
export function Retour({ vers }: { vers?: string }) {
  const router = useRouter();
  const t = useTextes().site;

  function revenir(e: MouseEvent) {
    if (vers || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    // canGoBack ignore les autres sites. Les navigateurs sans cette API suivent le lien.
    const { navigation } = window as { navigation?: { canGoBack: boolean } };
    if (!navigation?.canGoBack) return;
    e.preventDefault();
    router.back();
  }

  return (
    <Lien href={vers ?? "/"} className="retour" aria-label={t.retour} onClick={revenir}>
      <Icone nom="retour" taille={22} />
    </Lien>
  );
}
