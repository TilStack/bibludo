"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  avancer, calculerPoints, type Coureur, type Course, type Evenement, nombreLumieres, partFaite, partir, PAS, preparer, resteAvantFermeture, scoreMaximum,
} from "@/lib/couronne";
import type { Rendu } from "@/lib/couronne-rendu";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonBoue, sonCor, sonFaux, sonFin, sonJuste, sonLibre, sonLumiere, sonTic } from "@/lib/son";
import { typo } from "@/lib/texte";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "couronne",
  jeu: "couronne",
  decor: ["M0 100Q360 20 720 84T1440 40V170H0Z", "M0 134Q400 84 820 124T1440 96V170H0Z"],
} as const;

/** Un appareil lent ralentit la course au lieu de sauter des obstacles. */
const RETARD_MAXIMUM = 0.1;
/** Secondes avant le départ. */
const DECOMPTE = 3;
/** Secondes entre la fin de la course et le bilan : le temps de voir la couronne, ou la porte fermée. */
const FINAL = { arrive: 2.6, ferme: 1.4 };
/** La porte va se fermer : le temps qui reste s'affiche en rouge. */
const PRESSE = 10;

const TOUCHES: Record<string, number> = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };

export interface VersetCourse { id: string; texte: string; reference: string }
type Phase = "pret" | "decompte" | "course" | "pause" | "perdu" | "arrivee";

export function Couronne({ versets }: { versets: VersetCourse[] }) {
  const t = useTextes().couronne;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [{ numero, premiere }, setPartie] = useState({ numero: 0, premiere: true });

  // La course est tirée au hasard, et le niveau n'est connu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={`${niveau}-${numero}`} versets={versets} niveau={niveau} premiere={premiere} rejouer={() => setPartie({ numero: numero + 1, premiere: false })} />;
}

const mesurer = (c: Coureur, course: Course) => ({
  points: calculerPoints(c, course.niveau),
  chemin: Math.floor(partFaite(c, course) * 100),
  reste: Math.ceil(resteAvantFermeture(c, course.niveau)),
});

/** Le verset du bilan : un autre à chaque course, puis on recommence par le plus ancien. */
function choisirVerset(versets: VersetCourse[]) {
  const vus = dejaVus("couronne");
  return versets.find((v) => !vus.includes(v.id)) ?? versets.find((v) => v.id === vus[0]) ?? versets[0];
}

interface PropsPartie {
  versets: VersetCourse[];
  niveau: Niveau;
  /** Les repères sont montrés avant la première course seulement. */
  premiere: boolean;
  rejouer: () => void;
}

