"use client";

import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  avancer, creerLabyrinthe, CRUCHES, type Direction, ouvertures, partieFinie, plusCourt, pointsLabyrinthe, SCORE_MAXIMUM,
} from "@/lib/labyrinthe";
import { melanger, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { Cruche, Oasis } from "./decors/Desert";
import { Portrait } from "./decors/Portrait";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "labyrinthe",
  jeu: "labyrinthe",
  decor: ["M0 60L180 20L330 80L560 10L800 90L1040 30L1240 84L1440 40V170H0Z", "M0 120Q300 80 700 120T1440 100V170H0Z"],
} as const;
const FLECHES: { direction: Direction; trace: string }[] = [
  { direction: "haut", trace: "M12 19V5M5 12l7-7 7 7" },
  { direction: "gauche", trace: "M19 12H5M12 5l-7 7 7 7" },
  { direction: "droite", trace: "M5 12h14M12 5l7 7-7 7" },
  { direction: "bas", trace: "M12 5v14M5 12l7 7 7-7" },
];
const TOUCHES: Record<string, Direction> = { ArrowUp: "haut", ArrowDown: "bas", ArrowLeft: "gauche", ArrowRight: "droite" };
/** Distance en pixels à partir de laquelle un geste compte comme un glissé. */
const GLISSE = 24;

export interface Eau {
  id: string;
  texte: string;
  reference: string;
}

export function Labyrinthe({ versets }: { versets: Eau[] }) {
  const t = useTextes().labyrinthe;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} versets={versets} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

/** Trois versets sur l'eau, d'abord ceux que le joueur n'a pas lus. */
function tirerEaux(versets: Eau[]) {
  const lus = dejaVus("labyrinthe");
  return melanger(versets).sort((a, b) => lus.lastIndexOf(a.id) - lus.lastIndexOf(b.id)).slice(0, CRUCHES);
}

