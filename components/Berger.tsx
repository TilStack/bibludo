"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  avancer, BREBIS, commencer, compter, type Evenement, guide, type Partie, PAS, PIERRES, pointsZone, preparer, REGLES, scoreMaximum, type Zone, ZONES,
} from "@/lib/berger";
import type { Rendu } from "@/lib/berger-rendu";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonBele, sonFaux, sonFin, sonFronde, sonGronde, sonJuste, sonLibre, sonLumiere, sonTic } from "@/lib/son";
import { typo } from "@/lib/texte";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "berger",
  jeu: "berger",
  decor: ["M0 96Q300 30 660 86T1440 50V170H0Z", "M0 132Q360 88 760 126T1440 98V170H0Z"],
} as const;

/** Un appareil lent ralentit la partie au lieu de faire bondir les bêtes. */
const RETARD_MAXIMUM = 0.1;
/** Secondes entre la fin d'une zone et sa carte : le temps de voir la joie, ou la chute. */
const FINAL = { gagne: 1.5, perdu: 1 };
/** Pixels de doigt pour marcher à pleine allure, et avant de bouger. */
const COURSE = 46;
const REPOS = 7;

const TOUCHES: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};

/** Un verset par zone, puis celui du bilan. */
export interface VersetBerger { id: string; texte: string; reference: string }
type Phase = "pret" | "jeu" | "pause" | "zone" | "perdu" | "bilan";

export function Berger({ versets }: { versets: VersetBerger[] }) {
  const t = useTextes().berger;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [{ numero, premiere }, setVoyage] = useState({ numero: 0, premiere: true });

  // Les cachettes sont tirées au hasard, et le niveau n'est connu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Voyage key={`${niveau}-${numero}`} versets={versets} niveau={niveau} premiere={premiere} rejouer={() => setVoyage({ numero: numero + 1, premiere: false })} />;
}

const mesurer = (p: Partie, zone: Zone, releve: boolean) => ({
  points: pointsZone(p, zone, releve), coeurs: p.coeurs, pierres: p.pierres, rentrees: compter(p, "rentree"), suivent: compter(p, "suit"),
});

/** Une zone et sa partie. La partie vit hors de React : elle change soixante fois par seconde. */
function ouvrir(numero: number, niveau: Niveau, releve: boolean) {
  const zone = preparer(numero, niveau);
  return { zone, partie: commencer(zone), releve };
}

interface PropsVoyage {
  versets: VersetBerger[];
  niveau: Niveau;
  /** Les repères sont montrés avant la première partie seulement. */
  premiere: boolean;
  rejouer: () => void;
}

