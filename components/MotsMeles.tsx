"use client";

import { useEffect, useRef, useState } from "react";
import themesJson from "@/content/mots-meles.json";
import {
  choisirTheme, COLONNES, creerGrille, enLettres, ligneEntre, motSelectionne,
  PENALITE, POINTS_MOT, pointsMots, REGLES, type Theme,
} from "@/lib/mots-meles";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const THEMES = themesJson as Theme[];
const PAGE = {
  id: "mots",
  titre: "Mots mêlés",
  decor: ["M0 80Q300 0 640 60T1440 30V170H0Z", "M0 110Q360 60 760 105T1440 80V170H0Z"],
} as const;
const COULEURS = ["#fbc02d", "#7fd0c0", "#f5a08c", "#a9c8f5", "#c9b3ee", "#a8d98a", "#f7b3d2", "#ffcf9e", "#c4d3df", "#e3d66b"];
const FLECHES: Record<string, [number, number]> = {
  ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1],
};
const borner = (n: number, max: number) => Math.max(0, Math.min(max, n));

export function MotsMeles() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">Préparation de la grille…</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const { lignes, aide } = REGLES[niveau];
  const [{ theme, grille }] = useState(() => {
    const choisi = choisirTheme(THEMES, dejaVus("mots-meles"));
    return { theme: choisi, grille: creerGrille(choisi, niveau) };
  });
  const [trouves, setTrouves] = useState<number[]>([]);
  const [aides, setAides] = useState<number[]>([]);
  const [rates, setRates] = useState(0);
  const [abandon, setAbandon] = useState(false);
  const [debut, setDebut] = useState<number | null>(null);
  const [trace, setTrace] = useState<number[]>([]);
  const [curseur, setCurseur] = useState(0);
  const [message, setMessage] = useState("Glisse le doigt sur un mot, ou touche sa première puis sa dernière lettre.");
  const [record, setRecord] = useState<number | null>(null);

  const grilleRef = useRef<HTMLDivElement>(null);
  const finRef = useRef<HTMLButtonElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const appui = useRef<number | null>(null);
  const aGlisse = useRef(false);

  const points = pointsMots(trouves, aides, rates);
  const termine = abandon || trouves.length === grille.mots.length;
  const fini = record !== null;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (termine) finRef.current?.focus();
  }, [termine, fini]);

  function essayer(cases: number[] | null) {
    setDebut(null);
    if (!cases) return setMessage("Les deux lettres doivent être sur une même ligne droite.");
    // Un geste aussi court est un faux mouvement, pas un essai.
    if (cases.length < 3) return setMessage("Les mots ont au moins quatre lettres.");
    const i = motSelectionne(grille, cases);
    if (i < 0) {
      setRates(rates + 1);
      setMessage(`Pas de mot caché ici, ${PENALITE} points de moins.`);
      return sonFaux();
    }
    const mot = grille.mots[i];
    if (trouves.includes(i)) return setMessage(`Tu as déjà trouvé ${mot.mot}.`);
    setTrouves([...trouves, i]);
    setMessage(typo(`${mot.mot} trouvé !`));
    marquerVu("mots-meles", theme.id);
    sonJuste();
  }

  function toucher(c: number) {
    if (termine) return;
    setCurseur(c);
    if (debut === null) {
      setDebut(c);
      setMessage("Touche maintenant la dernière lettre du mot.");
    } else if (debut === c) {
      setDebut(null);
      setMessage("Sélection annulée.");
    } else essayer(ligneEntre(debut, c, lignes));
  }

  function caseSous(e: React.PointerEvent) {
    const cadre = grilleRef.current!.getBoundingClientRect();
    const x = borner(Math.floor(((e.clientX - cadre.left) / cadre.width) * COLONNES), COLONNES - 1);
    const y = borner(Math.floor(((e.clientY - cadre.top) / cadre.height) * lignes), lignes - 1);
    return y * COLONNES + x;
  }

  function surAppui(e: React.PointerEvent) {
    aGlisse.current = false;
    appui.current = termine || e.button !== 0 || !e.isPrimary ? null : caseSous(e);
  }

  function surMouvement(e: React.PointerEvent) {
    if (appui.current === null || !e.isPrimary) return;
    const c = caseSous(e);
    if (!aGlisse.current) {
      if (c === appui.current) return;
      aGlisse.current = true;
      setDebut(null);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    setTrace(ligneEntre(appui.current, c, lignes, true) ?? []);
  }

  function surRelache(e: React.PointerEvent) {
    if (!e.isPrimary) return;
    if (appui.current !== null && aGlisse.current) essayer(ligneEntre(appui.current, caseSous(e), lignes, true));
    appui.current = null;
    setTrace([]);
  }

  function surTouche(e: React.KeyboardEvent) {
    if (e.key === "Escape" && debut !== null) {
      setDebut(null);
      setMessage("Sélection annulée.");
    }
    const fleche = FLECHES[e.key];
    if (!fleche) return;
    e.preventDefault();
    const x = borner((curseur % COLONNES) + fleche[0], COLONNES - 1);
    const y = borner(Math.floor(curseur / COLONNES) + fleche[1], lignes - 1);
    setCurseur(y * COLONNES + x);
    (grilleRef.current?.children[y * COLONNES + x] as HTMLElement).focus();
  }

  function demanderAide(i: number) {
    setAides([...aides, i]);
    setMessage(`La première lettre est entourée. Ce mot vaut maintenant ${POINTS_MOT / 2} points.`);
  }

  function abandonner() {
    setAbandon(true);
    setDebut(null);
    setMessage("Voici les mots qui restaient à trouver.");
    marquerVu("mots-meles", theme.id);
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={grille.mots.length * POINTS_MOT} record={record} rejouer={rejouer}>
          {trouves.length} {trouves.length > 1 ? "mots trouvés" : "mot trouvé"} sur {grille.mots.length}, niveau {NIVEAUX[niveau].toLowerCase()}.{" "}
          Chaque essai manqué retire {PENALITE} points, et une aide divise par deux les points du mot.
        </Resultat>
      </PageJeu>
    );
  }

  const couleurDe = (c: number) => {
    const i = trouves.findLast((t) => grille.mots[t].cases.includes(c));
    return i === undefined ? undefined : COULEURS[i];
  };
  const entourees = aides.filter((i) => !trouves.includes(i)).map((i) => grille.mots[i].cases[0]);
  const manquees = abandon ? grille.mots.filter((_, i) => !trouves.includes(i)).flatMap((m) => m.cases) : [];

  return (
    <PageJeu {...PAGE} points={points}>
      <div className="mots-duo">
        <div className="pierre">
          <div
            ref={grilleRef} className="grille" role="group" aria-label={`Grille de ${lignes} lignes et ${COLONNES} colonnes`}
            onPointerDown={surAppui} onPointerMove={surMouvement} onPointerUp={surRelache}
            onPointerCancel={() => { appui.current = null; setTrace([]); }} onKeyDown={surTouche}
          >
            {grille.lettres.map((lettre, c) => {
              const couleur = couleurDe(c);
              const etat = c === debut || trace.includes(c) ? "choisie" : couleur ? "trouvee" : manquees.includes(c) ? "manquee" : undefined;
              return (
                <button
                  key={c} type="button" tabIndex={c === curseur ? 0 : -1} data-etat={etat} aria-pressed={c === debut}
                  data-aide={entourees.includes(c) || undefined} style={etat === "trouvee" ? { background: couleur } : undefined}
                  aria-label={`${lettre}, ligne ${Math.floor(c / COLONNES) + 1}, colonne ${(c % COLONNES) + 1}${entourees.includes(c) ? ", première lettre d'un mot" : ""}`}
                  onClick={() => { if (!aGlisse.current) toucher(c); aGlisse.current = false; }}
                >
                  {lettre}
                </button>
              );
            })}
          </div>
        </div>
        <div className="mots-cote">
          <div>
            <h1>{theme.titre}</h1>
            <p>{aide}</p>
            <p role="status" className="mots-message">{message}</p>
          </div>
          {termine && (
            <button
              type="button" className="bouton bouton-rouge" ref={finRef}
              onClick={() => { setRecord(enregistrerScore("mots-meles", niveau, points)); sonFin(); }}
            >
              Mon résultat
            </button>
          )}
          <ul className="mots-indices">
            {grille.mots.map((m, i) => {
              const trouve = trouves.includes(i);
              return (
                <li key={m.mot} data-trouve={trouve || undefined} style={trouve ? { background: COULEURS[i] } : undefined}>
                  <span>
                    {typo(m.indice)}
                    {(trouve || abandon) && <small>{m.reference}</small>}
                  </span>
                  {trouve || abandon ? <strong>{m.mot}</strong> : (
                    <span className="mots-aide">
                      <strong>{enLettres(m.mot).length} lettres</strong>
                      <button type="button" disabled={aides.includes(i)} onClick={() => demanderAide(i)} aria-label={`Aide : montrer la première lettre. Indice : ${m.indice}`}>
                        {aides.includes(i) ? "Entourée" : "Aide"}
                      </button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          {!termine && <div><button type="button" className="bouton bouton-clair" onClick={abandonner}>Arrêter et voir les réponses</button></div>}
        </div>
      </div>
    </PageJeu>
  );
}
