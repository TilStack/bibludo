"use client";

import { useEffect, useRef, useState } from "react";
import { COTE, echanger, type Genre, GENRES, type Grille, indice, MORCEAUX, ouvrirCarriere, taillees, type Tuile, voisines } from "@/lib/carriere";
import type { Niveau } from "@/lib/quiz";
import { sonBoue, sonEclat, sonJuste, sonLibre, sonTic } from "@/lib/son";
import { useTextes } from "./Langue";

/** Millisecondes de chaque temps : l'échange, la casse, la chute. */
const TEMPS = { echange: 170, casse: 230, chute: 300 };
/** Sans coup joué, deux tuiles à échanger se mettent à bouger. */
const PATIENCE = { premiere: 1800, ensuite: 7000 };
/** Part d'une case à glisser pour échanger. */
const GLISSE = 0.4;

const attendre = (ms: number) => new Promise((fini) => setTimeout(fini, ms));
const TOUCHES: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COTE, ArrowDown: COTE };

interface Props {
  niveau: Niveau;
  /** Pierres qu'il faut encore à la porte, et pierres déjà en réserve. */
  besoin: number;
  reserve: number;
  /** Première visite : l'indice vient vite. */
  debutant: boolean;
  batir: (pierres: number) => void;
}

export function Carriere({ niveau, besoin, reserve, debutant, batir }: Props) {
  const t = useTextes().muraille;
  const [partie] = useState(() => ouvrirCarriere(niveau));
  const [vue, setVue] = useState<{ grille: Grille; cassees: ReadonlySet<number> }>({ grille: partie.grille, cassees: new Set() });
  const [bilan, setBilan] = useState({ coups: partie.coups, morceaux: 0, joues: 0 });
  const [choisie, setChoisie] = useState<number | null>(null);
  const [aide, setAide] = useState<readonly number[]>([]);
  const [occupe, setOccupe] = useState(false);
  const [active, setActive] = useState(Math.floor((COTE * COTE) / 2));
  const cases = useRef<(HTMLButtonElement | null)[]>([]);
  const geste = useRef<{ i: number; x: number; y: number; fait: boolean } | null>(null);
  const present = useRef(true);
  useEffect(() => {
    present.current = true;
    return () => { present.current = false; };
  }, []);

  const recoltees = taillees(bilan.morceaux);
  const total = reserve + recoltees;
  const fini = !occupe && bilan.coups === 0;
  const assez = total >= besoin;

  useEffect(() => {
    if (occupe || fini) return;
    const minuterie = setTimeout(() => setAide(indice(partie.grille) ?? []), debutant && bilan.joues === 0 ? PATIENCE.premiere : PATIENCE.ensuite);
    return () => clearTimeout(minuterie);
  }, [partie, occupe, fini, debutant, bilan.joues, choisie]);

  async function jouer(a: number, b: number) {
    setChoisie(null);
    setAide([]);
    if (occupe || partie.coups === 0 || b < 0 || b >= COTE * COTE || !voisines(a, b)) return;
    setOccupe(true);
    const avant = partie.grille;
    const poussee = [...avant];
    [poussee[a], poussee[b]] = [poussee[b], poussee[a]];
    const vagues = echanger(partie, a, b);
    setVue({ grille: poussee, cassees: new Set() });
    await attendre(TEMPS.echange);
    if (vagues === null) {
      sonBoue();
      setVue({ grille: avant, cassees: new Set() });
      await attendre(TEMPS.echange);
      return setOccupe(false);
    }
    let grille: Grille = poussee;
    setBilan((b0) => ({ ...b0, coups: partie.coups, joues: b0.joues + 1 }));
    for (const [n, vague] of vagues.entries()) {
      if (!present.current) return;
      if (vague.cassees.size > 0) {
        if (vague.cassees.size > COTE) sonLibre();
        else if (vague.taillee) sonJuste();
        else sonEclat(n * 2);
        setVue({ grille, cassees: vague.cassees });
        await attendre(TEMPS.casse);
      }
      grille = vague.grille;
      setVue({ grille, cassees: new Set() });
      setBilan((b0) => ({ ...b0, morceaux: vague.morceaux }));
      await attendre(TEMPS.chute);
    }
    setOccupe(false);
  }

  const choisir = (i: number) => {
    if (occupe) return;
    if (choisie !== null && voisines(choisie, i)) return void jouer(choisie, i);
    sonTic();
    setAide([]);
    setChoisie(choisie === i ? null : i);
  };

  const auClavier = (e: React.KeyboardEvent, i: number) => {
    const pas = TOUCHES[e.key];
    if (pas === undefined) return;
    e.preventDefault();
    const but = i + pas;
    if (but < 0 || but >= COTE * COTE || !voisines(i, but)) return;
    if (choisie === i) void jouer(i, but);
    setActive(but);
    cases.current[but]?.focus();
  };

  return (
    <div className="carriere">
      <svg className="carriere-fond" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <path d="M0 150h170v70h110v90h90v290H0zM1200 110h-190v90h-90v80h-110v320h390z" fill="#e6bd80" />
        <path d="M0 150h170v16H0zM170 220h110v16H170zM280 310h90v16h-90zM1010 110h190v16h-190zM920 200h90v16h-90zM810 280h110v16H810z" fill="#f6dba8" />
        <path d="M40 220h70M60 330h110M20 440h90M190 420h110M1090 190h80M1040 320h110M900 400h80M1100 460h70" stroke="#c4935c" strokeWidth="8" strokeLinecap="round" />
        <path d="M60 600l10-70h100l20 70zM170 600l8-46h84l12 46zM960 600l12-84h120l16 84zM1080 600l10-52h90l10 52zM470 600l10-50h110l10 50zM610 600l8-34h84l10 34z" fill="#ecd9ae" />
        <path d="M70 530h100l5 16H67zM178 554h84l4 13h-90zM972 516h120l4 17H970zM1090 548h90l3 13h-95zM480 550h110l3 13H477zM618 566h84l3 11h-89z" fill="#fff3d3" />
        <path d="M470 60h90M600 100h130M450 140h70M640 170h60" stroke="#c4935c" strokeWidth="8" strokeLinecap="round" />
      </svg>
      <div className="carriere-tete">
        <span className="carriere-pile" data-assez={assez || undefined} role="img" aria-label={t.recolte(total, besoin)}>
          <DessinTuile genre="pierre" />
          <b key={total}>{total}<small>/{besoin}</small></b>
          <span>{Array.from({ length: MORCEAUX }, (_, i) => <i key={i} data-pleine={i < bilan.morceaux % MORCEAUX || undefined} />)}</span>
        </span>
        <span className="carriere-coups">{t.coups(bilan.coups)}</span>
        <button type="button" className="bouton bouton-rouge" disabled={!fini && (occupe || !assez)} onClick={() => batir(recoltees)}>{fini && total === 0 ? t.encore : t.batir}</button>
      </div>
      <div
        className="carriere-grille" role="group" aria-label={t.carriere} data-fini={fini || undefined}
        onPointerMove={(e) => {
          const g = geste.current;
          if (!g || g.fait) return;
          const [dx, dy] = [e.clientX - g.x, e.clientY - g.y];
          const seuil = (e.currentTarget.clientWidth / COTE) * GLISSE;
          if (Math.max(Math.abs(dx), Math.abs(dy)) < seuil) return;
          g.fait = true;
          void jouer(g.i, g.i + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * COTE));
        }}
      >
        {[...vue.grille].map((tuile, i) => ({ tuile, i })).sort((x, y) => x.tuile.id - y.tuile.id).map(({ tuile, i }) => (
          <span
            key={tuile.id} className="carriere-tuile" data-cassee={vue.cassees.has(tuile.id) || undefined} data-choisie={choisie === i || undefined} data-aide={aide.includes(i) || undefined} aria-hidden="true"
            style={{ "--c": i % COTE, "--r": Math.floor(i / COTE) } as React.CSSProperties}
          >
            <DessinTuile genre={tuile.genre} pouvoir={tuile.pouvoir} />
          </span>
        ))}
        {vue.grille.map((tuile, i) => (
          <button
            key={i} type="button" style={{ "--c": i % COTE, "--r": Math.floor(i / COTE) } as React.CSSProperties} ref={(e) => { cases.current[i] = e; }} tabIndex={i === active ? 0 : -1} aria-pressed={choisie === i}
            aria-label={`${tuile.pouvoir ? t.pouvoirs[tuile.pouvoir === "marteau" ? 0 : 1] : t.tuiles[GENRES.indexOf(tuile.genre)]}, ${Math.floor(i / COTE) + 1}-${(i % COTE) + 1}`}
            onPointerDown={(e) => {
              // La grille suit le doigt, même hors de la case touchée.
              e.currentTarget.releasePointerCapture?.(e.pointerId);
              geste.current = { i, x: e.clientX, y: e.clientY, fait: false };
            }}
            onClick={() => {
              const glisse = geste.current?.fait;
              geste.current = null;
              if (!glisse) choisir(i);
              setActive(i);
            }}
            onKeyDown={(e) => auClavier(e, i)}
          />
        ))}
      </div>
      {debutant && bilan.joues === 0 && <p className="carriere-consigne">{t.consigne}</p>}
    </div>
  );
}

