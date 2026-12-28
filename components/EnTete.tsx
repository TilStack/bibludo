"use client";

import { DON } from "@/lib/site";
import { Icone, Logo } from "./Icones";
import { Lien, useTextes } from "./Langue";
import { Retour } from "./Retour";

interface Props {
  titre?: string;
  /** Destination fixe du bouton Retour. Par défaut : la page précédente. */
  retour?: string;
  /** Bouton « Offrir un café », inutile sur la page de don elle-même. */
  cafe?: boolean;
  children?: React.ReactNode;
}

export function EnTete({ titre = "Bibludo", retour, cafe = true, children }: Props) {
  const t = useTextes().site;
  return (
    <header className="entete">
      <Retour vers={retour} />
      <Lien href="/" className="entete-lien" aria-label={t.versAccueil(titre)}>
        <Logo />
        <span>{titre}</span>
      </Lien>
      {children}
      {DON && cafe && (
        <Lien href="/don" className={children ? "cafe cafe-court" : "cafe"} aria-label={t.cafe}>
          <Icone nom="tasse" taille={22} />
          <span>{t.cafe}</span>
        </Lien>
      )}
    </header>
  );
}
