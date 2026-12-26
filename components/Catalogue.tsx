"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, useRef, useState } from "react";
import { chercherJeux, type Jeu, JEUX, TYPES, type TypeJeu } from "@/lib/jeux";
import { EnTete } from "./EnTete";

/** Le décor d'un jeu. Les SVG n'ont rien à gagner à passer par l'optimiseur d'images. */
function Decor({ jeu }: { jeu: Jeu }) {
  return <Image src={`/decors/${jeu.id}.svg`} alt="" fill unoptimized loading="eager" />;
}

export function Catalogue() {
  const [texte, setTexte] = useState("");
  const [type, setType] = useState<TypeJeu | null>(null);
  const [choisi, setChoisi] = useState(JEUX[0]);
  const affiche = useRef<HTMLElement>(null);

  const jeux = chercherJeux(JEUX, texte, type);
  const rangs = TYPES.map((t) => ({ type: t, jeux: jeux.filter((jeu) => jeu.type === t) })).filter((r) => r.jeux.length > 0);

  function choisir(jeu: Jeu) {
    setChoisi(jeu);
    // Sans cela, un choix fait en bas de page changerait une affiche déjà sortie de l'écran.
    const cadre = affiche.current?.getBoundingClientRect();
    if (cadre && cadre.top < -cadre.height / 4) {
      const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
      scrollTo({ top: 0, behavior: calme ? "auto" : "smooth" });
    }
  }

  return (
    <div className="page page-catalogue">
      <h1 className="invisible">Tous les jeux</h1>
      <section ref={affiche} className="affiche" aria-label="Jeu choisi" style={{ "--teinte": choisi.teinte } as CSSProperties}>
        <div key={choisi.id} className="affiche-decor"><Decor jeu={choisi} /></div>
        <EnTete retour="/"><Link href="/reglages" className="bouton bouton-clair">Réglages</Link></EnTete>
        <div className="affiche-texte" aria-live="polite">
          <div className="affiche-type">{choisi.type}</div>
          <h2 key={`nom-${choisi.id}`}>{choisi.nom}</h2>
          <p key={`texte-${choisi.id}`}>{choisi.texte}</p>
          {choisi.lien ? (
            <Link className="affiche-jouer" href={choisi.lien} aria-label={`Jouer à ${choisi.nom}`}>Jouer</Link>
          ) : (
            <div className="affiche-bientot">Bientôt</div>
          )}
        </div>
      </section>
      <main className="contenu">
        <div className="recherche">
          <div role="group" aria-label="Type de jeu" className="filtres">
            {[null, ...TYPES].map((t) => (
              <button key={t ?? "tous"} type="button" aria-pressed={t === type} onClick={() => setType(t)}>
                {t ?? "Tous"}
              </button>
            ))}
          </div>
          <div className="champ">
            <input type="search" aria-label="Chercher un jeu" placeholder="Chercher un jeu" value={texte} onChange={(e) => setTexte(e.target.value)} />
          </div>
        </div>
        <div className="rangs">
          {rangs.map((rang) => (
            <section key={rang.type}>
              <h2>{rang.type}</h2>
              <div className="vignettes">
                {rang.jeux.map((jeu) => (
                  <button key={jeu.id} type="button" className="vignette" aria-pressed={jeu.id === choisi.id} onClick={() => choisir(jeu)}>
                    <span className="vignette-image">
                      <Decor jeu={jeu} />
                      {!jeu.lien && <small>Bientôt</small>}
                    </span>
                    <span>{jeu.nom}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
        {jeux.length === 0 && (
          <p role="status" className="intro">Aucun jeu ne correspond. Essaie un autre mot ou choisis « Tous ».</p>
        )}
      </main>
    </div>
  );
}