function Voyage({ versets, niveau, premiere, rejouer }: PropsVoyage) {
  const { berger: t, auNiveau, ponctuation, jeux } = useTextes();
  const [etape, setEtape] = useState(() => ouvrir(0, niveau, false));
  const { zone, releve } = etape;
  const [phase, setPhase] = useState<Phase>(premiere ? "pret" : "jeu");
  /** Ce que les zones finies ont rapporté. */
  const [acquis, setAcquis] = useState({ points: 0, betes: 0 });
  const [mesures, setMesures] = useState(() => mesurer(etape.partie, zone, false));
  const [record, setRecord] = useState(0);
  const [sans3d, setSans3d] = useState(false);

  const etapeRef = useRef(etape);
  const rendu = useRef<Rendu | null>(null);
  const touches = useRef(new Set<string>());
  /** Le doigt qui dirige : où il s'est posé, où il est. */
  const doigt = useRef<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null);
  /** La fronde est tenue, ou vient d'être touchée. */
  const tir = useRef({ tenu: false, coup: false });
  const sceneRef = useRef<HTMLDivElement>(null);
  const hoteRef = useRef<HTMLDivElement>(null);
  const mancheRef = useRef<HTMLSpanElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);

  const enScene = phase !== "bilan";
  const total = acquis.points + mesures.points;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (phase === "jeu") sceneRef.current?.focus({ preventScroll: true });
    else if (phase === "bilan") {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (phase !== "pret") boutonRef.current?.focus({ preventScroll: true });
  }, [phase]);

  function reagir(evenement: Evenement, p: Partie) {
    rendu.current?.reagir(evenement, p);
    switch (evenement.genre) {
      case "trouvee": return sonBele();
      case "rentree": return sonJuste();
      case "gronde": return sonGronde();
      case "tir": return sonFronde();
      case "vide": return sonTic();
      case "pierres": return sonLumiere();
      case "chassee": return sonLibre();
      case "gagne": return sonFin();
      case "blesse": navigator.vibrate?.(80); return sonFaux();
      case "apeuree":
      case "perdu": return sonFaux();
    }
  }

  const commander = () => {
    let [x, z] = [0, 0];
    for (const code of touches.current) {
      x += TOUCHES[code]?.[0] ?? 0;
      z += TOUCHES[code]?.[1] ?? 0;
    }
    const d = doigt.current;
    const longueur = d ? Math.hypot(d.dx, d.dy) : 0;
    if (d && longueur > REPOS) {
      const allure = Math.min(1, longueur / COURSE) / longueur;
      [x, z] = [d.dx * allure, d.dy * allure];
    }
    return { x, z, tir: tir.current.tenu || tir.current.coup };
  };

  const passer = useEffectEvent((p: Partie, dt: number) => {
    const appelait = guide(p, zone)?.genre;
    avancer(p, zone, commander(), dt).forEach((evenement) => reagir(evenement, p));
    tir.current.coup = false;
    if (REGLES[niveau].silence > 0 && appelait === undefined && guide(p, zone)?.genre === "brebis") sonBele();
    const nouvelles = mesurer(p, zone, releve);
    if ((Object.keys(nouvelles) as (keyof typeof nouvelles)[]).some((cle) => nouvelles[cle] !== mesures[cle])) setMesures(nouvelles);
  });

  const conclure = useEffectEvent((p: Partie) => setPhase(p.etat === "gagne" ? "zone" : "perdu"));

  // Une scène par zone. Elle reste la même pendant une pause : la reconstruire se verrait.
  const [scenePrete, setScenePrete] = useState(false);
  useEffect(() => {
    const hote = hoteRef.current;
    if (!enScene || !hote) return;
    let parti = false;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("@/lib/berger-rendu").then(({ afficherZone }) => {
      if (parti) return;
      rendu.current = afficherZone(hote, zone, calme);
      setScenePrete(true);
    }).catch(() => setSans3d(true));
    return () => {
      parti = true;
      rendu.current?.detruire();
      rendu.current = null;
      setScenePrete(false);
    };
  }, [enScene, zone]);

  useEffect(() => {
    etapeRef.current = etape;
  }, [etape]);

  useEffect(() => {
    if (!scenePrete) return;
    const { partie: p } = etapeRef.current;
    let apres = 0;
    let avant: number | null = null;
    let image = requestAnimationFrame(function animer(maintenant) {
      const ecoule = Math.min(RETARD_MAXIMUM, (maintenant - (avant ?? maintenant)) / 1000);
      avant = maintenant;
      if (phase === "jeu") {
        // De petits pas : une pierre rapide ne doit pas sauter par-dessus une bête.
        for (let reste = ecoule; reste > 1e-4; reste -= PAS) passer(p, Math.min(PAS, reste));
        if (p.etat !== "jeu") {
          apres += ecoule;
          if (apres > FINAL[p.etat]) conclure(p);
        }
      }
      rendu.current?.peindre({ partie: p, maintenant: maintenant / 1000, presente: phase === "pret" });
      image = requestAnimationFrame(animer);
    });
    return () => cancelAnimationFrame(image);
  }, [phase, scenePrete]);

  useEffect(() => {
    if (phase !== "jeu") return;
    const [enfoncees, fronde, scene] = [touches.current, tir.current, sceneRef.current];
    const arreter = () => setPhase("pause");
    /** Montre le manche là où le doigt s'est posé, en parts de la scène. */
    const montrer = () => {
      const [manche, d] = [mancheRef.current, doigt.current];
      if (!manche || !scene) return;
      manche.hidden = d === null;
      if (!d) return;
      const cadre = scene.getBoundingClientRect();
      const longueur = Math.max(COURSE, Math.hypot(d.dx, d.dy));
      manche.style.left = `${((d.x - cadre.left) / cadre.width) * 100}%`;
      manche.style.top = `${((d.y - cadre.top) / cadre.height) * 100}%`;
      manche.style.setProperty("--x", String(d.dx / longueur));
      manche.style.setProperty("--y", String(d.dy / longueur));
    };
    const poser = (e: PointerEvent) => {
      if (e.button !== 0 || doigt.current || (e.target instanceof Element && e.target.closest("button, a"))) return;
      doigt.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      montrer();
    };
    const glisser = (e: PointerEvent) => {
      const d = doigt.current;
      if (d?.id !== e.pointerId) return;
      [d.dx, d.dy] = [e.clientX - d.x, e.clientY - d.y];
      montrer();
    };
    const lacher = (e: PointerEvent) => {
      if (doigt.current?.id !== e.pointerId) return;
      doigt.current = null;
      montrer();
    };
    const appuyer = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyP" || e.code === "Escape") return arreter();
      // Sur un bouton, Espace garde son rôle habituel.
      const tire = e.code === "Space" && !(e.target instanceof Element && e.target.closest("button, a"));
      if (!tire && !(e.code in TOUCHES)) return;
      e.preventDefault();
      if (tire) {
        fronde.coup ||= !e.repeat;
        fronde.tenu = true;
      } else enfoncees.add(e.code);
    };
    const relacher = (e: KeyboardEvent) => {
      enfoncees.delete(e.code);
      if (e.code === "Space") fronde.tenu = false;
    };
    const surOnglet = () => { if (document.hidden) arreter(); };
    scene?.addEventListener("pointerdown", poser);
    addEventListener("pointermove", glisser);
    addEventListener("pointerup", lacher);
    addEventListener("pointercancel", lacher);
    addEventListener("keydown", appuyer);
    addEventListener("keyup", relacher);
    addEventListener("blur", arreter);
    document.addEventListener("visibilitychange", surOnglet);
    return () => {
      scene?.removeEventListener("pointerdown", poser);
      removeEventListener("pointermove", glisser);
      removeEventListener("pointerup", lacher);
      removeEventListener("pointercancel", lacher);
      removeEventListener("keydown", appuyer);
      removeEventListener("keyup", relacher);
      removeEventListener("blur", arreter);
      document.removeEventListener("visibilitychange", surOnglet);
      // Une pause relâche tout.
      enfoncees.clear();
      doigt.current = null;
      montrer();
      [fronde.tenu, fronde.coup] = [false, false];
    };
  }, [phase]);

  if (sans3d) return <PageJeu {...PAGE}><h1 className="question">{t.sans3d}</h1></PageJeu>;

  function entrer(numero: number, encore: boolean) {
    const suite = ouvrir(numero, niveau, encore);
    setEtape(suite);
    setMesures(mesurer(suite.partie, suite.zone, encore));
    setPhase("jeu");
  }

  function continuer() {
    const gagnes = { points: total, betes: acquis.betes + etape.partie.chassees };
    setAcquis(gagnes);
    if (zone.numero + 1 < ZONES.length) return entrer(zone.numero + 1, false);
    setRecord(enregistrerScore("berger", niveau, gagnes.points));
    setPhase("bilan");
  }

  if (phase === "bilan") {
    const verset = versets[ZONES.length];
    return (
      <PageJeu {...PAGE} points={acquis.points}>
        <Resultat titreRef={titreRef} points={acquis.points} maximum={scoreMaximum(niveau)} record={record} rejouer={rejouer}>
          {t.fin(ZONES.length * BREBIS, acquis.betes)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}
        </Resultat>
        <p className="couronne-verset">{typo(verset.texte)} <cite>{verset.reference}</cite></p>
      </PageJeu>
    );
  }

  const { coeurs } = REGLES[niveau];
  const verset = versets[zone.numero];
  return (
    <PageJeu {...PAGE} points={total}>
      <div className="berger">
        <h1 className="invisible">{jeux.berger.nom}</h1>
        <div className="berger-etat">
          <span className="ballons-vies" role="img" aria-label={t.coeurs(mesures.coeurs, coeurs)}>
            {Array.from({ length: coeurs }, (_, i) => (
              <svg key={i} width="26" height="26" viewBox="0 0 24 24" data-perdu={i >= mesures.coeurs || undefined} aria-hidden="true"><path d="M12 20.500S3.500 15.300 3.500 9.400A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 8.500 2.400c0 5.900-8.500 11.100-8.500 11.100z" /></svg>
            ))}
          </span>
          <span className="berger-troupeau" role="img" aria-label={t.brebis(mesures.rentrees, BREBIS)}>
            {Array.from({ length: BREBIS }, (_, i) => <Mouton key={i} etat={i < mesures.rentrees ? "rentree" : i < mesures.rentrees + mesures.suivent ? "suit" : "perdue"} />)}
          </span>
          <button type="button" className="rond" aria-label={t.pause} disabled={phase !== "jeu"} onClick={() => setPhase("pause")}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3v14M14 3v14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="berger-scene" data-zone={zone.id} ref={sceneRef} tabIndex={-1} role="group" aria-label={t.scene}>
          <div ref={hoteRef} className="berger-hote" />
          {phase === "jeu" && <p key={zone.numero} className="berger-lieu">{t.zones[zone.numero]}</p>}
          <span ref={mancheRef} className="berger-manche" hidden aria-hidden="true"><i /></span>
          {phase !== "pret" && (
            <button
              type="button" className="berger-fronde" aria-label={`${t.fronde}, ${t.pierres(mesures.pierres, PIERRES)}`} disabled={phase !== "jeu"} data-vide={mesures.pierres === 0 || undefined}
              onPointerDown={() => { [tir.current.tenu, tir.current.coup] = [true, true]; }}
              onPointerUp={() => { tir.current.tenu = false; }} onPointerCancel={() => { tir.current.tenu = false; }} onPointerLeave={() => { tir.current.tenu = false; }}
              // Au clavier ou au lecteur d'écran, un clic sans appui.
              onClick={(e) => { if (e.detail === 0) tir.current.coup = true; }}
            >
              <DessinFronde />
              <span aria-hidden="true">{Array.from({ length: PIERRES }, (_, i) => <i key={i} data-pleine={i < mesures.pierres || undefined} />)}</span>
            </button>
          )}
          {phase === "pret" && (
            <section className="couronne-depart">
              <ul>
                <li><Mouton etat="rentree" />{t.reperes[0]}</li>
                <li><DessinFronde />{t.reperes[1]}</li>
                <li><DessinBergerie />{t.reperes[2]}</li>
              </ul>
              <button type="button" className="bouton bouton-rouge" onClick={() => setPhase("jeu")}>{t.partir}</button>
              <p className="pelerin-aide-tactile">{t.tactile}</p>
              <p className="pelerin-aide-clavier">{t.clavier}</p>
            </section>
          )}
          {(phase === "pause" || phase === "perdu") && (
            <div className="pelerin-arret">
              <section>
                <h2>{phase === "pause" ? t.pause : t.perdu}</h2>
                {phase === "perdu" && <p>{t.blesse}</p>}
                <div className="actions">
                  <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={phase === "pause" ? () => setPhase("jeu") : () => entrer(zone.numero, true)}>
                    {phase === "pause" ? t.reprendre : t.recommencer}
                  </button>
                  {phase === "pause" && <button type="button" className="bouton bouton-doux" onClick={() => entrer(zone.numero, true)}>{t.recommencer}</button>}
                </div>
              </section>
            </div>
          )}
          {phase === "zone" && (
            <div className="pelerin-arret">
              <section>
                <h2>{t.sauvees}</h2>
                <p className="berger-verset">{typo(verset.texte)} <cite>{verset.reference}</cite></p>
                <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={continuer}>{t.suivant}</button>
              </section>
            </div>
          )}
        </div>
      </div>
    </PageJeu>
  );
}

