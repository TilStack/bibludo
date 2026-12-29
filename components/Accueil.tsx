"use client";

import Image from "next/image";
import { useState } from "react";
import { decorDe } from "@/lib/jeux";
import { useSorti } from "@/lib/sortie";
import { melanger, type Niveau } from "@/lib/quiz";
import { changerReglages, decorActif, useMonte, useReglages } from "@/lib/reglages";
import { DON, SITE } from "@/lib/site";
import { Choix } from "./Choix";
import { Arche } from "./decors/Arche";
import { Berger } from "./decors/Berger";
import { Creche } from "./decors/Creche";
import { Tablette } from "./decors/Tablette";
import { Guirlande } from "./Guirlande";
import { Icone, Logo } from "./Icones";
import { Lien, useLangue, useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";
import { Phrases } from "./Phrases";
import { Signature } from "./Signature";

/**
 * Le premier de la liste est choisi à l'ouverture. `nouveau` l'annonce : étiquette, et première phrase de l'agneau.
 * Avant sa date de sortie, on annonce cette date, et on ne peut pas encore y jouer.
 */
const JEUX_ACCUEIL = [
  {
    id: "pelerin",
    jeu: "pelerin",
    icone: "M13 4.500a3.500 3.500 0 1 1 0 7 3.500 3.500 0 0 1 0-7M12 14l-2 7-4 8M10 21l6 3 1 6M12 15l7 4M23 11v19M4 13h5v7H4z",
    lien: "/jeux/pelerin",
    nouveau: true,
  },
  {
    id: "quiz",
    jeu: "quiz",
    icone: "M11 11a5 5 0 1 1 7 4.6c-1.6.7-2 1.6-2 3.4M16 24v.1M16 2.5a13.5 13.5 0 1 1 0 27 13.5 13.5 0 0 1 0-27",
    lien: "/jeux/quiz",
    nouveau: false,
  },
  {
    id: "mots",
    jeu: "mots-meles",
    icone: "M4 4h24v24H4zM12 4v24M20 4v24M4 12h24M4 20h24",
    lien: "/jeux/mots-meles",
    nouveau: false,
  },
  {
    id: "qui",
    jeu: "qui-suis-je",
    icone: "M16 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12M4 29c0-7 5-10 12-10s12 3 12 10",
    lien: "/jeux/qui-suis-je",
    nouveau: false,
  },
] as const;

/** Les vœux d'abord, pendant les fêtes, puis la nouveauté, et les autres phrases dans un ordre différent à chaque visite. */
function PhrasesAccueil({ fetes }: { fetes: boolean }) {
  const { agneau, site } = useTextes();
  const sorti = useSorti(JEUX_ACCUEIL[0].jeu);
  const [autres] = useState(() => melanger(agneau.accueil));
  const phrases = [sorti ? agneau.nouveaute : agneau.annonce, ...autres];
  return <Phrases className="bulle-accueil" phrases={fetes ? [site.voeux, ...phrases] : phrases} />;
}

export function Accueil() {
  const [choisi, setChoisi] = useState(0);
  const reglages = useReglages();
  const monte = useMonte();
  const langue = useLangue();
  const t = useTextes();
  const jeu = JEUX_ACCUEIL[choisi];
  const { nom, texte } = t.jeux[jeu.jeu];
  const annonceSortie = useSorti(JEUX_ACCUEIL[0].jeu);
  const etiquette = annonceSortie === false ? t.catalogue.bientot : t.catalogue.nouveau;
  const sorti = jeu.nouveau ? annonceSortie : true;
  const sombre = monte && document.documentElement.dataset.theme === "sombre";

  return (
    <div className={`accueil accueil-${jeu.id}`}>
      <h1 className="invisible">{t.pages.accueil.titre}</h1>
      <div className="scene">
        {jeu.id === "pelerin" && <Image src={decorDe("pelerin", langue)} alt={t.decors.pelerin} width={1440} height={810} unoptimized loading="eager" />}
        {jeu.id === "quiz" && (
          <>
            <div className="fetes"><Creche /></div>
            <div className="annee"><Arche /></div>
          </>
        )}
        {jeu.id === "mots" && <Tablette />}
        {jeu.id === "qui" && <Berger />}
        <Mascotte pose="saluer" className="mascotte-accueil" />
        {/* L'ordre est aléatoire : la bulle n'existe que dans le navigateur. */}
        {monte && <PhrasesAccueil fetes={decorActif(reglages)} />}
      </div>
      <Guirlande />

      <header className="accueil-tete">
        <div className="marque"><Logo taille={52} /><span>{SITE.nom}</span></div>
        <div className="voeux fetes">{t.site.voeux}</div>
        <div className="outils">
          <button
            type="button" className="rond" aria-label={reglages.son ? t.accueil.couperSon : t.accueil.activerSon}
            onClick={() => changerReglages({ son: !reglages.son })}
          >
            <Icone nom={reglages.son ? "son" : "muet"} />
          </button>
          <button
            type="button" className="rond" aria-label={sombre ? t.accueil.modeClair : t.accueil.modeSombre}
            onClick={() => changerReglages({ theme: sombre ? "clair" : "sombre" })}
          >
            <Icone nom={sombre ? "soleil" : "lune"} />
          </button>
          {DON && <Lien href="/don" className="rond rond-cafe" aria-label={t.site.cafe}><Icone nom="tasse" /></Lien>}
          <Lien href="/reglages#langue" className="rond rond-langue" aria-label={t.site.changerLangue}>{langue.toUpperCase()}</Lien>
          <Lien href="/reglages" className="rond" aria-label={t.site.reglages}><Icone nom="curseurs" /></Lien>
        </div>
      </header>

      <main className="accueil-corps">
        <nav className="liste" aria-label={t.accueil.choisir}>
          {JEUX_ACCUEIL.map((j, i) => (
            <button key={j.id} type="button" className="jeu" aria-pressed={i === choisi} onClick={() => setChoisi(i)}>
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={j.icone} />
              </svg>
              <span>{t.jeux[j.jeu].nom}</span>
              {j.nouveau && <small className="etiquette" data-attente={annonceSortie === null || undefined}>{etiquette}</small>}
            </button>
          ))}
          <Lien className="jeu tous" href="/jeux">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">
              <path d="M6 3h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM21 3h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM6 18h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3zM21 18h5a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-5a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3z" />
            </svg>
            <span>{t.site.tousLesJeux}</span>
          </Lien>
        </nav>

        <section className="detail" aria-live="polite">
          <div key={jeu.id}>
            {jeu.nouveau && <span className="etiquette" data-attente={annonceSortie === null || undefined}>{etiquette}</span>}
            <h2>{nom}</h2>
            <p>{texte}</p>
          </div>
          <Choix
            nom={t.site.niveau} options={t.niveaux.map((niveau, i) => ({ valeur: i as Niveau, texte: niveau }))} valeur={monte ? reglages.niveau : undefined}
            onChange={(niveau) => changerReglages({ niveau })}
          />
          {sorti === false ? <p className="sortie">{t.catalogue.disponible}</p> : (
            <Lien className="jouer" href={jeu.lien} data-attente={sorti === null || undefined}>
              <svg width="26" height="28" viewBox="0 0 26 28" aria-hidden="true">
                <path d="M4 3L23 14 4 25Z" fill="#fff" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
              </svg>
              {t.site.jouer}
            </Lien>
          )}
        </section>
      </main>

      <footer className="accueil-pied">
        <div className="communaute">
          {SITE.communaute.logo && (
            <Image src={SITE.communaute.logo} alt={t.accueil.logo(SITE.communaute.nom)} width={60} height={60} />
          )}
          <div>{t.accueil.communaute}<br /><strong>{SITE.communaute.nom}</strong></div>
        </div>
        <div className="signature">
          <Signature />
          {DON && <Lien href="/don"><Icone nom="tasse" taille={22} />{t.site.cafe}</Lien>}
        </div>
      </footer>
    </div>
  );
}
