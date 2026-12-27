"use client";

import { useEffect, useRef, useState } from "react";
import {
  type Niveau, pointsQuestion, type Question,
  reponsesRetirees, scoreMaximum, tirerPartie,
} from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { EnTete } from "./EnTete";
import { useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";
import { Phrases } from "./Phrases";
import { Points } from "./Points";
import { Resultat } from "./Resultat";

export function Quiz({ questions }: { questions: Question[] }) {
  const t = useTextes().quiz;
  const monte = useMonte();
  const titre = useTextes().jeux.quiz.nom;
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) {
    return (
      <div className="page page-quiz">
        <EnTete titre={titre} retour="/jeux" />
        <main className="contenu"><h1 className="question">{t.attente}</h1></main>
      </div>
    );
  }
  return <Partie key={numero} questions={questions} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ questions, niveau, rejouer }: { questions: Question[]; niveau: Niveau; rejouer: () => void }) {
  const { quiz: t, partie: commun, agneau, jeux, niveaux, auNiveau, ponctuation } = useTextes();
  const [partie] = useState(() => tirerPartie(questions, niveau, dejaVus("quiz")));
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
      <EnTete titre={jeux.quiz.nom} retour="/jeux"><Points valeur={points} /></EnTete>
      <main className="contenu">
        {fini ? (
          <Resultat titreRef={titreRef} points={points} maximum={maximum} record={record} rejouer={rejouer}>
            {t.fin(bonnes, partie.length)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}
            {points >= 0.8 * maximum ? t.solide : t.conseil}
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
                <span>{t.rang(index + 1, partie.length)}</span>
                <strong>{niveaux[question.niveau - 1]}{ponctuation.virgule}{commun.points(valeur)}</strong>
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
                    <small>{etat === "juste" ? t.bonne : etat === "faux" ? t.tonChoix : etat === "retiree" ? t.eliminee : ""}</small>
                  </button>
                );
              })}
            </div>
            {repondu ? (
              <div role="status" className="verdict">
                <Mascotte pose={juste ? "joie" : "encourager"} />
                <div>
                  <h2>{juste ? t.exact(valeur) : t.rate(question.bonne)}</h2>
                  <p>{typo(question.explication)} <strong>{typo(question.reference)}</strong></p>
                </div>
                <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
                  {derniere ? commun.resultat : commun.suivant}
                </button>
              </div>
            ) : (
              <div className="quiz-aide">
                <button
                  type="button" className="bouton bouton-clair" disabled={jokerPris}
                  onClick={() => { setJokerPris(true); setRetirees(reponsesRetirees(question)); }}
                >
                  {jokerPris ? t.jokerPris : t.joker}
                </button>
                <div className="quiz-agneau">
                  <Phrases phrases={jokerPris ? agneau.quiz : [...agneau.quiz, agneau.joker]} depart={index} />
                  <Mascotte pose="reflechir" />
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
