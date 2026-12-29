"use client";

import Image from "next/image";
import { type CSSProperties, type MouseEvent, useRef, useState } from "react";
import { chercherJeux, decorDe, type Jeu, JEUX, TYPES, type TypeJeu } from "@/lib/jeux";
import { useSorti } from "@/lib/sortie";
import { sansCesures } from "@/lib/texte";
import { EnTete } from "./EnTete";
import { Lien, useLangue, useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";

/** Le décor d'un jeu. Les SVG n'ont rien à gagner à passer par l'optimiseur d'images. */
function Decor({ jeu }: { jeu: Jeu }) {
  return <Image src={decorDe(jeu.id, useLangue())} alt="" fill unoptimized loading="eager" />;
}

/** « Bientôt » tant que le jeu n'est pas sorti, puis « Nouveau » s'il l'est. */
function Etiquette({ jeu }: { jeu: Jeu }) {
  const { catalogue } = useTextes();
  const sorti = useSorti(jeu.id);
  if (sorti === false || !jeu.lien) return <small>{catalogue.bientot}</small>;
  return jeu.nouveau && <small className="etiquette" data-attente={sorti === null || undefined}>{catalogue.nouveau}</small>;
}

export function Catalogue() {
  const t = useTextes();
  const nom = (jeu: Jeu) => t.jeux[jeu.id].nom;
  const [texte, setTexte] = useState("");
  const [type, setType] = useState<TypeJeu | null>(null);
  const [choisi, setChoisi] = useState(JEUX[0]);
  const sorti = useSorti(choisi.id);
  const affiche = useRef<HTMLElement>(null);

  const jeux = chercherJeux(JEUX, (jeu) => sansCesures(nom(jeu)), texte, type);
  const rangs = TYPES.map((genre) => ({ type: genre, jeux: jeux.filter((jeu) => jeu.type === genre) })).filter((r) => r.jeux.length > 0);

  /** Les vignettes sont de vrais liens, pour que Google trouve chaque jeu. Un simple clic, lui, montre le jeu en grand. */
  function choisir(jeu: Jeu, clic: MouseEvent) {
    if (clic.ctrlKey || clic.metaKey || clic.shiftKey) return;
    clic.preventDefault();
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
      <h1 className="invisible">{t.site.tousLesJeux}</h1>
      <section ref={affiche} className="affiche" aria-label={t.catalogue.choisi} style={{ "--teinte": choisi.teinte } as CSSProperties}>
        <div key={choisi.id} className="affiche-decor"><Decor jeu={choisi} /></div>
        <EnTete retour="/"><Lien href="/reglages" className="bouton bouton-clair">{t.site.reglages}</Lien></EnTete>
        <div className="affiche-texte" aria-live="polite">
          <div className="affiche-type">{t.types[choisi.type]}{choisi.nouveau && sorti !== false && <span className="etiquette" data-attente={sorti === null || undefined}>{t.catalogue.nouveau}</span>}</div>
          <h2 key={`nom-${choisi.id}`}>{nom(choisi)}</h2>
          <p key={`texte-${choisi.id}`}>{t.jeux[choisi.id].texte}</p>
          {choisi.lien && sorti !== false ? (
            <Lien className="affiche-jouer" data-attente={sorti === null || undefined} href={choisi.lien} aria-label={t.catalogue.jouerA(sansCesures(nom(choisi)))}>{t.site.jouer}</Lien>
          ) : (
            <div className="affiche-bientot">{sorti === false ? t.catalogue.disponible : t.catalogue.bientot}</div>
          )}
        </div>
      </section>
      <main className="contenu">
        <div className="recherche">
          <div role="group" aria-label={t.catalogue.type} className="filtres">
            {[null, ...TYPES].map((genre) => (
              <button key={genre ?? "tous"} type="button" aria-pressed={genre === type} onClick={() => setType(genre)}>
                {genre ? t.types[genre] : t.catalogue.tous}
              </button>
            ))}
          </div>
          <div className="champ">
            <input type="search" aria-label={t.catalogue.chercher} placeholder={t.catalogue.chercher} value={texte} onChange={(e) => setTexte(e.target.value)} />
          </div>
        </div>
        <div className="rangs">
          {rangs.map((rang) => (
            <section key={rang.type}>
              <h2>{t.types[rang.type]}</h2>
              <div className="vignettes">
                {rang.jeux.map((jeu) => (
                  <Lien key={jeu.id} href={jeu.lien ?? "/jeux"} prefetch={false} className="vignette" aria-current={jeu.id === choisi.id} onClick={(clic) => choisir(jeu, clic)}>
                    <span className="vignette-image">
                      <Decor jeu={jeu} />
                      <Etiquette jeu={jeu} />
                    </span>
                    <span>{nom(jeu)}</span>
                  </Lien>
                ))}
              </div>
            </section>
          ))}
        </div>
        {jeux.length === 0 && (
          <div className="aucun-jeu">
            <Mascotte pose="reflechir" />
            <p role="status" className="intro">{t.catalogue.aucun}</p>
          </div>
        )}
      </main>
    </div>
  );
}
