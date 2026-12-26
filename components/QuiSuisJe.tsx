"use client";

import { useEffect, useRef, useState } from "react";
import personnagesJson from "@/content/personnages.json";
import { enjeu, INDICES, type Personnage, POINTS_INDICE, SCORE_MAXIMUM, tirerPersonnages } from "@/lib/qui-suis-je";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PERSONNAGES = personnagesJson as Personnage[];
const PAGE = {
  id: "qui",
  titre: "Qui suis-je\u00a0?",
  decor: ["M0 60Q300 0 640 50T1440 20V170H0Z", "M0 110Q360 60 760 105T1440 80V170H0Z"],
} as const;

export function QuiSuisJe() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">Les personnages arrivent…</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [partie] = useState(() => tirerPersonnages(PERSONNAGES, niveau, dejaVus("qui-suis-je")));
  const [index, setIndex] = useState(0);
  const [visibles, setVisibles] = useState(1);
  const [ecartes, setEcartes] = useState<string[]>([]);
  const [resultats, setResultats] = useState<boolean[]>([]);
  const [points, setPoints] = useState(0);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suivantRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  const personnage = partie[index];
  const repondu = resultats.length > index;
  const trouve = resultats[index];
  const valeur = enjeu(visibles);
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

  function terminer(gagne: boolean) {
    setResultats([...resultats, gagne]);
    marquerVu("qui-suis-je", personnage.id);
  }

  function proposer(nom: string) {
    if (nom === personnage.nom) {
      setPoints(points + valeur);
      terminer(true);
      return sonJuste();
    }
    setEcartes([...ecartes, nom]);
    if (visibles === INDICES) terminer(false);
    else setVisibles(visibles + 1);
    sonFaux();
  }

  function continuer() {
    if (index === partie.length - 1) {
      setRecord(enregistrerScore("qui-suis-je", niveau, points));
      return sonFin();
    }
    setIndex(index + 1);
    setVisibles(1);
    setEcartes([]);
  }

  if (fini) {
    const bons = resultats.filter(Boolean).length;
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {bons} {bons > 1 ? "personnages trouvés" : "personnage trouvé"} sur {partie.length}, niveau {NIVEAUX[niveau].toLowerCase()}.{" "}
          Moins tu demandes d&apos;indices, plus tu gagnes de points.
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
          <h1 ref={titreRef} tabIndex={-1}>Personnage {index + 1} sur {partie.length}</h1>
          <strong>{repondu ? NIVEAUX[personnage.niveau - 1] : `${valeur} points en jeu`}</strong>
        </div>
      </div>
      <div className="qui-duo">
        <svg className="portrait" viewBox="0 0 260 300" aria-hidden="true">
          <circle cx="130" cy="150" r="128" fill="#ffd25e" />
          <path d="M40 268Q48 172 130 170Q212 172 220 268Q180 288 130 288Q80 288 40 268Z" fill="#3a2358" />
          <path d="M72 196Q60 52 130 50Q200 52 188 196Q160 214 130 214Q100 214 72 196Z" fill="#3a2358" />
          <text x="130" y="176" textAnchor="middle" fontFamily="var(--titre)" fontSize="120" fill="#ffd25e">?</text>
        </svg>
        <ol key={personnage.id} className="qui-indices" aria-live="polite">
          {personnage.indices.map((indice, i) => (
            <li key={indice.texte} data-cache={(!repondu && i >= visibles) || undefined}>
              {!repondu && i >= visibles ? `Indice ${i + 1} caché` : typo(indice.texte)}
              {repondu && <small>{indice.reference}</small>}
            </li>
          ))}
        </ol>
      </div>
      {repondu ? (
        <div role="status" className="verdict">
          <div>
            <h2>{trouve ? `C'est bien ${personnage.nom}, +\u00a0${valeur} points` : `C'était ${personnage.nom}`}</h2>
            <p>{typo(personnage.explication)}</p>
          </div>
          <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
            {index === partie.length - 1 ? "Mon résultat" : "Suivant"}
          </button>
        </div>
      ) : (
        <>
          <p role="status">
            {ecartes.length > 0
              ? `Ce n'est pas ${ecartes[ecartes.length - 1]}. Voici un nouvel indice.`
              : "Choisis un nom dès que tu as une idée. Une erreur dévoile l'indice suivant."}
          </p>
          <div className="qui-noms">
            {personnage.noms.map((nom) => (
              <button key={nom} type="button" disabled={ecartes.includes(nom)} onClick={() => proposer(nom)}>{nom}</button>
            ))}
          </div>
          {visibles < INDICES && (
            <div>
              <button type="button" className="bouton bouton-bleu" onClick={() => setVisibles(visibles + 1)}>
                Indice suivant, {POINTS_INDICE} points de moins
              </button>
            </div>
          )}
        </>
      )}
    </PageJeu>
  );
}