function Mouton({ etat }: { etat: "perdue" | "suit" | "rentree" }) {
  return (
    <svg width="38" height="32" viewBox="0 0 38 32" data-etat={etat} aria-hidden="true">
      <path d="M11 23v6M16 24v6M23 24v6M28 23v6" stroke="#5a4636" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 24q-6-2-4-9 0-7 7-7 4-6 11-3 8-2 10 4 5 3 2 9-1 6-8 6-9 3-18 0z" fill="#fff" stroke="#5a4636" strokeWidth="1.600" />
      <ellipse cx="32" cy="13" rx="5.500" ry="5" fill="#5a4636" /><circle cx="33.500" cy="12" r="1.200" fill="#fff" />
    </svg>
  );
}

function DessinFronde() {
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true">
      <path d="M41 6Q14 12 13 33M46 10Q31 20 25 38" fill="none" stroke="#8a5a30" strokeWidth="4" strokeLinecap="round" />
      <path d="M8 33q9-6 20 4 0 11-10 11T8 33z" fill="#6b4423" /><circle cx="18" cy="37" r="8" fill="#eceaf2" stroke="#b7b0c0" strokeWidth="2" /><circle cx="44" cy="8" r="5" fill="#b9794c" />
    </svg>
  );
}

function DessinBergerie() {
  return (
    <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true">
      <ellipse cx="27" cy="39" rx="21" ry="9" fill="#ffe08a" />
      <path d="M5 24q22-13 44 0v18H38V31q-11-5-22 0v11H5z" fill="#d9c49c" stroke="#a88f62" strokeWidth="2" strokeLinejoin="round" /><path d="M6 32h9M39 32h9M17 22v7M27 19v9M37 22v7" stroke="#a88f62" strokeWidth="2" />
    </svg>
  );
}
