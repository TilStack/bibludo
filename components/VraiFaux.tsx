"use client";

import { useEffect, useRef, useState } from "react";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { type Affirmation, pointsSerie, SCORE_MAXIMUM, tirerAffirmations } from "@/lib/vrai-faux";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "vrai",
  jeu: "vrai-faux",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export function VraiFaux({ affirmations }: { affirmations: Affirmation[] }) {
  const t = useTextes().vraiFaux;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} affirmations={affirmations} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ affirmations, niveau, rejouer }: { affirmations: Affirmation[]; niveau: Niveau; rejouer: () => void }) {
  const { vraiFaux: t, partie: commun, niveaux, auNiveau, ponctuation } = useTextes();
  const [partie] = useState(() => tirerAffirmations(affirmations, niveau, dejaVus("vrai-faux")));
  const [index, setIndex] = useState(0);
  const [resultats, setResultats] = useState<boolean[]>([]);
  const [serie, setSerie] = useState(0);
  const [points, setPoints] = useState(0);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suivantRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  const affirmation = partie[index];
  const repondu = resultats.length > index;
  const juste = resultats[index];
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

  function repondre(reponse: boolean) {
    const exact = reponse === affirmation.vrai;
    setResultats([...resultats, exact]);
    marquerVu("vrai-faux", affirmation.id);
    if (exact) {
      setSerie(serie + 1);
      setPoints(points + pointsSerie(serie + 1));
      sonJuste();
    } else {
      setSerie(0);
      sonFaux();
    }
  }

  function continuer() {
    if (!derniere) return setIndex(index + 1);
    setRecord(enregistrerScore("vrai-faux", niveau, points));
    sonFin();
  }

  if (fini) {
    const bonnes = resultats.filter(Boolean).length;
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {t.fin(bonnes, partie.length)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{t.conseil}
        </Resultat>
      </PageJeu>
    );
  }

  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <div className="barres" aria-hidden="true">
          {partie.map((a, i) => (
            <div key={a.id} data-etat={i < resultats.length ? (resultats[i] ? "juste" : "faux") : i === index ? "encours" : "avenir"} />
          ))}
        </div>
        <div className="progression">
          <span>{t.rang(index + 1, partie.length)}</span>
          <strong>{repondu ? niveaux[affirmation.niveau - 1] : commun.enJeu(pointsSerie(serie + 1))}</strong>
        </div>
      </div>
      <div className="vrai-pile">
        <h1 key={affirmation.id} className="vrai-carte" ref={titreRef} tabIndex={-1}>{typo(affirmation.affirmation)}</h1>
      </div>
      {repondu ? (
        <div role="status" className="verdict">
          <div>
            <h2>
              {juste ? t.juste(affirmation.vrai, pointsSerie(serie)) : t.rate(affirmation.vrai)}
            </h2>
            <p>{typo(affirmation.explication)} <strong>{typo(affirmation.reference)}</strong></p>
          </div>
          <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
            {derniere ? commun.resultat : commun.suivant}
          </button>
        </div>
      ) : (
        <div className="vrai-choix">
          <button type="button" data-reponse="vrai" onClick={() => repondre(true)}>
            <svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" /></svg>
            {t.vrai}
          </button>
          <button type="button" data-reponse="faux" onClick={() => repondre(false)}>
            <svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
            {t.faux}
          </button>
        </div>
      )}
    </PageJeu>
  );
}
