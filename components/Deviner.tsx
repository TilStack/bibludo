"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { type Carte, compter, DUREE, equipeDe, gagnante, type Geste, MANCHES, melangerCartes } from "@/lib/deviner";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste, sonTic } from "@/lib/son";
import { Lien, useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";
import { PageJeu } from "./PageJeu";
import { Confettis } from "./Resultat";

const PAGE = {
  id: "deviner",
  jeu: "deviner",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

/** Les dernières secondes s'entendent. */
const ALERTE = 10;

export function Deviner({ cartes }: { cartes: Carte[] }) {
  const t = useTextes().deviner;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} cartes={cartes} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ cartes, niveau, rejouer }: { cartes: Carte[]; niveau: Niveau; rejouer: () => void }) {
  const { deviner: t, site } = useTextes();
  const [paquet] = useState(() => melangerCartes(cartes, niveau, dejaVus("deviner")));
  const [rang, setRang] = useState(0);
  const [manche, setManche] = useState(0);
  const [scores, setScores] = useState([0, 0]);
  /** Mots trouvés pendant la manche en cours ou qui vient de finir. */
  const [trouves, setTrouves] = useState(0);
  const [reste, setReste] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const premierAffichage = useRef(true);

  const equipe = equipeDe(manche);
  const enJeu = reste !== null;
  const fini = manche >= MANCHES;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    titreRef.current?.focus({ preventScroll: true });
    scrollTo({ top: 0 });
  }, [enJeu, manche]);

  function carteSuivante() {
    marquerVu("deviner", paquet[rang].id);
    setRang((rang + 1) % paquet.length);
  }

  const seconde = useEffectEvent((restantes: number) => {
    if (restantes === reste) return;
    if (restantes > 0) {
      setReste(restantes);
      if (restantes <= ALERTE) sonTic();
      return;
    }
    setReste(null);
    setManche(manche + 1);
    carteSuivante();
    sonFin();
  });

  // L'heure de fin fait foi : le temps passe aussi quand l'onglet est ralenti.
  useEffect(() => {
    if (!enJeu) return;
    const fin = Date.now() + DUREE * 1000;
    const horloge = setInterval(() => seconde(Math.max(0, Math.ceil((fin - Date.now()) / 1000))), 200);
    // Personne ne touche l'écran pendant que l'équipe cherche : il ne doit pas s'éteindre.
    const veille = navigator.wakeLock?.request("screen").catch(() => null);
    return () => {
      clearInterval(horloge);
      void veille?.then((verrou) => verrou?.release());
    };
  }, [enJeu]);

  function lancer() {
    setTrouves(0);
    setReste(DUREE);
  }

  function repondre(geste: Geste) {
    setScores(compter(scores, equipe, geste));
    if (geste === "trouve") {
      setTrouves(trouves + 1);
      sonJuste();
    } else if (geste === "interdit") sonFaux();
    carteSuivante();
  }

  const tableau = (actif: number | null) => (
    <div className="deviner-scores">
      {t.equipes.map((nom, i) => (
        <div key={nom} data-actif={i === actif || undefined}>
          <span>{nom}</span>
          <strong>{scores[i]}</strong>
        </div>
      ))}
    </div>
  );

  if (fini) {
    const equipeGagnante = gagnante(scores);
    return (
      <PageJeu {...PAGE}>
        <section className="resultat">
          <Confettis />
          <Mascotte pose="joie" />
          <h1 ref={titreRef} tabIndex={-1}>{equipeGagnante === null ? t.egalite : t.gagne(t.equipes[equipeGagnante])}</h1>
          {tableau(equipeGagnante)}
          <div className="actions">
            <button type="button" className="bouton bouton-rouge" onClick={rejouer}>{t.revanche}</button>
            <Lien href="/jeux" className="bouton bouton-doux">{site.tousLesJeux}</Lien>
          </div>
        </section>
      </PageJeu>
    );
  }

  if (!enJeu) {
    return (
      <PageJeu {...PAGE}>
        <section className="resultat">
          <div>{t.manche(manche + 1, MANCHES)}</div>
          <h1 ref={titreRef} tabIndex={-1}>{t.passer(t.equipes[equipe])}</h1>
          <p>{manche === 0 ? t.regles : t.bilan(t.equipes[equipeDe(manche - 1)], trouves)}</p>
          {tableau(equipe)}
          <button type="button" className="bouton bouton-rouge" onClick={lancer}>{t.lancer}</button>
        </section>
      </PageJeu>
    );
  }

  const carte = paquet[rang];
  return (
    <PageJeu {...PAGE}>
      <div className="deviner-duo">
        <section className="deviner-carte" key={carte.id}>
          <h1 ref={titreRef} tabIndex={-1}>{carte.mot}</h1>
          <h2>{t.sansDire}</h2>
          <ul>{carte.interdits.map((mot) => <li key={mot}>{mot}</li>)}</ul>
        </section>
        <div className="deviner-cote">
          <div className="deviner-tour" data-alerte={reste <= ALERTE || undefined}>
            <div>
              <strong>{t.auTour(t.equipes[equipe])}</strong>
              <div>{t.equipes.map((nom, i) => <span key={nom}>{t.score(nom, scores[i])}</span>)}</div>
            </div>
            <div role="timer" aria-label={t.temps(reste)}>{reste}</div>
            <div className="deviner-temps" aria-hidden="true"><span style={{ width: `${(reste / DUREE) * 100}%` }} /></div>
          </div>
          <button type="button" className="deviner-trouve" onClick={() => repondre("trouve")}>{t.trouve}</button>
          <div className="deviner-autres">
            <button type="button" onClick={() => repondre("passe")}>{t.suivant}</button>
            <button type="button" data-geste="interdit" onClick={() => repondre("interdit")}>{t.interdit}</button>
          </div>
        </div>
      </div>
    </PageJeu>
  );
}