function Partie({ versets, niveau, premiere, rejouer }: PropsPartie) {
  const { couronne: t, auNiveau, ponctuation, jeux } = useTextes();
  const [course] = useState(() => preparer(niveau));
  const [phase, setPhase] = useState<Phase>(premiere ? "pret" : "decompte");
  const [compte, setCompte] = useState(DECOMPTE);
  const [mesures, setMesures] = useState(() => mesurer(partir(), course));
  const [bilan, setBilan] = useState<{ record: number; verset: VersetCourse; temps: number; lumieres: number } | null>(null);
  const [sans3d, setSans3d] = useState(false);

  /** La partie vit hors de React : elle change soixante fois par seconde. */
  const coureur = useRef<Coureur | null>(null);
  const rendu = useRef<Rendu | null>(null);
  /** Doigts posés et touches enfoncées, avec leur côté. Le dernier arrivé commande. */
  const appuis = useRef(new Map<string | number, number>());
  const sceneRef = useRef<HTMLDivElement>(null);
  const hoteRef = useRef<HTMLDivElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);

  const enScene = phase !== "arrivee";

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (phase === "decompte" || phase === "course") sceneRef.current?.focus({ preventScroll: true });
    else if (phase === "arrivee") {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (phase !== "pret") boutonRef.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    if (phase !== "decompte") return;
    if (compte > 0) sonTic();
    else sonCor(523);
    const suite = setTimeout(() => (compte > 0 ? setCompte(compte - 1) : setPhase("course")), compte > 0 ? 750 : 0);
    return () => clearTimeout(suite);
  }, [phase, compte]);

  function reagir(evenement: Evenement, c: Coureur) {
    rendu.current?.reagir(evenement);
    switch (evenement.genre) {
      case "lumiere": return sonLumiere();
      case "porte": return sonJuste();
      case "croix": return sonLibre();
      case "pierre":
        navigator.vibrate?.(80);
        return sonFaux();
      case "fardeau":
      case "large": return sonBoue();
      case "ferme": return sonFaux();
      case "arrive": {
        sonFin();
        const verset = choisirVerset(versets);
        marquerVu("couronne", verset.id);
        setBilan({ record: enregistrerScore("couronne", niveau, calculerPoints(c, niveau)), verset, temps: Math.round(c.temps), lumieres: c.lumieres });
      }
    }
  }

  const direction = () => [...appuis.current.values()].at(-1) ?? 0;

  const passer = useEffectEvent((c: Coureur) => {
    avancer(c, course, c.etat === "course" ? direction() : 0).forEach((evenement) => reagir(evenement, c));
    const nouvelles = mesurer(c, course);
    if (nouvelles.points !== mesures.points || nouvelles.chemin !== mesures.chemin || nouvelles.reste !== mesures.reste) setMesures(nouvelles);
  });

  // La scène reste la même du départ à l'arrivée : la reconstruire à chaque pause se verrait.
  const [scenePrete, setScenePrete] = useState(false);
  useEffect(() => {
    const hote = hoteRef.current;
    if (!enScene || !hote) return;
    let parti = false;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("@/lib/couronne-rendu").then(({ afficherCourse }) => {
      if (parti) return;
      rendu.current = afficherCourse(hote, course, calme);
      setScenePrete(true);
    }).catch(() => setSans3d(true));
    return () => {
      parti = true;
      rendu.current?.detruire();
      rendu.current = null;
      setScenePrete(false);
    };
  }, [enScene, course]);

  useEffect(() => {
    if (!scenePrete) return;
    const c = (coureur.current ??= partir());
    let ancien = { s: c.s, d: c.d, angle: c.angle };
    let reste = 0;
    let apres = 0;
    let avant: number | null = null;
    let image = requestAnimationFrame(function animer(maintenant) {
      const ecoule = Math.min(RETARD_MAXIMUM, (maintenant - (avant ?? maintenant)) / 1000);
      avant = maintenant;
      if (phase === "course") {
        reste += ecoule;
        while (reste >= PAS) {
          ancien = { s: c.s, d: c.d, angle: c.angle };
          passer(c);
          reste -= PAS;
        }
        if (c.etat !== "course") {
          apres += ecoule;
          if (apres > FINAL[c.etat]) return setPhase(c.etat === "arrive" ? "arrivee" : "perdu");
        }
      }
      rendu.current?.peindre({ coureur: c, avant: ancien, part: phase === "course" ? reste / PAS : 1, direction: direction(), maintenant: maintenant / 1000, depart: phase === "pret" });
      image = requestAnimationFrame(animer);
    });
    return () => cancelAnimationFrame(image);
  }, [phase, scenePrete]);

  // Toucher la moitié gauche ou droite de l'écran, ou garder une flèche enfoncée, fait tourner le char.
  useEffect(() => {
    if (phase !== "course" && phase !== "decompte") return;
    const actifs = appuis.current;
    const arreter = () => setPhase("pause");
    const cote = (e: PointerEvent) => (e.clientX < innerWidth / 2 ? -1 : 1);
    const toucher = (e: PointerEvent) => {
      if (e.button === 0 && !(e.target instanceof Element && e.target.closest("button, a"))) actifs.set(e.pointerId, cote(e));
    };
    // Le doigt peut glisser d'un côté à l'autre sans se lever.
    const glisser = (e: PointerEvent) => { if (actifs.has(e.pointerId)) actifs.set(e.pointerId, cote(e)); };
    const lacher = (e: PointerEvent) => { actifs.delete(e.pointerId); };
    const appuyer = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyP" || e.code === "Escape") return arreter();
      if (!(e.code in TOUCHES)) return;
      e.preventDefault();
      if (!e.repeat) actifs.set(e.code, TOUCHES[e.code]);
    };
    const relacher = (e: KeyboardEvent) => { actifs.delete(e.code); };
    const surOnglet = () => { if (document.hidden) arreter(); };
    addEventListener("pointerdown", toucher);
    addEventListener("pointermove", glisser);
    addEventListener("pointerup", lacher);
    addEventListener("pointercancel", lacher);
    addEventListener("keydown", appuyer);
    addEventListener("keyup", relacher);
    addEventListener("blur", arreter);
    document.addEventListener("visibilitychange", surOnglet);
    return () => {
      removeEventListener("pointerdown", toucher);
      removeEventListener("pointermove", glisser);
      removeEventListener("pointerup", lacher);
      removeEventListener("pointercancel", lacher);
      removeEventListener("keydown", appuyer);
      removeEventListener("keyup", relacher);
      removeEventListener("blur", arreter);
      document.removeEventListener("visibilitychange", surOnglet);
    };
  }, [phase]);
  // Une pause relâche tout. Entre le décompte et le départ, au contraire, un doigt déjà posé compte.
  useEffect(() => { if (phase === "pause" || phase === "perdu") appuis.current.clear(); }, [phase]);

  if (sans3d) return <PageJeu {...PAGE}><h1 className="question">{t.sans3d}</h1></PageJeu>;

  const { points, chemin, reste } = mesures;
  if (phase === "arrivee" && bilan) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={scoreMaximum(course)} record={bilan.record} rejouer={rejouer}>
          {t.fin(bilan.temps, bilan.lumieres, nombreLumieres(course))}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}
        </Resultat>
        <p className="couronne-verset">{typo(bilan.verset.texte)} <cite>{bilan.verset.reference}</cite></p>
      </PageJeu>
    );
  }

  return (
    <PageJeu {...PAGE} points={points}>
      <div className="couronne">
        <h1 className="invisible">{jeux.couronne.nom}</h1>
        <div className="couronne-etat">
          <span className="couronne-chemin" role="img" aria-label={t.chemin(chemin)} style={{ "--part": `${chemin}%` } as React.CSSProperties}><i /><b /></span>
          <svg width="30" height="26" viewBox="0 0 30 26" aria-hidden="true"><path d="M3 21L1.5 6l7 5.5L15 2l6.5 9.5 7-5.5L27 21z" fill="#ffc629" stroke="#a86a00" strokeWidth="1.8" strokeLinejoin="round" /><path d="M4 24.5h22" stroke="#a86a00" strokeWidth="2.6" strokeLinecap="round" /></svg>
          <strong data-presse={reste <= PRESSE || undefined} role="img" aria-label={t.reste(reste)}>{reste}</strong>
          <button type="button" className="rond" aria-label={t.pause} disabled={phase !== "course"} onClick={() => setPhase("pause")}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3v14M14 3v14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="couronne-scene" ref={sceneRef} tabIndex={-1} role="group" aria-label={t.scene}>
          <div ref={hoteRef} className="couronne-hote" />
          {phase === "pret" && (
            <section className="couronne-depart">
              <ul>
                <li><Repere genre="porte" />{t.reperes[0]}</li>
                <li><Repere genre="fardeau" />{t.reperes[1]}</li>
                <li><Repere genre="croix" />{t.reperes[2]}</li>
              </ul>
              <button type="button" className="bouton bouton-rouge" onClick={() => setPhase("decompte")}>{t.partir}</button>
              <p className="pelerin-aide-tactile">{t.tactile}</p>
              <p className="pelerin-aide-clavier">{t.clavier}</p>
            </section>
          )}
          {phase === "decompte" && scenePrete && compte > 0 && <p key={compte} className="couronne-compte" role="status">{compte}</p>}
          {(phase === "pause" || phase === "perdu") && (
            <div className="pelerin-arret">
              <section>
                <h2>{phase === "pause" ? t.pause : t.perdu}</h2>
                {phase === "perdu" && <p>{t.ferme}</p>}
                <div className="actions">
                  <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={phase === "pause" ? () => setPhase(compte > 0 ? "decompte" : "course") : rejouer}>
                    {phase === "pause" ? t.reprendre : t.recommencer}
                  </button>
                  {phase === "pause" && <button type="button" className="bouton bouton-doux" onClick={rejouer}>{t.recommencer}</button>}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </PageJeu>
  );
}

/** Les trois choses à reconnaître sur la route, dessinées comme dans la course. */
function Repere({ genre }: { genre: "porte" | "fardeau" | "croix" }) {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
      {genre === "porte" && <><path d="M23 60V26h18v34z" fill="#fff6c4" /><path d="M14 60V22h9v38zM41 60V22h9v38z" fill="#e9dcc3" /><path d="M10 13h44v11H10z" fill="#d8c6a4" /><circle cx="32" cy="8" r="6" fill="#ffc629" /></>}
      {genre === "fardeau" && <><path d="M8 47c0-16 11-22 24-22s24 6 24 22c0 9-7 13-24 13S8 56 8 47z" fill="#7a5a78" /><path d="M20 7l24 0-6 15H26z" fill="#8d6b8a" /><path d="M24 24h16" stroke="#e8c48a" strokeWidth="6" strokeLinecap="round" /></>}
      {genre === "croix" && <><ellipse cx="32" cy="55" rx="28" ry="7" fill="#ffe27a" /><path d="M28 4h8v50h-8z" fill="#8a5a30" /><path d="M14 16h36v8H14z" fill="#8a5a30" /></>}
    </svg>
  );
}
