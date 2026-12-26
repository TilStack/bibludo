"use client";

import { useEffect, useRef, useState } from "react";
import questionsJson from "@/content/quiz.json";
import {
  NIVEAUX, type Niveau, pointsQuestion, type Question,
  reponsesRetirees, scoreMaximum, tirerPartie,
} from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { EnTete } from "./EnTete";
import { Points } from "./Points";
import { Resultat } from "./Resultat";

const QUESTIONS = questionsJson as Question[];

export function Quiz() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) {
    return (
      <div className="page page-quiz">
        <EnTete titre="Quiz biblique" retour="/jeux" />
        <main className="contenu"><h1 className="question">Préparation des questions…</h1></main>
      </div>
    );
  }
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [partie] = useState(() => tirerPartie(QUESTIONS, niveau, dejaVus("quiz")));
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
  const maximum = scoreMaximum(partie);
  const bonnes = resultats.filter(Boolean).length;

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
    marquerVu("quiz", question.id);
    if (exact) sonJuste();
    else sonFaux();
  }

  function continuer() {
    if (derniere) {
      setRecord(enregistrerScore("quiz", niveau, points));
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
      <EnTete titre="Quiz biblique" retour="/jeux"><Points valeur={points} /></EnTete>
      <main className="contenu">
        {fini ? (
          <Resultat titreRef={titreRef} points={points} maximum={maximum} record={record} rejouer={rejouer}>
            {bonnes} {bonnes > 1 ? "bonnes réponses" : "bonne réponse"} sur 10, niveau {NIVEAUX[niveau].toLowerCase()}.{" "}
            {points >= 0.8 * maximum ? "Très solide, même sur les questions difficiles." : "Les questions difficiles rapportent trois fois plus que les faciles."}
          </Resultat>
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
            <h1 key={question.id} className="question" ref={titreRef} tabIndex={-1}>{typo(question.question)}</h1>
            <div key={`reponses-${question.id}`} className="reponses">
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
                  <h2>{juste ? `Exact, +\u00a0${valeur} points` : `Raté, c'était${"\u00a0"}: ${question.bonne}`}</h2>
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
