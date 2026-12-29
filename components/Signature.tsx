"use client";

import { useState } from "react";
import { SITE } from "@/lib/site";
import { Createur } from "./Createur";
import { useTextes } from "./Langue";

/** Signature du créateur : ouvre sa présentation, d'où l'on peut aller voir son portfolio. */
export function Signature() {
  const t = useTextes().site.signature;
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <button type="button" className="createur" aria-haspopup="dialog" onClick={() => setOuvert(true)}>
        <strong>Created by {SITE.createur.nom}</strong>
        <span>
          {t.avant}{" "}
          <svg className="coeur" width="15" height="15" viewBox="0 0 24 24" role="img" aria-label={t.coeur}>
            <path d="M12 21Q2 13 3 7.5Q4.5 3 8.5 3.5Q11 4 12 7Q13 4 15.5 3.5Q19.5 3 21 7.5Q22 13 12 21Z" />
          </svg>{" "}
          {t.apres}
        </span>
      </button>
      {ouvert && <Createur fermer={() => setOuvert(false)} />}
    </>
  );
}
