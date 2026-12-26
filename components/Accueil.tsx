"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { changerReglages, useMonte, useReglages } from "@/lib/reglages";
import { SITE } from "@/lib/site";
import { Choix } from "./Choix";
import { Arche } from "./decors/Arche";
import { Berger } from "./decors/Berger";
import { Creche } from "./decors/Creche";
import { Tablette } from "./decors/Tablette";
import { Guirlande } from "./Guirlande";
import { Icone, Logo } from "./Icones";
import { Signature } from "./Signature";

const JEUX_ACCUEIL = [
  {
    id: "quiz",
    nom: "Quiz biblique",
    texte: "Dix questions, de plus en plus difficiles. Les pièges aussi.",
    icone: "M11 11a5 5 0 1 1 7 4.6c-1.6.7-2 1.6-2 3.4M16 24v.1M16 2.5a13.5 13.5 0 1 1 0 27 13.5 13.5 0 0 1 0-27",
    lien: "/jeux/quiz",
  },
  {
    id: "mots",
    nom: "Mots mêlés",
    texte: "Pas de liste de mots : seulement des indices à déchiffrer.",
    icone: "M4 4h24v24H4zM12 4v24M20 4v24M4 12h24M4 20h24",
    lien: null,
  },
  {
    id: "qui",
    nom: "Qui suis-je\u00a0?",
    texte: "Cinq indices, huit suspects. Devine le plus tôt possible.",
    icone: "M16 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12M4 29c0-7 5-10 12-10s12 3 12 10",
    lien: null,
  },
] as const;

const OPTIONS_NIVEAU = NIVEAUX.map((texte, i) => ({ valeur: i as Niveau, texte }));

export function Accueil() {
  const [choisi, setChoisi] = useState(0);
  const reglages = useReglages();
  const monte = useMonte();
  const jeu = JEUX_ACCUEIL[choisi];
  const sombre = monte && document.documentElement.dataset.theme === "sombre";

  return (
    <div className={`accueil accueil-${jeu.id}`}>
      <div className="scene">
        {jeu.id === "quiz" && (
          <>
            <div className="fetes"><Creche /></div>
            <div className="annee"><Arche /></div>
          </>
        )}
        {jeu.id === "mots" && <Tablette />}
        {jeu.id === "qui" && <Berger />}
      </div>
      <Guirlande />

      <header className="accueil-tete">
        <div className="marque"><Logo taille={52} /><span>{SITE.nom}</span></div>
        <div className="voeux fetes">{SITE.voeux}</div>
        <div className="outils">
          <button
            type="button" className="rond" aria-label={reglages.son ? "Couper le son" : "Activer le son"}
            onClick={() => changerReglages({ son: !reglages.son })}
          >
            <Icone nom={reglages.son ? "son" : "muet"} />
          </button>
          <button
            type="button" className="rond" aria-label={sombre ? "Passer en mode clair" : "Passer en mode sombre"}
            onClick={() => changerReglages({ theme: sombre ? "clair" : "sombre" })}
          >
            <Icone nom={sombre ? "soleil" : "lune"} />
          </button>
          <Link href="/reglages" className="rond" aria-label="Réglages"><Icone nom="curseurs" /></Link>
        </div>
      </header>

      <main className="accueil-corps">
        <nav className="liste" aria-label="Choisir un jeu">
          {JEUX_ACCUEIL.map((j, i) => (
            <button key={j.id} type="button" className="jeu" aria-pressed={i === choisi} onClick={() => setChoisi(i)}>
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={j.icone} />
              </svg>
              <span>{j.nom}</span>
            </button>
          ))}
          <Link className="jeu tous" href="/jeux">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
              <path d="M6 3h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM21 3h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM6 18h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3zM21 18h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3z" />
            </svg>
            <span>Tous les jeux</span>
          </Link>
        </nav>

        <section className="detail" aria-live="polite">
          <div>
            <h1>{jeu.nom}</h1>
            <p>{jeu.texte}</p>
          </div>
          {jeu.lien ? (
            <>
              <Choix
                nom="Niveau" options={OPTIONS_NIVEAU} valeur={monte ? reglages.niveau : undefined}
                onChange={(niveau) => changerReglages({ niveau })}
              />
              <Link className="jouer" href={jeu.lien}>
                <svg width="26" height="28" viewBox="0 0 26 28" aria-hidden="true">
                  <path d="M4 3L23 14 4 25Z" fill="#fff" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
                </svg>
                Jouer
              </Link>
            </>
          ) : (
            <div className="bientot">Bientôt</div>
          )}
        </section>
      </main>

      <footer className="accueil-pied">
        <div className="communaute">
          {SITE.communaute.logo && (
            <Image src={SITE.communaute.logo} alt={`Logo de la ${SITE.communaute.nom}`} width={60} height={60} />
          )}
          <div>Pour la communauté<br /><strong>{SITE.communaute.nom}</strong></div>
        </div>
        <div className="signature">
          <Signature />
          <Link href="/don"><Icone nom="tasse" taille={22} />Offrir un café</Link>
        </div>
      </footer>
    </div>
  );
}
