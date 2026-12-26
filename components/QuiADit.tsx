"use client";

import { useEffect, useRef, useState } from "react";
import parolesJson from "@/content/paroles.json";
import { NIVEAUX, type Niveau, type Palier, POINTS, scoreMaximum, tirerPartie } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { Portrait } from "./decors/Portrait";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

interface Parole {
  id: string;
  niveau: Palier;
  parole: string;
  contexte: string;
  bonne: string;
  mauvaises: string[];
  explication: string;
  reference: string;
}

const PAROLES = parolesJson as Parole[];
const PAGE = {
  id: "dit",
  titre: "Qui a dit ça\u00a0?",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export function QuiADit() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">Les personnages arrivent…</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [partie] = useState(() => tirerPartie(PAROLES, niveau, dejaVus("qui-a-dit")));
  const [index, setIndex] = useState(0);
  const [choix, setChoix] = useState<string | null>(null);
  const [resultats, setResultats] = useState<boolean[]>([]);
  const [points, setPoints] = useState(0);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suivantRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  const parole = partie[index];
  const repondu = choix !== null;
  const juste = choix === parole.bonne;
  const derniere = index === partie.length - 1;
  const fini = record !== null;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    if (repondu && !fini) suivantRef.current?.focus();
    else {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    }
  }, [index, repondu, fini]);

  function repondre(nom: string) {
    const exact = nom === parole.bonne;
    setChoix(nom);
    setResultats([...resultats, exact]);
    marquerVu("qui-a-dit", parole.id);
    if (exact) {
      setPoints(points + POINTS[parole.niveau]);
      sonJuste();
    } else sonFaux();
  }

  function continuer() {
    if (derniere) {
      setRecord(enregistrerScore("qui-a-dit", niveau, points));
      return sonFin();
    }
    setIndex(index + 1);
    setChoix(null);
  }

  function etat(nom: string) {
    if (!repondu) return undefined;
    if (nom === parole.bonne) return "juste";
    return nom === choix ? "faux" : "autre";
  }

  if (fini) {
    const bonnes = resultats.filter(Boolean).length;
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={scoreMaximum(partie)} record={record} rejouer={rejouer}>
          {bonnes} {bonnes > 1 ? "paroles rendues" : "parole rendue"} à la bonne personne sur {partie.length}, niveau {NIVEAUX[niveau].toLowerCase()}.
        </Resultat>
      </PageJeu>
    );
  }

  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <div className="barres" aria-hidden="true">
          {partie.map((p, i) => (
            <div key={p.id} data-etat={i < resultats.length ? (resultats[i] ? "juste" : "faux") : i === index ? "encours" : "avenir"} />
          ))}
        </div>
        <div className="progression">
          <span>Parole {index + 1} sur {partie.length}</span>
          <strong>{NIVEAUX[parole.niveau - 1]}, {POINTS[parole.niveau]} points</strong>
        </div>
      </div>
      <div key={parole.id} className="bulle">
        <h1 ref={titreRef} tabIndex={-1} data-longue={parole.parole.length > 75 || undefined}>{typo(`« ${parole.parole} »`)}</h1>
        <p>{typo(parole.contexte)}</p>
      </div>
      <div key={index} className="tetes">
        {parole.reponses.map((nom) => (
          <button key={nom} type="button" disabled={repondu} data-etat={etat(nom)} onClick={() => repondre(nom)}>
            <span className="tete"><Portrait nom={nom} /></span>
            <span className="tete-nom">{nom}</span>
          </button>
        ))}
      </div>
      {repondu && (
        <div role="status" className="verdict">
          <div>
            <h2>{juste ? `Exact, c'est ${parole.bonne}, +\u00a0${POINTS[parole.niveau]} points` : `Non, c'est ${parole.bonne}`}</h2>
            <p>{typo(parole.explication)} <strong>{parole.reference}</strong></p>
          </div>
          <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
            {derniere ? "Mon résultat" : "Suivant"}
          </button>
        </div>
      )}
    </PageJeu>
  );
}
