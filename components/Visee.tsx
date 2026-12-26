"use client";

import { type PointerEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import {
  ANGLE, balancement, ESSAIS, FORCE, inclinaison, type Issue, lancer, MAIN, PAS, type Point, POINTS, preparerEpreuves, REGLES, SCENES, SCORE_MAXIMUM,
  type Visee as Reglage, viserAvec,
} from "@/lib/visee";
import { Projectile, Scene, Tireur } from "./decors/Visee";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "visee",
  jeu: "visee",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

/** Un point du trajet dessiné tous les dix pas de calcul. */
const PAS_POINTS = 10;
/** Un onglet mis de côté puis repris ne doit pas faire sauter la cible. */
const PAUSE_MAXIMUM = 0.05;
const VISEE_DEPART: Reglage = { angle: 35, force: 45 };

type Tir = ReturnType<typeof lancer> & { depart: number };

export function Visee() {
  const t = useTextes().visee;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le vent est tiré au hasard : il n'est connu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const { visee: t, partie: commun, auNiveau, ponctuation } = useTextes();
  const [calme] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [epreuves] = useState(() => preparerEpreuves(niveau, calme));
  const [rang, setRang] = useState(0);
  const [visee, setVisee] = useState(VISEE_DEPART);
  /** Temps écoulé dans la scène. Il s'arrête quand la scène est jouée. */
  const [secondes, setSecondes] = useState(0);
  const [rates, setRates] = useState(0);
  const [tir, setTir] = useState<Tir | null>(null);
  /** Le dernier tir, une fois arrivé. */
  const [dernier, setDernier] = useState<Tir | null>(null);
  const [points, setPoints] = useState(0);
  const [touchees, setTouchees] = useState(0);
  const [record, setRecord] = useState<number | null>(null);

  const vise = useRef(false);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const suiteRef = useRef<HTMLButtonElement>(null);

  const epreuve = epreuves[rang];
  const { scene, vent } = epreuve;
  const textes = t.scenes[scene];
  const issue = dernier?.issue;
  const gagne = issue === "cible";
  const joue = gagne || rates >= ESSAIS;
  const fini = record !== null;
  const regles = REGLES[niveau];

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (joue) suiteRef.current?.focus();
  }, [joue, fini]);

  function arriver(arrive: Tir) {
    setTir(null);
    setDernier(arrive);
    if (arrive.issue !== "cible") {
      setRates(rates + 1);
      return sonFaux();
    }
    setPoints(points + POINTS[rates]);
    setTouchees(touchees + 1);
    sonJuste();
  }

  const avancer = useEffectEvent((duree: number) => {
    const suite = secondes + duree;
    const arrivee = tir && tir.depart + tir.trajet.length * PAS;
    if (tir && arrivee !== null && suite >= arrivee) {
      // La cible s'arrête là où elle était au moment du choc.
      setSecondes(arrivee);
      return arriver(tir);
    }
    setSecondes(suite);
  });

  useEffect(() => {
    if (calme || joue) return;
    let avant: number | null = null;
    let image = requestAnimationFrame(function bouger(maintenant) {
      avancer(Math.min(PAUSE_MAXIMUM, (maintenant - (avant ?? maintenant)) / 1000));
      avant = maintenant;
      image = requestAnimationFrame(bouger);
    });
    return () => cancelAnimationFrame(image);
  }, [calme, joue]);

  function tirer() {
    if (tir || joue) return;
    const lance = { ...lancer(visee, epreuve, niveau, secondes, calme), depart: secondes };
    if (calme) return arriver(lance);
    setDernier(null);
    setTir(lance);
  }

  function continuer() {
    if (rang === SCENES.length - 1) {
      setRecord(enregistrerScore("visee", niveau, points));
      return sonFin();
    }
    setRang(rang + 1);
    setRates(0);
    setSecondes(0);
    setDernier(null);
    setVisee(VISEE_DEPART);
  }

  function viser(e: PointerEvent<SVGSVGElement>) {
    const cadre = e.currentTarget.getBoundingClientRect();
    setVisee(viserAvec({ x: ((e.clientX - cadre.left) * 800) / cadre.width, y: ((e.clientY - cadre.top) * 520) / cadre.height }));
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {t.fin(touchees, SCENES.length)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{t.recit} <strong>{t.reference}</strong>
        </Resultat>
      </PageJeu>
    );
  }

  const messages: Record<Issue, string> = { cible: textes.gagne, obstacle: textes.obstacle, autour: textes.autour, court: t.court, long: t.long };
  const enPointille = (trajet: Point[]) => trajet.filter((_, i) => i > 0 && i % PAS_POINTS === 0);
  const apercu = tir || joue ? [] : enPointille(lancer(visee, epreuve, niveau, secondes, calme).trajet).slice(0, regles.apercu);
  // En vol, puis planté là où il est arrivé quand la scène est jouée.
  const vol = tir ?? (joue ? dernier : null);
  const pas = vol ? Math.min(vol.trajet.length - 1, tir ? Math.floor((secondes - tir.depart) / PAS) : Infinity) : 0;
  const restants = ESSAIS - rates - (tir ? 1 : 0);
  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <h1 className="titre-jeu">{textes.titre}</h1>
        <div className="progression">
          <span>{t.rang(rang + 1, SCENES.length)}</span>
          <span className="visee-essais" role="img" aria-label={t.essais(restants)}>
            {POINTS.map((_, i) => <span key={i} data-lance={i >= restants || undefined} />)}
          </span>
        </div>
      </div>
      <div className="visee-duo">
        <svg
          className="visee-scene" viewBox="0 0 800 520" role="img" aria-label={textes.scene}
          onPointerDown={(e) => {
            if (tir || joue) return;
            vise.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            viser(e);
          }}
          onPointerMove={(e) => { if (vise.current) viser(e); }}
          onPointerUp={() => {
            if (vise.current) tirer();
            vise.current = false;
          }}
          onPointerCancel={() => { vise.current = false; }}
        >
          <Scene epreuve={epreuve} balance={balancement(epreuve, secondes, niveau)} secondes={secondes} niveau={niveau} touche={gagne} />
          <Tireur scene={scene} visee={visee} charge={!tir && !joue} />
          {regles.trace && !joue && dernier && enPointille(dernier.trajet).map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3" fill="#14305f" opacity=".35" />)}
          {apercu.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={6 - i * 0.4} fill="#14305f" />)}
          {vol && !(gagne && (scene === "goliath" || scene === "cheveu")) && <Projectile scene={scene} {...vol.trajet[pas]} angle={inclinaison(vol.trajet[pas - 1] ?? MAIN, vol.trajet[pas])} />}
        </svg>
        <div className="visee-cote">
          {joue ? (
            <div role="status" className="verdict">
              <div>
                <h2>{gagne ? textes.gagne : t.rate}</h2>
                {!gagne && issue && <p>{messages[issue]}</p>}
                <p>{typo(textes.texte)} <strong>{textes.reference}</strong></p>
              </div>
              <button type="button" className="bouton bouton-rouge" ref={suiteRef} onClick={continuer}>
                {rang === SCENES.length - 1 ? commun.resultat : t.suivante}
              </button>
            </div>
          ) : (
            <>
              <p role="status" className="avis" data-etat={issue ? "faux" : undefined}>{tir ? textes.vol : issue ? messages[issue] : t.depart}</p>
              <div className="visee-reglages">
                <div className="visee-ligne">
                  <span>{t.vent}</span>
                  <span>
                    {vent === 0 ? t.sansVent : vent > 0 ? t.versDroite(vent) : t.versGauche(-vent)}
                    {vent !== 0 && (
                      <svg width="44" height="20" viewBox="0 0 44 20" aria-hidden="true" style={{ scale: vent < 0 ? "-1 1" : undefined }}>
                        <path d="M2 10h36M29 3l9 7-9 7" />
                      </svg>
                    )}
                  </span>
                </div>
                {([["angle", ANGLE, "°"], ["force", FORCE, "\u00a0%"]] as const).map(([cle, bornes, unite]) => (
                  <label key={cle}>
                    <span className="visee-ligne"><span>{t[cle]}</span><span>{visee[cle]}{unite}</span></span>
                    <input
                      type="range" min={bornes.min} max={bornes.max} value={visee[cle]} disabled={tir !== null}
                      onChange={(e) => setVisee({ ...visee, [cle]: e.target.valueAsNumber })}
                    />
                  </label>
                ))}
              </div>
              <button type="button" className="bouton bouton-rouge" aria-disabled={tir !== null} onClick={tirer}>{textes.lancer}</button>
            </>
          )}
        </div>
      </div>
    </PageJeu>
  );
}
