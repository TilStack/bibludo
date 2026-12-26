"use client";

import { useEffect, useRef, useState } from "react";
import { clePortrait } from "@/lib/portraits";
import { type Niveau, type Palier, POINTS, scoreMaximum, tirerPartie } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { Portrait } from "./decors/Portrait";
import { useLangue, useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

export interface Parole {
  id: string;
  niveau: Palier;
  parole: string;
  /** Où et quand la parole est dite, sans nommer personne. */
  contexte: string;
  bonne: string;
  mauvaises: string[];
  explication: string;
  reference: string;
}

const PAGE = {
  id: "dit",
  jeu: "qui-a-dit",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export function QuiADit({ paroles }: { paroles: Parole[] }) {
  const t = useTextes().quiADit;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} paroles={paroles} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ paroles, niveau, rejouer }: { paroles: Parole[]; niveau: Niveau; rejouer: () => void }) {
  const { quiADit: t, partie: commun, citer, niveaux, auNiveau, ponctuation } = useTextes();
  const langue = useLangue();
  const [partie] = useState(() => tirerPartie(paroles, niveau, dejaVus("qui-a-dit")));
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
          {t.fin(bonnes, partie.length)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}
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
          <span>{t.rang(index + 1, partie.length)}</span>
          <strong>{niveaux[parole.niveau - 1]}{ponctuation.virgule}{commun.points(POINTS[parole.niveau])}</strong>
        </div>
      </div>
      <div key={parole.id} className="bulle">
        <h1 ref={titreRef} tabIndex={-1} data-longue={parole.parole.length > 75 || undefined}>{typo(citer(parole.parole))}</h1>
        <p>{typo(parole.contexte)}</p>
      </div>
      <div key={index} className="tetes">
        {parole.reponses.map((nom) => (
          <button key={nom} type="button" disabled={repondu} data-etat={etat(nom)} onClick={() => repondre(nom)}>
            <span className="tete"><Portrait nom={clePortrait(nom, langue)} /></span>
            <span className="tete-nom">{nom}</span>
          </button>
        ))}
      </div>
      {repondu && (
        <div role="status" className="verdict">
          <div>
            <h2>{juste ? t.exact(parole.bonne, POINTS[parole.niveau]) : t.rate(parole.bonne)}</h2>
            <p>{typo(parole.explication)} <strong>{parole.reference}</strong></p>
          </div>
          <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
            {derniere ? commun.resultat : commun.suivant}
          </button>
        </div>
      )}
    </PageJeu>
  );
}
