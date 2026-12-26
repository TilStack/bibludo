"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { distribuer, type EtatMemory, PAIRES, pointsMemory, POINTS_PAIRE, retourner } from "@/lib/memory";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { Animal, DosCarte } from "./decors/Animal";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "memory",
  titre: "Memory de l'arche",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

/** Cartes par ligne sur grand écran. Sur téléphone, toujours quatre. */
const COLONNES: Record<Niveau, number> = { 0: 6, 1: 8, 2: 8 };

export function Memory() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Les cartes sont mélangées au hasard : seulement dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="memory-titre">Les animaux arrivent…</h1></PageJeu>;
  return <Partie key={`${numero}-${niveau}`} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [etat, setEtat] = useState<EtatMemory>(() => ({ cartes: distribuer(niveau), trouvees: [], ouvertes: [], essais: 0 }));
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const resultatRef = useRef<HTMLButtonElement>(null);

  const { cartes, trouvees, ouvertes, essais } = etat;
  const paires = PAIRES[niveau];
  const erreurs = essais - trouvees.length;
  const points = pointsMemory(trouvees.length, erreurs);
  const complet = trouvees.length === paires;
  const fini = record !== null;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (complet) resultatRef.current?.focus();
  }, [complet, fini]);

  function jouer(position: number) {
    const suite = retourner(etat, position);
    if (suite === etat) return;
    setEtat(suite);
    if (suite.trouvees.length > trouvees.length) sonJuste();
    else if (suite.ouvertes.length === 2) sonFaux();
  }

  function terminer() {
    setRecord(enregistrerScore("memory", niveau, points));
    sonFin();
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={paires * POINTS_PAIRE} record={record} rejouer={rejouer}>
          {paires} paires trouvées en {essais} essais, niveau {NIVEAUX[niveau].toLowerCase()}.{" "}
          Dieu demande à Noé de faire entrer deux animaux de chaque espèce, pour leur garder la vie. <strong>Genèse 6.19</strong>
        </Resultat>
      </PageJeu>
    );
  }

  const reste = paires - trouvees.length;
  const noms = ouvertes.map((position) => cartes[position]);
  const message =
    noms.length === 2 ? `${noms[0]} et ${noms[1]} ne vont pas ensemble. Retiens leur place.`
    : noms.length === 1 ? `${noms[0]}. Où est l'autre\u00a0?`
    : trouvees.length > 0 ? `${trouvees[trouvees.length - 1]}\u00a0: la paire est à bord. Encore ${reste}.`
    : "Retourne deux cartes pour trouver une paire.";

  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <h1 className="memory-titre">Fais monter les animaux deux par deux</h1>
        <div className="progression">
          <span>{trouvees.length} sur {paires} à bord</span>
          <strong>{essais} {essais > 1 ? "essais" : "essai"}</strong>
        </div>
      </div>
      {complet ? (
        <div role="status" className="verdict">
          <div>
            <h2>Tout le monde est à bord</h2>
            <p>L&apos;arche peut partir.</p>
          </div>
          <button type="button" className="bouton bouton-rouge" ref={resultatRef} onClick={terminer}>Mon résultat</button>
        </div>
      ) : (
        <p role="status" className="memory-message">{message}</p>
      )}
      <div className="arche" style={{ "--colonnes": COLONNES[niveau] } as CSSProperties}>
        <svg className="arche-toit" viewBox="0 0 1120 96" preserveAspectRatio="none" aria-hidden="true">
          <path d="M90 96L200 10H920L1030 96Z" fill="#c4452f" />
          <path d="M560 10H920L1030 96H560Z" fill="#a83724" />
        </svg>
        <div className="arche-pont">
          {cartes.map((animal, i) => {
            const trouvee = trouvees.includes(animal);
            const visible = trouvee || ouvertes.includes(i);
            return (
              <button
                key={i} type="button" data-etat={trouvee ? "trouvee" : visible ? "ouverte" : undefined} aria-disabled={visible}
                aria-label={`Carte ${i + 1}, ${trouvee ? `${animal}, à bord` : visible ? animal : "cachée"}`} onClick={() => jouer(i)}
              >
                {visible ? <Animal nom={animal} /> : <DosCarte />}
              </button>
            );
          })}
        </div>
      </div>
    </PageJeu>
  );
}
