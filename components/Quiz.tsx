"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import questionsJson from "@/content/quiz.json";
import {
  etoiles, NIVEAUX, type Niveau, pointsQuestion, type Question,
  reponsesRetirees, scoreMaximum, tirerPartie,
} from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore, marquerVue, questionsVues } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { EnTete } from "./EnTete";

const QUESTIONS = questionsJson as Question[];

/** Garde le point d'interrogation sur la même ligne que le dernier mot. */
const typo = (texte: string) => texte.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

export function Quiz() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) {
    return (
      <div className="page page-quiz">
        <EnTete titre="Quiz biblique" />
        <main className="contenu"><h1 className="question">Préparation des questions…</h1></main>
      </div>
    );
  }
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [partie] = useState(() => tirerPartie(QUESTIONS, niveau, questionsVues()));
  const [index, setIndex] = useState(0);
  const [points, setPoints] = useState(0);
  const [choix, setChoix] = useState<string | null>(null);
  const [retirees, setRetirees] = useState<string[]>([]);
  const [jokerPris, setJokerPris] = useState(false);
  const [resultats, setResultats] = useState<boolean[]>([]);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suivantRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  const question = partie[index];
  const valeur = pointsQuestion(question.niveau, retirees.length > 0);
  const repondu = choix !== null;
  const juste = choix === question.bonne;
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

  function repondre(reponse: string) {
    const exact = reponse === question.bonne;
    setChoix(reponse);
    setResultats([...resultats, exact]);
    if (exact) setPoints(points + valeur);
    marquerVue(question.id);
    if (exact) sonJuste();
    else sonFaux();
  }

  function continuer() {
    if (derniere) {
      setRecord(enregistrerScore(niveau, points));
      sonFin();
      return;
    }
    setIndex(index + 1);
    setChoix(null);
    setRetirees([]);
  }

  return (
    <div className="page page-quiz">
      <svg className="vagues" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 60Q180 0 360 50T720 50T1080 50T1440 40V170H0Z" />
        <path d="M0 105Q90 80 180 105T360 105T540 105T720 105T900 105T1080 105T1260 105T1440 105V170H0Z" />
      </svg>
      <EnTete titre="Quiz biblique"><div className="points">{points} pts</div></EnTete>
      <main className="contenu">
        {fini ? (
          <Resultat
            titreRef={titreRef} points={points} maximum={scoreMaximum(partie)} record={record}
            bonnes={resultats.filter(Boolean).length} niveau={niveau} rejouer={rejouer}
          />
        ) : (
          <>
            <div>
              <div className="barres" aria-hidden="true">
                {partie.map((q, i) => (
                  <div
                    key={q.id}
                    data-etat={i < resultats.length ? (resultats[i] ? "juste" : "faux") : i === index ? "encours" : "avenir"}
                  />
                ))}
              </div>
              <div className="progression">
                <span>Question {index + 1} sur {partie.length}</span>
                <strong>{NIVEAUX[question.niveau - 1]}, {valeur} points</strong>
              </div>
            </div>
            <h1 className="question" ref={titreRef} tabIndex={-1}>{typo(question.question)}</h1>
            <div className="reponses">
              {question.reponses.map((reponse) => {
                const retiree = retirees.includes(reponse);
                const etat = repondu && reponse === question.bonne ? "juste"
                  : reponse === choix ? "faux" : retiree ? "retiree" : undefined;
                return (
                  <button key={reponse} type="button" data-etat={etat} disabled={repondu || retiree} onClick={() => repondre(reponse)}>
                    <span>{reponse}</span>
                    <small>{etat === "juste" ? "Bonne réponse" : etat === "faux" ? "Ton choix" : etat === "retiree" ? "Éliminée" : ""}</small>
                  </button>
                );
              })}
            </div>
            {repondu ? (
              <div role="status" className="verdict">
                <div>
                  <h2>{juste ? `Exact, + ${valeur} points` : `Raté, c'était${"\u00a0"}: ${question.bonne}`}</h2>
                  <p>{typo(question.explication)} <strong>{typo(question.reference)}</strong></p>
                </div>
                <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
                  {derniere ? "Mon résultat" : "Suivant"}
                </button>
              </div>
            ) : (
              <div>
                <button
                  type="button" className="bouton bouton-clair" disabled={jokerPris}
                  onClick={() => { setJokerPris(true); setRetirees(reponsesRetirees(question)); }}
                >
                  {jokerPris ? "Joker déjà utilisé" : "Joker\u00a0: retirer deux réponses, points divisés par deux"}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

interface ResultatProps {
  titreRef: React.RefObject<HTMLHeadingElement | null>;
  points: number;
  maximum: number;
  record: number;
  bonnes: number;
  niveau: Niveau;
  rejouer: () => void;
}

function Resultat({ titreRef, points, maximum, record, bonnes, niveau, rejouer }: ResultatProps) {
  const n = etoiles(points, maximum);
  const battu = points > record;
  return (
    <section className="resultat">
      <svg width="264" height="88" viewBox="0 0 264 88" role="img" aria-label={`${n} ${n > 1 ? "étoiles" : "étoile"} sur 3`}>
        {[
          "M44 8l11 23 25 3-18 17 5 25-23-12-23 12 5-25L8 34l25-3z",
          "M132 4l12 25 27 3-20 19 5 27-24-13-24 13 5-27-20-19 27-3z",
          "M220 8l11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3z",
        ].map((d, i) => <path key={d} d={d} className={i < n ? "etoile pleine" : "etoile"} />)}
      </svg>
      <h1 ref={titreRef} tabIndex={-1}>{points} points sur {maximum}</h1>
      <p>
        {bonnes} {bonnes > 1 ? "bonnes réponses" : "bonne réponse"} sur 10, niveau {NIVEAUX[niveau].toLowerCase()}.{" "}
        {n === 3 ? "Très solide, même sur les questions difficiles." : "Les questions difficiles rapportent trois fois plus que les faciles."}
      </p>
      {(battu || record > 0) && (
        <p><strong>{battu ? (record > 0 ? `Nouveau record ! L'ancien était de ${record} points.` : "C'est ton premier record à ce niveau.") : `Ton record à ce niveau : ${record} points.`}</strong></p>
      )}
      <div className="actions">
        <button type="button" className="bouton bouton-rouge" onClick={rejouer}>Rejouer</button>
        <Link href="/jeux" className="bouton bouton-doux">Tous les jeux</Link>
      </div>
    </section>
  );
}
