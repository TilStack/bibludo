"use client";

import { type PointerEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ANGLE, BOUCLIER, FORCE, FRONDE, type Issue, lancer, PAS, PIERRES, type Point, pointsDavid, preparerEpreuves, REGLES, SCORE_MAXIMUM, type Visee, viserAvec,
} from "@/lib/david";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { Bouclier, David as Berger, Goliath, Vallee } from "./decors/Vallee";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "david",
  jeu: "david",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

/** Un point de l'aperçu tous les dix pas de calcul. */
const PAS_APERCU = 10;
const AU_SOL = 490;

export function David() {
  const t = useTextes().david;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le vent est tiré au hasard : il n'est connu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const { david: t, partie: commun, auNiveau, ponctuation } = useTextes();
  const [epreuves] = useState(() => preparerEpreuves(niveau));
  const [visee, setVisee] = useState<Visee>({ angle: 35, force: 45 });
  const [ratees, setRatees] = useState(0);
  const [tir, setTir] = useState<ReturnType<typeof lancer> | null>(null);
  const [pierre, setPierre] = useState<Point | null>(null);
  const [issue, setIssue] = useState<Issue | null>(null);
  const [record, setRecord] = useState<number | null>(null);

  const vise = useRef(false);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const suiteRef = useRef<HTMLButtonElement>(null);

  const gagne = issue === "front";
  const termine = gagne || ratees >= PIERRES;
  const rang = Math.min(ratees, PIERRES - 1);
  const epreuve = epreuves[rang];
  const points = gagne ? pointsDavid(ratees) : 0;
  const fini = record !== null;
  const regles = REGLES[niveau];

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (termine) suiteRef.current?.focus();
  }, [termine, fini]);

  const arriver = useEffectEvent((resultat: Issue) => {
    setTir(null);
    setPierre(null);
    setIssue(resultat);
    if (resultat === "front") return sonJuste();
    setRatees(ratees + 1);
    sonFaux();
  });

  useEffect(() => {
    if (!tir) return;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let debut: number | null = null;
    let image = requestAnimationFrame(function voler(maintenant) {
      debut ??= maintenant;
      const pas = calme ? tir.trajet.length : Math.floor((maintenant - debut) / 1000 / PAS);
      if (pas >= tir.trajet.length) return arriver(tir.issue);
      setPierre(tir.trajet[pas]);
      image = requestAnimationFrame(voler);
    });
    return () => cancelAnimationFrame(image);
  }, [tir]);

  function tirer() {
    if (tir || termine) return;
    setIssue(null);
    setTir(lancer(visee, epreuve, niveau));
  }

  function viser(e: PointerEvent<SVGSVGElement>) {
    const cadre = e.currentTarget.getBoundingClientRect();
    setVisee(viserAvec({ x: ((e.clientX - cadre.left) * 800) / cadre.width, y: ((e.clientY - cadre.top) * 520) / cadre.height }));
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {gagne ? t.tombe : t.debout}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}
          {gagne ? t.recit : t.reprendre} <strong>{gagne ? t.reference : t.referencePierres}</strong>
        </Resultat>
      </PageJeu>
    );
  }

  const radians = (visee.angle * Math.PI) / 180;
  const tension = 18 + visee.force * 0.32;
  const { vent } = epreuve;
  const apercu = tir || termine ? [] : lancer(visee, epreuve, niveau).trajet.filter((_, i) => i > 0 && i % PAS_APERCU === 0).slice(0, regles.apercu);
  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <h1 className="titre-jeu">{t.titre}</h1>
        <div className="progression">
          <span>{t.rang(rang + 1, PIERRES)}</span>
          <strong>{commun.points(pointsDavid(rang))}</strong>
        </div>
      </div>
      <div className="david-duo">
        <svg
          className="david-scene" viewBox="0 0 800 520" role="img" aria-label={t.scene}
          onPointerDown={(e) => {
            if (tir || termine) return;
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
          <Vallee />
          <Berger
            x={Math.round(FRONDE.x - tension * Math.cos(radians))} y={Math.round(FRONDE.y + tension * Math.sin(radians))} chargee={!tir && !termine}
          />
          <Goliath tombe={gagne} cible={Math.round(regles.rayon * 0.65)} />
          <Bouclier x={BOUCLIER.x} y={gagne ? AU_SOL : epreuve.bouclier} />
          {apercu.map((p, i) => <circle key={i} cx={Math.round(p.x)} cy={Math.round(p.y)} r={6 - i * 0.3} fill="#14305f" />)}
          {pierre && <circle cx={pierre.x} cy={pierre.y} r="9" fill="#5b6b86" stroke="#14305f" strokeWidth="3" />}
        </svg>
        <div className="david-cote">
          {termine ? (
            <div role="status" className="verdict">
              <div>
                <h2>{gagne ? t.tombe : t.debout}</h2>
                <p>{issue && t.issues[issue]}</p>
              </div>
              <button
                type="button" className="bouton bouton-rouge" ref={suiteRef}
                onClick={() => { setRecord(enregistrerScore("david", niveau, points)); sonFin(); }}
              >
                {commun.resultat}
              </button>
            </div>
          ) : (
            <>
              <p role="status" className="avis" data-etat={issue ? "faux" : undefined}>{tir ? t.vol : issue ? t.issues[issue] : t.depart}</p>
              <div className="david-reglages">
                <div className="david-ligne">
                  <span>{t.vent}</span>
                  <span>
                    {vent === 0 ? t.sansVent : vent > 0 ? t.versGoliath(vent) : t.versDavid(-vent)}
                    {vent !== 0 && (
                      <svg width="44" height="20" viewBox="0 0 44 20" aria-hidden="true" style={{ scale: vent < 0 ? "-1 1" : undefined }}>
                        <path d="M2 10h36M29 3l9 7-9 7" />
                      </svg>
                    )}
                  </span>
                </div>
                {([["angle", ANGLE, "°"], ["force", FORCE, "\u00a0%"]] as const).map(([cle, bornes, unite]) => (
                  <label key={cle}>
                    <span className="david-ligne"><span>{t[cle]}</span><span>{visee[cle]}{unite}</span></span>
                    <input
                      type="range" min={bornes.min} max={bornes.max} value={visee[cle]} disabled={tir !== null}
                      onChange={(e) => setVisee({ ...visee, [cle]: e.target.valueAsNumber })}
                    />
                  </label>
                ))}
              </div>
              <button type="button" className="bouton bouton-rouge" aria-disabled={tir !== null} onClick={tirer}>{t.lancer}</button>
              <div className="david-pierres" role="img" aria-label={t.pierres(PIERRES - ratees - (tir ? 1 : 0))}>
                {epreuves.map((_, i) => <span key={i} data-lancee={i < ratees + (tir ? 1 : 0) || undefined} />)}
              </div>
            </>
          )}
        </div>
      </div>
    </PageJeu>
  );
}
