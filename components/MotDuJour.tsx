"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { adresse, deDroiteAGauche } from "@/lib/langues";
import {
  clavierDuMot, grilleAPartager, hasardFixe, lettresConnues, type MotADeviner, motDuJour, noter, numeroDuJour, type PartieDuJour,
  pointsMot, PRIX_INDICE, prolonger, REGLES, SCORE_MAXIMUM, type Serie,
} from "@/lib/mot-du-jour";
import { enLettres, lettreTapee } from "@/lib/mots-meles";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { SITE } from "@/lib/site";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { ecrire, lire } from "@/lib/stockage";
import { typo } from "@/lib/texte";
import { useLangue, useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "motjour",
  jeu: "mot-du-jour",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

const CLE_SERIE = "bibludo.mot-du-jour.serie";
const ETATS = ["absente", "ailleurs", "juste"];

export function MotDuJour({ mots }: { mots: MotADeviner[] }) {
  const t = useTextes().motDuJour;
  // Le jour et la partie commencée ne sont connus que dans le navigateur.
  return useMonte() ? <Choix mots={mots} /> : <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
}

/** Le mot du jour, puis des mots d'entraînement si le joueur en demande d'autres. */
function Choix({ mots }: { mots: MotADeviner[] }) {
  const { niveau } = useReglages();
  const [jour] = useState(() => numeroDuJour());
  const [autre, setAutre] = useState<MotADeviner | null>(null);
  const duJour = motDuJour(mots, jour);
  const choisi = autre ?? duJour;

  function rejouer() {
    const reste = mots.filter((m) => m !== choisi && m !== duJour);
    setAutre(reste[Math.floor(Math.random() * reste.length)]);
  }
  return <Partie key={choisi.mot} choisi={choisi} mots={mots} jour={autre ? null : jour} niveau={niveau} rejouer={rejouer} />;
}

interface Props {
  choisi: MotADeviner;
  mots: MotADeviner[];
  /** `null` pour un mot d'entraînement : rien n'est gardé. */
  jour: number | null;
  niveau: Niveau;
  rejouer: () => void;
}

function Partie({ choisi, mots, jour, niveau, rejouer }: Props) {
  const { motDuJour: t, motsCroises, partie: commun, jeux, ponctuation } = useTextes();
  const langue = useLangue();
  const regles = REGLES[niveau];
  const mot = enLettres(choisi.mot);
  const cle = `bibludo.mot-du-jour.${langue}`;

  const [depart] = useState(() => {
    const gardee = jour === null ? null : lire<PartieDuJour | null>(cle, null);
    return gardee?.jour === jour && gardee.mot === mot ? gardee : null;
  });
  const [essais, setEssais] = useState<string[]>(depart?.essais ?? []);
  const [indice, setIndice] = useState(depart?.indice ?? false);
  const [saisie, setSaisie] = useState("");
  const [manque, setManque] = useState(false);
  const [clavier] = useState(() => (motsCroises.clavier ? [...motsCroises.clavier] : clavierDuMot(mot, mots, hasardFixe(jour ?? 1)() * 1e6)));

  const gagne = essais.at(-1) === mot;
  const termine = gagne || essais.length >= regles.essais;
  const points = gagne ? pointsMot(essais.length, indice && !regles.indiceOffert) : 0;
  const [serie, setSerie] = useState(() => (jour !== null && gagne ? lire<Serie | null>(CLE_SERIE, null) : null));
  // Une partie déjà finie aujourd'hui s'ouvre sur son résultat.
  const [record, setRecord] = useState<number | null>(() => (depart && termine ? enregistrerScore("mot-du-jour", niveau, points) : null));
  const fini = record !== null;

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suiteRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (termine) suiteRef.current?.focus();
  }, [termine, fini]);

  const garder = (partie: { essais: string[]; indice: boolean }) => {
    if (jour !== null) ecrire(cle, { jour, mot, ...partie } satisfies PartieDuJour);
  };

  function taper(lettre: string) {
    if (termine || [...saisie].length >= [...mot].length) return;
    setSaisie(saisie + lettre);
    setManque(false);
  }

  function effacer() {
    setSaisie([...saisie].slice(0, -1).join(""));
    setManque(false);
  }

  function valider() {
    if (termine) return;
    if ([...saisie].length < [...mot].length) return setManque(true);
    const suite = [...essais, saisie];
    setEssais(suite);
    setSaisie("");
    garder({ essais: suite, indice });
    if (saisie === mot) {
      sonJuste();
      if (jour !== null) {
        const nouvelle = prolonger(lire<Serie | null>(CLE_SERIE, null), jour);
        ecrire(CLE_SERIE, nouvelle);
        setSerie(nouvelle);
      }
    } else if (suite.length >= regles.essais) sonFaux();
  }

  function demanderIndice() {
    setIndice(true);
    setManque(false);
    garder({ essais, indice: true });
  }

  const surTouche = useEffectEvent((e: KeyboardEvent) => {
    if (termine || e.ctrlKey || e.metaKey || e.altKey) return;
    const lettre = lettreTapee(e.key, langue);
    if (lettre) taper(lettre);
    else if (e.key === "Backspace") effacer();
    else if (e.key === "Enter" && !document.activeElement?.closest("a, .motjour-actions")) valider();
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    const ecouter = (e: KeyboardEvent) => surTouche(e);
    addEventListener("keydown", ecouter);
    return () => removeEventListener("keydown", ecouter);
  }, []);

  const solution = <><strong>{choisi.mot}</strong>{ponctuation.virgule}{choisi.reference}</>;

  if (fini) {
    const message = [
      `${SITE.nom}${ponctuation.virgule}${jeux["mot-du-jour"].nom} ${gagne ? essais.length : "X"}/${regles.essais}`,
      deDroiteAGauche(langue) ? grilleAPartager(essais, mot).replace(/^/gm, "\u200f") : grilleAPartager(essais, mot), SITE.url + adresse(langue, "/jeux/mot-du-jour"),
    ].join("\n\n");
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat
          titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer} bouton={t.autre}
          actions={jour !== null && (
            <a className="bouton bouton-vert" href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">{t.partager}</a>
          )}
        >
          {gagne ? t.trouve(essais.length) : t.solution(choisi.mot)}{ponctuation.point}{typo(choisi.indice)}{ponctuation.virgule}{solution}{ponctuation.point}
          {serie && serie.longueur > 1 && <>{t.serie(serie.longueur)} </>}
          {jour !== null && t.demain}
        </Resultat>
      </PageJeu>
    );
  }

  const connues = lettresConnues(essais, mot);
  const montrerIndice = indice || regles.indiceOffert;
  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <h1 className="titre-jeu">{t.titre}</h1>
        <div className="progression">
          <span>{t.rang(Math.min(essais.length + (termine ? 0 : 1), regles.essais), regles.essais)}</span>
          <strong>{commun.lettres([...mot].length)}</strong>
        </div>
      </div>
      <div className="motjour-duo">
        <ol className="motjour-grille" aria-label={t.essais} style={{ "--lettres": [...mot].length } as React.CSSProperties}>
          {Array.from({ length: regles.essais }, (_, ligne) => {
            const joue = ligne < essais.length;
            const lettres = [...(joue ? essais[ligne] : ligne === essais.length ? saisie : "")];
            const notes = joue ? noter(essais[ligne], mot) : [];
            return (
              <li key={ligne}>
                {[...mot].map((_, i) => (
                  <span
                    key={i} role="img" data-etat={joue ? ETATS[notes[i]] : lettres[i] ? "saisie" : undefined}
                    style={{ "--rang": i } as React.CSSProperties}
                    aria-label={lettres[i] ? (joue ? `${lettres[i]}${ponctuation.virgule}${t.etats[notes[i]]}` : lettres[i]) : t.vide}
                  >
                    {lettres[i]}
                  </span>
                ))}
              </li>
            );
          })}
        </ol>
        <div className="motjour-cote">
          {termine ? (
            <div role="status" className="verdict">
              <div>
                <h2>{gagne ? t.trouve(essais.length) : t.solution(choisi.mot)}</h2>
                <p>{typo(choisi.indice)}{ponctuation.virgule}{solution}</p>
              </div>
              <button
                type="button" className="bouton bouton-rouge" ref={suiteRef}
                onClick={() => { setRecord(enregistrerScore("mot-du-jour", niveau, points)); sonFin(); }}
              >
                {commun.resultat}
              </button>
            </div>
          ) : (
            <>
              <p role="status" className="avis" data-etat={manque ? "faux" : undefined}>
                {manque ? t.manque : montrerIndice ? t.indice(typo(choisi.indice)) : t.depart}
              </p>
              {/* Les couleurs se comprennent dès le deuxième essai : la place sert au clavier. */}
              {montrerIndice && essais.length === 0 && <p className="note">{t.depart}</p>}
              <div className="clavier" role="group" aria-label={motsCroises.nomClavier}>
                {clavier.map((l) => {
                  const note = connues.get(l);
                  return (
                    <button
                      key={l} type="button" data-etat={note === undefined ? undefined : ETATS[note]} onClick={() => taper(l)}
                      aria-label={note === undefined ? undefined : `${l}${ponctuation.virgule}${t.etats[note]}`}
                    >
                      {l}
                    </button>
                  );
                })}
                <button type="button" className="clavier-effacer" onClick={effacer}>{motsCroises.effacer}</button>
              </div>
              <div className="actions motjour-actions">
                {!montrerIndice && <button type="button" className="bouton bouton-jaune" onClick={demanderIndice}>{t.demanderIndice(PRIX_INDICE)}</button>}
                <button type="button" className="bouton bouton-rouge" onClick={valider}>{t.valider}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </PageJeu>
  );
}
