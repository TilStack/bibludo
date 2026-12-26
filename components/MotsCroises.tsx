"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import motsJson from "@/content/mots-croises.json";
import {
  creerCroises, type MotACroiser, motTrouve, pointsCroises, POINTS_MOT, premieresLettresOffertes, PRIX_LETTRE, SCORE_MAXIMUM,
} from "@/lib/mots-croises";
import { enLettres } from "@/lib/mots-meles";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const MOTS = motsJson as MotACroiser[];
const CLAVIER = [..."AZERTYUIOPQSDFGHJKLMWXCVBN"];
const PAGE = {
  id: "croises",
  titre: "Mots croisés",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export function MotsCroises() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">On croise les mots…</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [{ grille, offertes }] = useState(() => {
    const creee = creerCroises(MOTS, niveau, dejaVus("mots-croises"));
    return { grille: creee, offertes: premieresLettresOffertes(niveau) ? creee.mots.map((m) => m.cases[0]) : [] };
  });
  const [lettres, setLettres] = useState(() => grille.lettres.map((l, c) => (offertes.includes(c) ? l : "")));
  const [devoilees, setDevoilees] = useState<number[]>([]);
  const [actif, setActif] = useState(0);
  const [curseur, setCurseur] = useState(() => grille.mots[0].cases[offertes.length > 0 ? 1 : 0]);
  const [message, setMessage] = useState("Touche deux fois une case pour changer de sens.");
  /** Réponses du joueur au moment où il a demandé la solution. */
  const [abandon, setAbandon] = useState<string[] | null>(null);
  const [record, setRecord] = useState<number | null>(null);

  const grilleRef = useRef<HTMLDivElement>(null);
  const finRef = useRef<HTMLButtonElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);

  const mot = grille.mots[actif];
  const trouves = grille.mots.filter((m) => motTrouve(grille, m, abandon ?? lettres));
  const points = pointsCroises(trouves.length, devoilees.length);
  const termine = abandon !== null || trouves.length === grille.mots.length;
  const fini = record !== null;
  const fixe = (c: number) => offertes.includes(c) || devoilees.includes(c) || trouves.some((m) => m.cases.includes(c));

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (termine) finRef.current?.focus();
  }, [termine, fini]);
  useEffect(() => {
    if (grilleRef.current?.contains(document.activeElement)) {
      grilleRef.current.querySelector<HTMLElement>(`[data-case="${curseur}"]`)?.focus();
    }
  }, [curseur]);

  function choisirMot(i: number, reponses = lettres) {
    const { cases } = grille.mots[i];
    setActif(i);
    setCurseur(cases.find((c) => !reponses[c]) ?? cases[0]);
  }

  /** Un second toucher sur la même case passe de l'horizontal au vertical. */
  function toucher(c: number) {
    const passent = grille.mots.flatMap((m, i) => (m.cases.includes(c) ? [i] : []));
    const suivant = passent.includes(actif) ? (c === curseur ? passent.find((i) => i !== actif) : actif) : passent[0];
    setActif(suivant ?? actif);
    setCurseur(c);
  }

  /** Après une nouvelle lettre : annonce les mots terminés et choisit la case suivante. */
  function avancer(reponses: string[], c: number) {
    setLettres(reponses);
    const juste = (m: (typeof grille.mots)[number]) => motTrouve(grille, m, reponses);
    const nouveaux = grille.mots.filter((m) => juste(m) && !trouves.includes(m));
    if (nouveaux.length > 0) {
      for (const m of nouveaux) marquerVu("mots-croises", m.mot);
      setMessage(`${nouveaux.map((m) => `${m.mot}, ${m.reference}`).join(". ")}. Bravo\u00a0!`);
      sonJuste();
    }
    if (juste(mot)) {
      const reste = grille.mots.findIndex((m) => !juste(m));
      return reste < 0 ? setCurseur(c) : choisirMot(reste, reponses);
    }
    const rang = mot.cases.indexOf(c);
    const vide = mot.cases.slice(rang + 1).find((x) => !reponses[x]);
    if (vide === undefined && mot.cases.every((x) => reponses[x])) {
      setMessage("Ce n'est pas encore le bon mot. Change les lettres qui te font douter.");
      sonFaux();
    } else if (nouveaux.length === 0) setMessage("");
    setCurseur(vide ?? mot.cases[Math.min(rang + 1, mot.cases.length - 1)]);
  }

  function ecrire(lettre: string) {
    if (termine) return;
    // Une lettre déjà sûre ne s'écrase pas : on passe à la case suivante.
    if (fixe(curseur)) return setCurseur(mot.cases[Math.min(mot.cases.indexOf(curseur) + 1, mot.cases.length - 1)]);
    avancer(lettres.map((l, c) => (c === curseur ? lettre : l)), curseur);
  }

  function effacer() {
    if (termine) return;
    const plein = lettres[curseur] && !fixe(curseur);
    const c = plein ? curseur : mot.cases[Math.max(0, mot.cases.indexOf(curseur) - 1)];
    if (!fixe(c)) setLettres(lettres.map((l, i) => (i === c ? "" : l)));
    setCurseur(c);
    setMessage("");
  }

  function devoiler() {
    const faux = (c: number) => lettres[c] !== grille.lettres[c];
    const c = faux(curseur) ? curseur : mot.cases.find(faux);
    if (c === undefined) return setMessage("Ce mot est déjà trouvé. Choisis-en un autre.");
    setDevoilees([...devoilees, c]);
    setMessage(`La lettre ${grille.lettres[c]} est en place, ${PRIX_LETTRE} points de moins.`);
    avancer(lettres.map((l, i) => (i === c ? grille.lettres[c] : l)), c);
  }

  function abandonner() {
    setAbandon(lettres);
    setLettres(grille.lettres);
    setMessage("Voici la grille complète.");
    for (const m of grille.mots) marquerVu("mots-croises", m.mot);
  }

  function deplacer(dx: number, dy: number) {
    let x = curseur % grille.largeur;
    let y = Math.floor(curseur / grille.largeur);
    do {
      x += dx;
      y += dy;
      if (x < 0 || y < 0 || x >= grille.largeur || y >= grille.hauteur) return;
    } while (!grille.lettres[y * grille.largeur + x]);
    const c = y * grille.largeur + x;
    const passent = grille.mots.flatMap((m, i) => (m.cases.includes(c) ? [i] : []));
    setActif(passent.find((i) => grille.mots[i].vertical === (dy !== 0)) ?? passent[0]);
    setCurseur(c);
  }

  const surTouche = useEffectEvent((e: KeyboardEvent) => {
    if (termine || e.ctrlKey || e.metaKey || e.altKey) return;
    const lettre = enLettres(e.key);
    if (/^[A-Z]$/.test(lettre)) return ecrire(lettre);
    if (e.key === "Backspace") {
      e.preventDefault();
      return effacer();
    }
    const fleche = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (!fleche || (document.activeElement !== document.body && !grilleRef.current?.contains(document.activeElement))) return;
    e.preventDefault();
    deplacer(fleche[0], fleche[1]);
  });
  // On peut écrire tout de suite, sans devoir cliquer d'abord dans la grille.
  useEffect(() => {
    const ecouter = (e: KeyboardEvent) => surTouche(e);
    addEventListener("keydown", ecouter);
    return () => removeEventListener("keydown", ecouter);
  }, []);

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {trouves.length} {trouves.length > 1 ? "mots trouvés" : "mot trouvé"} sur {grille.mots.length}, niveau {NIVEAUX[niveau].toLowerCase()}.{" "}
          Un mot vaut {POINTS_MOT} points, et une lettre dévoilée en retire {PRIX_LETTRE}.
        </Resultat>
      </PageJeu>
    );
  }

  const sens = (m: typeof mot) => `${m.numero} ${m.vertical ? "vertical" : "horizontal"}`;

  return (
    <PageJeu {...PAGE} points={points}>
      <h1 className="invisible">Grille de {grille.mots.length} mots à croiser</h1>
      <div className="croises-duo">
        <div
          ref={grilleRef} className="croises-grille" role="group" aria-label="Grille"
          style={{ "--colonnes": grille.largeur } as React.CSSProperties}
        >
          {grille.lettres.map((solution, c) => {
            if (!solution) return <span key={c} />;
            const trouvee = trouves.some((m) => m.cases.includes(c));
            const numero = grille.mots.find((m) => m.cases[0] === c)?.numero;
            const etat = trouvee ? "trouvee" : abandon ? "manquee" : fixe(c) ? "offerte" : undefined;
            return (
              <button
                key={c} type="button" data-case={c} data-etat={etat} data-mot={(!termine && mot.cases.includes(c)) || undefined}
                aria-current={!termine && c === curseur ? "true" : undefined} tabIndex={c === curseur ? 0 : -1} onClick={() => toucher(c)}
                aria-label={`${lettres[c] || "Case vide"}, ligne ${Math.floor(c / grille.largeur) + 1}, colonne ${(c % grille.largeur) + 1}`}
              >
                {numero && <small>{numero}</small>}
                {lettres[c]}
              </button>
            );
          })}
        </div>
        <div className="croises-cote">
          <div role="status" className="croises-indice">
            {!termine && (
              <>
                <div>{sens(mot)}, {mot.cases.length} lettres</div>
                <p key={actif}>{typo(mot.indice)}</p>
              </>
            )}
            <div className="croises-message">{message}</div>
          </div>
          {termine ? (
            <button
              type="button" className="bouton bouton-rouge" ref={finRef}
              onClick={() => { setRecord(enregistrerScore("mots-croises", niveau, points)); sonFin(); }}
            >
              Mon résultat
            </button>
          ) : (
            <>
              <div className="clavier" role="group" aria-label="Clavier">
                {CLAVIER.map((l) => <button key={l} type="button" onClick={() => ecrire(l)}>{l}</button>)}
                <button type="button" className="clavier-effacer" onClick={effacer}>Effacer</button>
              </div>
              <div className="actions">
                <button type="button" className="bouton bouton-jaune" onClick={devoiler}>Dévoiler une lettre (−{PRIX_LETTRE})</button>
                <button type="button" className="bouton bouton-clair" onClick={abandonner}>Voir les réponses</button>
              </div>
            </>
          )}
          {[false, true].map((vertical) => (
            <section key={String(vertical)} className="croises-liste">
              <h2>{vertical ? "Verticalement" : "Horizontalement"}</h2>
              {grille.mots.map((m, i) => m.vertical === vertical && (
                <button key={m.mot} type="button" data-trouve={trouves.includes(m) || undefined} aria-pressed={!termine && i === actif} disabled={termine} onClick={() => choisirMot(i)}>
                  <strong>{m.numero}</strong>
                  <span>
                    {typo(m.indice)}
                    {(trouves.includes(m) || abandon) && <small>{m.mot}, {m.reference}</small>}
                  </span>
                </button>
              ))}
            </section>
          ))}
        </div>
      </div>
    </PageJeu>
  );
}
