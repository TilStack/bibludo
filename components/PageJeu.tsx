"use client";

import type { IdJeu } from "@/lib/jeux";
import { EnTete } from "./EnTete";
import { useTextes } from "./Langue";
import { Points } from "./Points";

interface Props {
  id: string;
  jeu: IdJeu;
  /** Les deux tracés du décor de bas de page, dans une boîte de 1440 × 170. */
  decor: readonly [string, string];
  points?: number;
  children: React.ReactNode;
}

export function PageJeu({ id, jeu, decor, points, children }: Props) {
  const t = useTextes();
  return (
    <div className={`page page-jeu page-${id}`}>
      <svg className="vagues" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true">
        <path d={decor[0]} />
        <path d={decor[1]} />
      </svg>
      <EnTete titre={t.jeux[jeu].nom} retour="/jeux">{points !== undefined && <Points valeur={points} />}</EnTete>
      <main className="contenu">{children}</main>
    </div>
  );
}
