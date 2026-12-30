"use client";

import { useEffect, useRef, useState } from "react";
import {
  choisirTheme, COLONNES, creerGrille, enLettres, ligneEntre, motSelectionne,
  PENALITE, POINTS_MOT, pointsMots, REGLES, type Theme,
} from "@/lib/mots-meles";
import { deDroiteAGauche } from "@/lib/langues";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { useLangue, useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "mots",
  jeu: "mots-meles",
  decor: ["M0 80Q300 0 640 60T1440 30V170H0Z", "M0 110Q360 60 760 105T1440 80V170H0Z"],
} as const;
const COULEURS = ["#fbc02d", "#7fd0c0", "#f5a08c", "#a9c8f5", "#c9b3ee", "#a8d98a", "#f7b3d2", "#ffcf9e", "#c4d3df", "#e3d66b"];
const FLECHES: Record<string, [number, number]> = {
  ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1],
};
const borner = (n: number, max: number) => Math.max(0, Math.min(max, n));

export function MotsMeles({ themes }: { themes: Theme[] }) {
  const t = useTextes().motsMeles;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} themes={themes} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ themes, niveau, rejouer }: { themes: Theme[]; niveau: Niveau; rejouer: () => void }) {
  const { motsMeles: t, partie: commun, auNiveau, ponctuation } = useTextes();
  const { lignes } = REGLES[niveau];
  const langue = useLangue();
  const inverse = deDroiteAGauche(langue);
  const [{ theme, grille }] = useState(() => {
    const choisi = choisirTheme(themes, dejaVus("mots-meles"));
    return { theme: choisi, grille: creerGrille(choisi, niveau, langue) };
  });
  const [trouves, setTrouves] = useState<number[]>([]);
  const [aides, setAides] = useState<number[]>([]);
  const [rates, setRates] = useState(0);
  const [abandon, setAbandon] = useState(false);
  const [debut, setDebut] = useState<number | null>(null);
  const [trace, setTrace] = useState<number[]>([]);
  const [curseur, setCurseur] = useState(0);
  const [message, setMessage] = useState(t.depart);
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
    if (!cases) return setMessage(t.pasAlignees);
    // Un geste aussi court est un faux mouvement, pas un essai. En chinois, un mot peut avoir deux caractères.
    if (cases.length < Math.min(3, ...grille.mots.map((m) => m.cases.length))) return setMessage(t.tropCourt);
    const i = motSelectionne(grille, cases);
    if (i < 0) {
      setRates(rates + 1);
      setMessage(t.rien(PENALITE));
      return sonFaux();
    }
    const mot = grille.mots[i];
    if (trouves.includes(i)) return setMessage(t.dejaTrouve(mot.mot));
    setTrouves([...trouves, i]);
    setMessage(t.trouve(mot.mot));
    marquerVu("mots-meles", theme.id);
    sonJuste();
  }

  function toucher(c: number) {
    if (termine) return;
    setCurseur(c);
    if (debut === null) {
      setDebut(c);
      setMessage(t.derniereLettre);
    } else if (debut === c) {
      setDebut(null);
      setMessage(t.annule);
    } else essayer(ligneEntre(debut, c, lignes));
  }

  function caseSous(e: React.PointerEvent) {
    const cadre = grilleRef.current!.getBoundingClientRect();
    const ecart = inverse ? cadre.right - e.clientX : e.clientX - cadre.left;
    const x = borner(Math.floor((ecart / cadre.width) * COLONNES), COLONNES - 1);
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
      setMessage(t.annule);
    }
    const fleche = FLECHES[e.key];
    if (!fleche) return;
    e.preventDefault();
    const x = borner((curseur % COLONNES) + (inverse ? -fleche[0] : fleche[0]), COLONNES - 1);
    const y = borner(Math.floor(curseur / COLONNES) + fleche[1], lignes - 1);
    setCurseur(y * COLONNES + x);
    (grilleRef.current?.children[y * COLONNES + x] as HTMLElement).focus();
  }

  function demanderAide(i: number) {
    setAides([...aides, i]);
    setMessage(t.entouree(POINTS_MOT / 2));
  }

  function abandonner() {
    setAbandon(true);
    setDebut(null);
    setMessage(t.restants);
    marquerVu("mots-meles", theme.id);
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={grille.mots.length * POINTS_MOT} record={record} rejouer={rejouer}>
          {commun.motsTrouves(trouves.length, grille.mots.length)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{t.conseil(PENALITE)}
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
            ref={grilleRef} className="grille" role="group" aria-label={t.grille(lignes, COLONNES)}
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
                  aria-label={`${commun.caseGrille(lettre, Math.floor(c / COLONNES) + 1, (c % COLONNES) + 1)}${entourees.includes(c) ? `${ponctuation.virgule}${t.premiereLettre}` : ""}`}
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
            <p>{t.directions[niveau]}</p>
            <p role="status" className="mots-message">{message}</p>
          </div>
          {termine && (
            <button
              type="button" className="bouton bouton-rouge" ref={finRef}
              onClick={() => { setRecord(enregistrerScore("mots-meles", niveau, points)); sonFin(); }}
            >
              {commun.resultat}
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
                      <strong>{commun.lettres(enLettres(m.mot).length)}</strong>
                      <button type="button" disabled={aides.includes(i)} onClick={() => demanderAide(i)} aria-label={t.demanderAide(m.indice)}>
                        {aides.includes(i) ? t.aidePrise : t.aide}
                      </button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          {!termine && <div><button type="button" className="bouton bouton-clair" onClick={abandonner}>{t.arreter}</button></div>}
        </div>
      </div>
    </PageJeu>
  );
}
