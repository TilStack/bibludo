"use client";

import { SITE } from "@/lib/site";
import { useTextes } from "./Langue";

/** Signature du créateur : ouvre son portfolio dans un nouvel onglet. */
export function Signature() {
  const t = useTextes().site.signature;
  return (
    <a className="createur" href={SITE.createur.portfolio} target="_blank" rel="noopener">
      <strong>Created by {SITE.createur.nom}</strong>
      <span>
        {t.avant}{" "}
        <svg className="coeur" width="15" height="15" viewBox="0 0 24 24" role="img" aria-label={t.coeur}>
          <path d="M12 21Q2 13 3 7.5Q4.5 3 8.5 3.5Q11 4 12 7Q13 4 15.5 3.5Q19.5 3 21 7.5Q22 13 12 21Z" />
        </svg>{" "}
        {t.apres}
      </span>
    </a>
  );
}
