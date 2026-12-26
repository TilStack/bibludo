"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { Icone } from "./Icones";

/**
 * Avec `vers`, le bouton mène toujours à cette page. Sinon il revient à la page
 * précédente du site, ou à l'accueil si l'on est arrivé directement.
 */
export function Retour({ vers }: { vers?: string }) {
  const router = useRouter();

  function revenir(e: MouseEvent) {
    if (vers || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    // canGoBack ignore les autres sites. Les navigateurs sans cette API suivent le lien.
    const { navigation } = window as { navigation?: { canGoBack: boolean } };
    if (!navigation?.canGoBack) return;
    e.preventDefault();
    router.back();
  }

  return (
    <Link href={vers ?? "/"} className="bouton bouton-clair retour" aria-label="Retour" onClick={revenir}>
      <Icone nom="retour" />
      <span>Retour</span>
    </Link>
  );
}
