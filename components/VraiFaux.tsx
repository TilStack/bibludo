"use client";

import { useEffect, useRef, useState } from "react";
import affirmationsJson from "@/content/vrai-faux.json";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { type Affirmation, pointsSerie, SCORE_MAXIMUM, tirerAffirmations } from "@/lib/vrai-faux";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const AFFIRMATIONS = affirmationsJson as Affirmation[];
const PAGE = {
  id: "vrai",
  titre: "Vrai ou faux",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export function VraiFaux() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">Préparation des affirmations…</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [partie] = useState(() => tirerAffirmations(AFFIRMATIONS, niveau, dejaVus("vrai-faux")));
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
          {bonnes} {bonnes > 1 ? "bonnes réponses" : "bonne réponse"} sur {partie.length}, niveau {NIVEAUX[niveau].toLowerCase()}.{" "}
          Plus tu enchaînes les bonnes réponses, plus chacune rapporte.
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
          <span>Affirmation {index + 1} sur {partie.length}</span>
          <strong>{repondu ? NIVEAUX[affirmation.niveau - 1] : `${pointsSerie(serie + 1)} points en jeu`}</strong>
        </div>
      </div>
      <div className="vrai-pile">
        <h1 key={affirmation.id} className="vrai-carte" ref={titreRef} tabIndex={-1}>{typo(affirmation.affirmation)}</h1>
      </div>
      {repondu ? (
        <div role="status" className="verdict">
          <div>
            <h2>
              {juste ? `Bien vu, c'est ${affirmation.vrai ? "vrai" : "faux"}, +\u00a0${pointsSerie(serie)} points` : `Raté, c'est ${affirmation.vrai ? "vrai" : "faux"}`}
            </h2>
            <p>{typo(affirmation.explication)} <strong>{typo(affirmation.reference)}</strong></p>
          </div>
          <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
            {derniere ? "Mon résultat" : "Suivant"}
          </button>
        </div>
      ) : (
        <div className="vrai-choix">
          <button type="button" data-reponse="vrai" onClick={() => repondre(true)}>
            <svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" /></svg>
            Vrai
          </button>
          <button type="button" data-reponse="faux" onClick={() => repondre(false)}>
            <svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
            Faux
          </button>
        </div>
      )}
    </PageJeu>
  );
}