function Partie({ versets, niveau, rejouer }: { versets: Eau[]; niveau: Niveau; rejouer: () => void }) {
  const { labyrinthe: t, partie: commun, auNiveau, ponctuation } = useTextes();
  const [{ plan, optimal, eaux }] = useState(() => {
    const cree = creerLabyrinthe(niveau);
    return { plan: cree, optimal: plusCourt(cree), eaux: tirerEaux(versets) };
  });
  const [etat, setEtat] = useState({ position: plan.depart, pas: 0, prises: [] as readonly number[] });
  const [message, setMessage] = useState(t.depart);
  const [bloque, setBloque] = useState(false);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const finRef = useRef<HTMLButtonElement>(null);
  const appui = useRef<{ x: number; y: number } | null>(null);

  const { taille, murs, cruches, sortie } = plan;
  const arrive = partieFinie(plan, etat);
  const fini = record !== null;
  const points = pointsLabyrinthe(etat.prises.length, etat.pas, optimal, arrive);
  const eau = etat.prises.length > 0 ? eaux[etat.prises.length - 1] : null;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (arrive) finRef.current?.focus();
  }, [arrive, fini]);

  function aller(direction: Direction) {
    if (arrive) return;
    const suite = avancer(plan, etat, direction);
    setBloque(!suite);
    if (!suite) return setMessage(t.rocher);
    setEtat(suite);
    if (partieFinie(plan, suite)) {
      setMessage(t.arrive);
      return sonJuste();
    }
    if (suite.prises.length > etat.prises.length) {
      marquerVu("labyrinthe", eaux[suite.prises.length - 1].id);
      setMessage(suite.prises.length === CRUCHES ? t.toutPris : t.cruche);
      return sonJuste();
    }
    if (suite.position === sortie) {
      setMessage(t.manque);
      return sonFaux();
    }
    setMessage(suite.prises.length === CRUCHES ? t.toutPris : t.cherche);
  }

  const surTouche = useEffectEvent((e: KeyboardEvent) => {
    const direction = TOUCHES[e.key];
    if (!direction || arrive || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    aller(direction);
  });
  useEffect(() => {
    const ecouter = (e: KeyboardEvent) => surTouche(e);
    addEventListener("keydown", ecouter);
    return () => removeEventListener("keydown", ecouter);
  }, []);

  /** Un geste assez long dans une direction fait avancer, sans attendre que le doigt se lève. */
  function surMouvement(e: React.PointerEvent) {
    if (!appui.current) return;
    const dx = e.clientX - appui.current.x;
    const dy = e.clientY - appui.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < GLISSE) return;
    appui.current = null;
    aller(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "droite" : "gauche") : dy > 0 ? "bas" : "haut");
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {t.fin(etat.pas, auNiveau(niveau))} {etat.pas === optimal ? t.plusCourt : t.optimal(optimal)}
        </Resultat>
      </PageJeu>
    );
  }

  const place = (c: number) => ({ "--x": c % taille, "--y": Math.floor(c / taille) }) as CSSProperties;
  const passages = ouvertures(plan, etat.position).map((d) => t.directions[d]);

  return (
    <PageJeu {...PAGE} points={points}>
      <div className="laby-duo">
        <div
          className="laby-plan" style={{ "--cases": taille } as CSSProperties}
          onPointerDown={(e) => { if (e.isPrimary) appui.current = { x: e.clientX, y: e.clientY }; }}
          onPointerMove={surMouvement} onPointerUp={() => { appui.current = null; }} onPointerCancel={() => { appui.current = null; }}
        >
          <svg viewBox={`0 0 ${taille} ${taille}`} role="img" aria-label={t.plan(taille)}>
            {/* Les faces visibles des rochers d'abord, pour donner du relief. */}
            <path className="laby-ombre" d={murs.map((mur, c) => (mur ? `M${c % taille} ${Math.floor(c / taille)}h1v1.16h-1z` : "")).join("")} />
            <path className="laby-roche" d={murs.map((mur, c) => (mur ? `M${c % taille} ${Math.floor(c / taille)}h1.01v1.01h-1.01z` : "")).join("")} />
          </svg>
          <div className="laby-objet" style={place(sortie)}><Oasis /></div>
          {cruches.map((c) => !etat.prises.includes(c) && <div key={c} className="laby-objet laby-cruche" style={place(c)}><Cruche /></div>)}
          <div className="laby-objet laby-heros" style={place(etat.position)}><Portrait nom="David" /></div>
        </div>
        <div className="laby-cote">
          <h1>{t.titre}</h1>
          <div className="laby-compte">
            {cruches.map((c, i) => <span key={c} data-vide={i >= etat.prises.length || undefined}><Cruche /></span>)}
            <strong>{t.compte(etat.prises.length, CRUCHES, etat.pas)}</strong>
          </div>
          <div role="status" className="laby-message">
            <p key={bloque ? etat.pas : "libre"} data-etat={bloque ? "faux" : undefined}>{message}</p>
            {!arrive && <span className="invisible">{t.passages(passages.join(ponctuation.virgule))}</span>}
          </div>
          {arrive ? (
            <button
              type="button" className="bouton bouton-rouge" ref={finRef}
              onClick={() => { setRecord(enregistrerScore("labyrinthe", niveau, points)); sonFin(); }}
            >
              {commun.resultat}
            </button>
          ) : (
            <div className="laby-fleches" role="group" aria-label={t.groupe}>
              {FLECHES.map(({ direction, trace }) => (
                <button key={direction} type="button" aria-label={t.boutons[direction]} data-direction={direction} onClick={() => aller(direction)}>
                  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path d={trace} /></svg>
                </button>
              ))}
            </div>
          )}
          {eau && (
            <blockquote key={eau.id} className="laby-verset">
              {typo(eau.texte)}
              <cite>{eau.reference}</cite>
            </blockquote>
          )}
        </div>
      </div>
    </PageJeu>
  );
}
