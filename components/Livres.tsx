"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import sectionsJson from "@/content/livres.json";
import {
  bienPlaces, COUT_VERIFICATION, echanger, pointsEtagere, preparerEtageres, SCORE_MAXIMUM, type Section,
} from "@/lib/livres";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const SECTIONS = sectionsJson as Section[];
const PAGE = {
  id: "livres",
  titre: "Les livres en ordre",
  decor: ["M0 100Q360 60 720 95T1440 80V170H0Z", "M0 135Q400 105 800 132T1440 120V170H0Z"],
} as const;

/** Couleur et hauteur de chaque livre, selon sa place au départ : elles ne donnent aucun indice. */
const COULEURS = ["#a3281a", "#24407c", "#1f6b48", "#7a4fa3", "#8a4a10", "#176a74", "#8c2f5c"];
const HAUTEURS = [330, 305, 345, 318, 338, 310, 326];

export function Livres() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Les étagères sont tirées au hasard : seulement dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="livres-titre">On sort les livres…</h1></PageJeu>;
  return <Partie key={`${numero}-${niveau}`} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [etageres] = useState(() => preparerEtageres(SECTIONS, niveau));
  const [index, setIndex] = useState(0);
  const [livres, setLivres] = useState(etageres[0].depart);
  const [pris, setPris] = useState<number | null>(null);
  const [verifie, setVerifie] = useState(false);
  /** Vérifications ratées, étagère par étagère. */
  const [ratees, setRatees] = useState<number[]>([0]);
  const [points, setPoints] = useState(0);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suivantRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  const etagere = etageres[index];
  const bons = bienPlaces(livres, etagere.ordre);
  const rangee = verifie && bons === livres.length;
  const derniere = index === etageres.length - 1;
  const fini = record !== null;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    if (rangee && !fini) suivantRef.current?.focus();
    else if (!rangee || fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    }
  }, [index, rangee, fini]);

  function toucher(position: number) {
    if (rangee) return;
    setVerifie(false);
    if (pris === null) return setPris(position);
    if (pris !== position) setLivres(echanger(livres, pris, position));
    setPris(null);
  }

  function verifier() {
    setPris(null);
    setVerifie(true);
    if (bons === livres.length) {
      setPoints(points + pointsEtagere(ratees[index]));
      sonJuste();
    } else {
      setRatees(ratees.map((n, i) => (i === index ? n + 1 : n)));
      sonFaux();
    }
  }

  function continuer() {
    if (derniere) {
      setRecord(enregistrerScore("livres", niveau, points));
      sonFin();
      return;
    }
    setIndex(index + 1);
    setLivres(etageres[index + 1].depart);
    setRatees([...ratees, 0]);
    setVerifie(false);
  }

  if (fini) {
    const total = ratees.reduce((somme, n) => somme + n, 0);
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {etageres.length} étagères rangées, niveau {NIVEAUX[niveau].toLowerCase()},{" "}
          {total === 0 ? "sans aucune erreur" : `avec ${total} ${total > 1 ? "vérifications ratées" : "vérification ratée"}`}.
        </Resultat>
      </PageJeu>
    );
  }

  const pluriel = bons > 1;
  const message =
    pris !== null ? `Touche maintenant le livre à échanger avec ${livres[pris]}.`
    : !verifie ? "Touche deux livres pour les échanger. Le premier de la Bible va à gauche."
    : bons === 0 ? "Aucun livre n'est à la bonne place."
    : niveau === 0 ? `${bons} ${pluriel ? "livres sont" : "livre est"} à la bonne place\u00a0: ${pluriel ? "ceux marqués" : "celui marqué"} d'une coche.`
    : `${bons} ${pluriel ? "livres sont" : "livre est"} à la bonne place, mais je ne te dis pas ${pluriel ? "lesquels" : "lequel"}.`;

  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <h1 className="livres-titre" ref={titreRef} tabIndex={-1}>{etagere.titre}</h1>
        <div className="progression">
          <span>Étagère {index + 1} sur {etageres.length}</span>
          <strong>{rangee ? "Rangée" : `${pointsEtagere(ratees[index])} points en jeu`}</strong>
        </div>
      </div>
      <div className="etagere">
        <div className="rayon" style={{ "--livres": livres.length } as CSSProperties}>
          {livres.map((livre, i) => {
            const origine = etagere.depart.indexOf(livre);
            const coche = rangee || (verifie && niveau === 0 && livre === etagere.ordre[i]);
            return (
              <button
                key={i} type="button" aria-pressed={pris === i} aria-disabled={rangee}
                aria-label={`${livre}, place ${i + 1}${coche ? ", bien placé" : ""}`} data-rangee={rangee || undefined}
                style={{ height: HAUTEURS[origine], background: COULEURS[origine] }} onClick={() => toucher(i)}
              >
                <span className={livre.length > 14 ? "dos dos-long" : "dos"}>{livre}</span>
                {coche && <svg className="coche" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L19 7" /></svg>}
              </button>
            );
          })}
        </div>
        <div className="planche" />
      </div>
      {rangee ? (
        <div role="status" className="verdict">
          <div>
            <h2>L&apos;étagère est bien rangée, +{"\u00a0"}{pointsEtagere(ratees[index])} points</h2>
            {etagere.section && etagere.section.length > livres.length && (
              <p>Toute la section, dans l&apos;ordre{"\u00a0"}: {etagere.section.map((livre) => livre.replace(" ", "\u00a0")).join(", ")}.</p>
            )}
          </div>
          <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
            {derniere ? "Mon résultat" : "Étagère suivante"}
          </button>
        </div>
      ) : (
        <div className="verdict">
          <div>
            <p role="status">{message}</p>
            <p className="note">Une vérification ratée coûte {COUT_VERIFICATION} points.</p>
          </div>
          <button type="button" className="bouton bouton-rouge" aria-disabled={verifie} onClick={() => !verifie && verifier()}>Vérifier</button>
        </div>
      )}
    </PageJeu>
  );
}
