"use client";

import Link from "next/link";
import { useState } from "react";
import { chercherJeux, JEUX, TYPES, type TypeJeu } from "@/lib/jeux";
import { EnTete } from "./EnTete";

export function Catalogue() {
  const [texte, setTexte] = useState("");
  const [type, setType] = useState<TypeJeu | null>(null);
  const jeux = chercherJeux(JEUX, texte, type);

  return (
    <div className="page page-catalogue">
      <div className="bandeau">
        <EnTete><strong>Gratuit</strong></EnTete>
        <div className="bandeau-titre">
          <h1 className="titre">Tous les jeux</h1>
          <label className="champ">
            Chercher un jeu
            <input type="search" value={texte} onChange={(e) => setTexte(e.target.value)} />
          </label>
        </div>
      </div>
      <main className="contenu">
        <div role="group" aria-label="Type de jeu" className="filtres">
          {[null, ...TYPES].map((t) => (
            <button key={t ?? "tous"} type="button" aria-pressed={t === type} onClick={() => setType(t)}>
              {t ?? "Tous"}
            </button>
          ))}
        </div>
        <div className="cartes">
          {jeux.map((jeu) => (
            <article key={jeu.id} className="carte">
              <div className="carte-image" style={{ background: jeu.couleur }}>
                <svg width="92" height="92" viewBox="0 0 68 68" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={jeu.icone} />
                </svg>
              </div>
              <div className="carte-texte">
                <h2>{jeu.nom}</h2>
                <div>{jeu.type}</div>
                {jeu.lien ? (
                  <Link className="carte-jouer" href={jeu.lien} aria-label={`Jouer à ${jeu.nom}`}>Jouer</Link>
                ) : (
                  <div className="carte-bientot">Bientôt</div>
                )}
              </div>
            </article>
          ))}
        </div>
        {jeux.length === 0 && (
          <p role="status" className="intro">Aucun jeu ne correspond. Essaie un autre mot ou choisis « Tous ».</p>
        )}
      </main>
    </div>
  );
}
