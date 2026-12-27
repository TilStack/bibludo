"use client";

import { useSyncExternalStore } from "react";
import { type Langue, LANGUE_PAR_DEFAUT, langueDe } from "@/lib/langues";
import { EnTete } from "./EnTete";
import { FournisseurLangue, Lien, useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";

const sansAbonnement = () => () => {};

/** Page 404. Elle est commune à toutes les langues, donc elle lit la sienne dans l'adresse. */
export function PageIntrouvable() {
  const langue = useSyncExternalStore<Langue>(sansAbonnement, () => langueDe(location.pathname), () => LANGUE_PAR_DEFAUT);
  return <FournisseurLangue langue={langue}><div lang={langue}><Contenu /></div></FournisseurLangue>;
}

function Contenu() {
  const t = useTextes().site.introuvable;
  return (
    <div className="page page-contact">
      <EnTete />
      <main className="contenu">
        <Mascotte pose="dormir" />
        <h1 className="titre">{t.titre}</h1>
        <p className="intro">{t.texte}</p>
        <p><Lien className="bouton bouton-rouge" href="/">{t.bouton}</Lien></p>
      </main>
    </div>
  );
}