/** Chaque sorte a sa forme et sa couleur : on les reconnaît sans les couleurs. */
const DESSINS: Record<Genre, React.ReactNode> = {
  pierre: <><path d="M7 17 14 9h21l6 7v17l-6 7H12l-6-7z" fill="#cdb88c" /><path d="M7 17 14 9h21l6 7-7 5H13z" fill="#fff3d3" /><path d="M13 21h21v14l-3 5H12l-5-6V17z" fill="#ecd9ae" /><path d="M17 27h9M24 33h6" stroke="#bda578" strokeWidth="2.500" strokeLinecap="round" /></>,
  bois: <><path d="M8 27 33 9l8 9-25 20z" fill="#b5743a" /><path d="M14 27 34 13M20 31l18-14" stroke="#8a5227" strokeWidth="2.500" strokeLinecap="round" /><ellipse cx="13" cy="33" rx="7" ry="7.500" fill="#f0c78a" /><ellipse cx="13" cy="33" rx="3.500" ry="4" fill="none" stroke="#b5743a" strokeWidth="2" /></>,
  jarre: <><path d="M17 8h14v5l-3 3c8 3 11 9 11 14 0 7-7 11-15 11S9 37 9 30c0-5 3-11 11-14l-3-3z" fill="#d9633a" /><path d="M10 27q14 6 28 0" fill="none" stroke="#ffe0b8" strokeWidth="3.500" /><path d="M16 8h16" stroke="#a8421f" strokeWidth="4" strokeLinecap="round" /><path d="M15 23q-1 2-1 4" stroke="#ffa98a" strokeWidth="3" strokeLinecap="round" /></>,
  truelle: <><path d="M6 24 27 8l5 21z" fill="#5fa8de" /><path d="M6 24 27 8l2 9z" fill="#a9dcff" /><path d="M29 22l7 5" stroke="#3c6f9c" strokeWidth="4" strokeLinecap="round" /><path d="m34 27 7 10" stroke="#7a4a28" strokeWidth="7" strokeLinecap="round" /></>,
  lampe: <><path d="M6 25h24q5 0 11-5-1 11-9 15H14q-7-3-8-10z" fill="#8b52b8" /><path d="M10 28h18" stroke="#c79be8" strokeWidth="3" strokeLinecap="round" /><path d="M16 35h13l3 5H13z" fill="#653a8c" /><path d="M40 19q-5-5 0-12 6 7 0 12z" fill="#ffb21e" /><path d="M11 25q0-6 6-6t6 6" fill="none" stroke="#653a8c" strokeWidth="3" /></>,
  corde: <><circle cx="24" cy="24" r="14" fill="none" stroke="#3f9a57" strokeWidth="9" /><circle cx="24" cy="24" r="14" fill="none" stroke="#a5e09a" strokeWidth="3" strokeDasharray="5 5" /><path d="m33 35 6 6" stroke="#3f9a57" strokeWidth="7" strokeLinecap="round" /></>,
};

function DessinTuile({ genre, pouvoir }: Pick<Tuile, "genre" | "pouvoir">) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" data-pouvoir={pouvoir}>
      {pouvoir === "cor" ? (
        <><path d="M5 34q19 6 25-9l1-9 11 1q1 25-37 23z" fill="#e8a820" /><path d="M5 34q19 6 25-9" fill="none" stroke="#c07f0e" strokeWidth="2.5" /><path d="m17 34 3 5M26 28l6 5" stroke="#fff3c4" strokeWidth="3.5" /><ellipse cx="36.500" cy="15" rx="8.500" ry="4.500" fill="#fff3c4" stroke="#c07f0e" strokeWidth="2.500" /><path d="M26 7l3 3M36 3v4M46 6l-3 3" stroke="#e5432a" strokeWidth="3" strokeLinecap="round" /></>
      ) : DESSINS[genre]}
      {pouvoir === "marteau" && <g stroke="#fff" strokeWidth="1.500"><path d="m28 28 13 13" stroke="#6b3f1f" strokeWidth="6" strokeLinecap="round" /><path d="m20 29 9-9 6 6-9 9z" fill="#e5432a" /></g>}
    </svg>
  );
}
