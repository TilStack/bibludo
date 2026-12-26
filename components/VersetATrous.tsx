"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import versetsJson from "@/content/versets.json";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import {
  decouper, ESSAIS_AVANT_REPONSE, malPlaces, pointsVerset, SCORE_MAXIMUM, solution, tirerVersets, type Verset,
} from "@/lib/versets";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const VERSETS = versetsJson as Verset[];
const PAGE = {
  id: "verset",
  titre: "Verset à trous",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export function VersetATrous() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">On déroule le parchemin…</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

const vides = (texte: string): (string | null)[] => solution(texte).map(() => null);

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [partie] = useState(() => tirerVersets(VERSETS, niveau, dejaVus("verset-a-trous")));
  const [index, setIndex] = useState(0);
  const [reponses, setReponses] = useState(() => vides(partie[0].texte));
  const [erreurs, setErreurs] = useState(0);
  /** Trous mal remplis au dernier essai, tant que le joueur n'a rien changé. */
  const [faux, setFaux] = useState<number[]>([]);
  const [resultats, setResultats] = useState<boolean[]>([]);
  const [points, setPoints] = useState(0);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suivantRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  const verset = partie[index];
  const termine = resultats.length > index;
  const plein = !reponses.includes(null);
  const derniere = index === partie.length - 1;
  const fini = record !== null;
  const montrerFaux = niveau === 0;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    if (termine && !fini) suivantRef.current?.focus();
    else {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    }
  }, [index, termine, fini]);

  function remplir(trou: number, mot: string | null) {
    if (termine || trou < 0) return;
    setReponses(reponses.map((r, i) => (i === trou ? mot : r)));
    setFaux([]);
  }

  /** Un mot libre va dans le premier trou vide. Un mot déjà placé revient dans la réserve. */
  function choisir(mot: string) {
    if (reponses.includes(mot)) remplir(reponses.indexOf(mot), null);
    else remplir(reponses.indexOf(null), mot);
  }

  function terminer(reussi: boolean) {
    setResultats([...resultats, reussi]);
    marquerVu("verset-a-trous", verset.id);
  }

  function valider() {
    if (!plein) return;
    const rates = malPlaces(verset.texte, reponses);
    if (rates.length > 0) {
      setErreurs(erreurs + 1);
      setFaux(rates);
      return sonFaux();
    }
    setPoints(points + pointsVerset(erreurs));
    terminer(true);
    sonJuste();
  }

  function montrerReponse() {
    setReponses(solution(verset.texte));
    setFaux([]);
    terminer(false);
  }

  function continuer() {
    if (derniere) {
      setRecord(enregistrerScore("verset-a-trous", niveau, points));
      return sonFin();
    }
    setIndex(index + 1);
    setReponses(vides(partie[index + 1].texte));
    setErreurs(0);
  }

  if (fini) {
    const reussis = resultats.filter(Boolean).length;
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {reussis} {reussis > 1 ? "versets complétés" : "verset complété"} sur {partie.length}, niveau {NIVEAUX[niveau].toLowerCase()}.{" "}
          Un verset juste du premier coup rapporte le plus de points.
        </Resultat>
      </PageJeu>
    );
  }

  let message = plein ? "Relis bien avant de valider." : "Choisis un mot, il remplit le premier trou libre.";
  if (faux.length > 0) {
    message = `${faux.length > 1 ? `${faux.length} mots sont mal placés` : "Un mot est mal placé"}. Touche un mot du verset pour le retirer.`;
  }

  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <div className="barres" aria-hidden="true">
          {partie.map((v, i) => (
            <div key={v.id} data-etat={i < resultats.length ? (resultats[i] ? "juste" : "faux") : i === index ? "encours" : "avenir"} />
          ))}
        </div>
        <div className="progression">
          <h1 ref={titreRef} tabIndex={-1}>Verset {index + 1} sur {partie.length}</h1>
          <strong>{termine ? NIVEAUX[verset.niveau - 1] : `${pointsVerset(erreurs)} points en jeu`}</strong>
        </div>
      </div>
      <div key={verset.id} className="parchemin">
        <div>
          <p className="verset">
            {decouper(verset.texte).map((ligne, i) => (
              <span key={i} className="verset-ligne">
                {ligne.map(({ avant, trou, apres }, j) => (
                  <Fragment key={j}>
                    {j > 0 && " "}
                    {trou === undefined ? avant : (
                      <span className="verset-mot">
                        {avant}
                        <button
                          type="button" className="trou" aria-disabled={termine || !reponses[trou]}
                          aria-label={reponses[trou] ? (termine ? reponses[trou] : `Retirer ${reponses[trou]}`) : `Trou ${trou + 1}`}
                          data-etat={termine ? "juste" : montrerFaux && faux.includes(trou) ? "faux" : reponses[trou] ? "rempli" : undefined}
                          onClick={() => remplir(trou, null)}
                        >
                          {reponses[trou] ?? "…"}
                        </button>
                        {apres}
                      </span>
                    )}
                  </Fragment>
                ))}
              </span>
            ))}
          </p>
          <p className="verset-reference">{verset.reference}</p>
        </div>
      </div>
      {termine ? (
        <div role="status" className="verdict">
          <div>
            <h2>{resultats[index] ? `Exact, le verset est complet, +\u00a0${pointsVerset(erreurs)} points` : "Voici le verset complet"}</h2>
            <p>{resultats[index] ? "Tu peux le relire une fois pour le retenir." : "Relis-le tranquillement, il reviendra dans une autre partie."}</p>
          </div>
          <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
            {derniere ? "Mon résultat" : "Verset suivant"}
          </button>
        </div>
      ) : (
        <>
          <div className="mots-libres" role="group" aria-label="Mots proposés, certains sont en trop">
            {verset.mots.map((mot) => {
              const place = reponses.includes(mot);
              return (
                <button key={mot} type="button" aria-pressed={place} aria-disabled={plein && !place} onClick={() => choisir(mot)}>{mot}</button>
              );
            })}
          </div>
          <p key={erreurs} role="status" className="verset-message" data-etat={faux.length > 0 ? "faux" : undefined}>{message}</p>
          <div className="actions verset-actions">
            <button type="button" className="bouton bouton-rouge" aria-disabled={!plein} onClick={valider}>Valider</button>
            {erreurs >= ESSAIS_AVANT_REPONSE && (
              <button type="button" className="bouton bouton-doux" onClick={montrerReponse}>Voir la réponse</button>
            )}
          </div>
        </>
      )}
    </PageJeu>
  );
}
