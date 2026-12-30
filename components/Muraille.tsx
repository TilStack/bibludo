"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  avancerTour, type Chantier, chantierVide, commencerTour, type Evenement, HISTOIRE, JOURS, joursAvant, lacher, livrer, manquantes, PORTES, relireChantier, scoreMaximum, type Tour,
} from "@/lib/muraille";
import type { Rendu } from "@/lib/muraille-rendu";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonBoue, sonEclat, sonFaux, sonFin, sonLumiere, sonSaut } from "@/lib/son";
import { ecrire, lire } from "@/lib/stockage";
import { typo } from "@/lib/texte";
import { Carriere } from "./Carriere";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "muraille",
  jeu: "muraille",
  decor: ["M0 92Q340 40 700 84T1440 54V170H0Z", "M0 130Q380 92 780 124T1440 100V170H0Z"],
} as const;

/** De petits pas : la pierre ne doit pas traverser celle du dessous. */
const PAS = 1 / 60;
const RETARD_MAXIMUM = 0.1;
/** Secondes avant de quitter la grue. La dernière porte laisse le temps de voir la lumière. */
const FINAL = { gagne: 1.5, vide: 0.7, derniere: 4 };

const CLE = "bibludo.muraille.chantier";
type Chantiers = Partial<Record<Niveau, unknown>>;
const garder = (niveau: Niveau, chantier: Chantier) => ecrire(CLE, { ...lire<Chantiers>(CLE, {}), [niveau]: chantier });

export interface VersetMuraille { id: string; texte: string; reference: string }
type Phase = "histoire" | "reprise" | "carriere" | "tour" | "pause" | "porte" | "bilan";

export function Muraille({ versets }: { versets: VersetMuraille[] }) {
  const t = useTextes().muraille;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [{ numero, conter }, setPartie] = useState({ numero: 0, conter: true });

  // Le chantier gardé et le niveau ne sont connus que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Ouvrage key={`${niveau}-${numero}`} versets={versets} niveau={niveau} conter={conter} rejouer={() => setPartie({ numero: numero + 1, conter: false })} />;
}

const mesurer = (p: Tour) => ({ points: p.points, reserve: p.reserve, posees: p.posees.length, vent: p.vent });

interface PropsOuvrage {
  versets: VersetMuraille[];
  niveau: Niveau;
  /** L'histoire est racontée avant la première partie seulement. */
  conter: boolean;
  rejouer: () => void;
}

function Ouvrage({ versets, niveau, conter, rejouer }: PropsOuvrage) {
  const { muraille: t, auNiveau, ponctuation, jeux } = useTextes();
  const [chantier, setChantier] = useState(() => relireChantier(lire<Chantiers>(CLE, {})[niveau]));
  /** La partie vit hors de React : elle change soixante fois par seconde. */
  const [tour, setTour] = useState(() => commencerTour(chantier.portes, niveau, chantier.reserve));
  const [mesures, setMesures] = useState(() => mesurer(tour));
  const [phase, setPhase] = useState<Phase>(chantier.portes > 0 ? "reprise" : conter ? "histoire" : "carriere");
  const [replique, setReplique] = useState({ scene: 0, rang: 0 });
  const [lache, setLache] = useState(false);
  const [visites, setVisites] = useState(0);
  const [record, setRecord] = useState(0);
  const [sans3d, setSans3d] = useState(false);
  const [scenePrete, setScenePrete] = useState(false);

  const tourRef = useRef(tour);
  const rendu = useRef<Rendu | null>(null);
  const hoteRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const bulleRef = useRef<HTMLElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);

  const enScene = phase !== "bilan";
  const { porte } = tour;
  const qui = HISTOIRE[replique.scene][replique.rang];

  useEffect(() => {
    if (phase === "tour") sceneRef.current?.focus({ preventScroll: true });
    else if (phase === "bilan") {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else boutonRef.current?.focus({ preventScroll: true });
  }, [phase]);

  useEffect(() => {
    tourRef.current = tour;
  }, [tour]);

  useEffect(() => {
    const hote = hoteRef.current;
    if (!enScene || !hote) return;
    let parti = false;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("@/lib/muraille-rendu").then(({ afficherMuraille }) => {
      if (parti) return;
      rendu.current = afficherMuraille(hote, calme);
      setScenePrete(true);
    }).catch(() => setSans3d(true));
    return () => {
      parti = true;
      rendu.current?.detruire();
      rendu.current = null;
      setScenePrete(false);
    };
  }, [enScene]);

  function reagir(evenement: Evenement, p: Tour) {
    rendu.current?.reagir(evenement, p);
    switch (evenement.genre) {
      case "posee": return evenement.parfaite ? sonEclat(evenement.serie * 2) : sonBoue();
      case "ratee": navigator.vibrate?.(60); return sonFaux();
      case "gagne": return p.porte === PORTES.length - 1 ? sonFin() : sonLumiere();
    }
  }

  const passer = useEffectEvent((p: Tour, dt: number) => {
    avancerTour(p, dt).forEach((evenement) => reagir(evenement, p));
    const nouvelles = mesurer(p);
    if ((Object.keys(nouvelles) as (keyof typeof nouvelles)[]).some((cle) => nouvelles[cle] !== mesures[cle])) setMesures(nouvelles);
  });

  const conclure = useEffectEvent((p: Tour) => {
    if (p.etat === "vide") {
      setVisites(visites + 1);
      return setPhase("carriere");
    }
    const suite = { portes: porte + 1, points: chantier.points + p.points, reserve: p.reserve };
    const acheve = suite.portes === PORTES.length;
    garder(niveau, acheve ? chantierVide() : suite);
    setChantier(suite);
    // Les points de la porte sont maintenant dans le chantier.
    setMesures({ ...mesurer(p), points: 0 });
    if (acheve) setRecord(enregistrerScore("muraille", niveau, suite.points));
    setPhase(acheve ? "bilan" : "porte");
  });

  const vueHistoire = phase === "histoire" ? qui.qui : null;
  useEffect(() => {
    // La carrière cache la scène : rien à dessiner dessous.
    if (!scenePrete || phase === "carriere") return;
    const p = tourRef.current;
    let apres = 0;
    let avant: number | null = null;
    let image = requestAnimationFrame(function animer(maintenant) {
      const ecoule = Math.min(RETARD_MAXIMUM, (maintenant - (avant ?? maintenant)) / 1000);
      avant = maintenant;
      if (phase === "tour") {
        for (let reste = ecoule; reste > 1e-4; reste -= PAS) passer(p, Math.min(PAS, reste));
        if (p.etat !== "jeu") {
          apres += ecoule;
          if (apres > (p.etat === "gagne" && p.porte === PORTES.length - 1 ? FINAL.derniere : FINAL[p.etat])) {
            conclure(p);
            return;
          }
        }
      }
      rendu.current?.peindre(vueHistoire ? { genre: "histoire", scene: replique.scene, parle: vueHistoire } : { genre: "tour", partie: p }, maintenant / 1000, vueHistoire ? (bulleRef.current?.offsetHeight ?? 0) : 0);
      image = requestAnimationFrame(animer);
    });
    return () => cancelAnimationFrame(image);
  }, [phase, scenePrete, tour, vueHistoire, replique.scene]);

  const poser = useEffectEvent(() => {
    if (!lacher(tourRef.current)) return;
    sonSaut();
    setLache(true);
  });

  useEffect(() => {
    if (phase !== "tour") return;
    const scene = sceneRef.current;
    const arreter = () => setPhase("pause");
    const surBouton = (e: Event) => e.target instanceof Element && e.target.closest("button, a") !== null;
    const toucher = (e: PointerEvent) => { if (e.button === 0 && !surBouton(e)) poser(); };
    const appuyer = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyP" || e.code === "Escape") return arreter();
      if ((e.code !== "Space" && e.code !== "Enter" && e.code !== "ArrowDown") || surBouton(e)) return;
      e.preventDefault();
      if (!e.repeat) poser();
    };
    const surOnglet = () => { if (document.hidden) arreter(); };
    scene?.addEventListener("pointerdown", toucher);
    addEventListener("keydown", appuyer);
    addEventListener("blur", arreter);
    document.addEventListener("visibilitychange", surOnglet);
    return () => {
      scene?.removeEventListener("pointerdown", toucher);
      removeEventListener("keydown", appuyer);
      removeEventListener("blur", arreter);
      document.removeEventListener("visibilitychange", surOnglet);
    };
  }, [phase]);

  if (sans3d) return <PageJeu {...PAGE}><h1 className="question">{t.sans3d}</h1></PageJeu>;

  if (phase === "bilan") {
    const fin = versets.find(({ id }) => id === "fin")!;
    return (
      <PageJeu {...PAGE} points={chantier.points}>
        <Resultat titreRef={titreRef} points={chantier.points} maximum={scoreMaximum} record={record} rejouer={rejouer}>
          {t.fin(PORTES.length, JOURS)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}
        </Resultat>
        <p className="couronne-verset">{typo(fin.texte)} <cite>{fin.reference}</cite></p>
      </PageJeu>
    );
  }

  /** Une nouvelle porte passe d'abord par la carrière. */
  function entrer(depuis: Chantier) {
    const suite = commencerTour(depuis.portes, niveau, depuis.reserve);
    setTour(suite);
    setMesures(mesurer(suite));
    setVisites(visites + 1);
    setPhase("carriere");
  }

  function toutRecommencer() {
    const vide = chantierVide();
    garder(niveau, vide);
    setChantier(vide);
    entrer(vide);
  }

  function continuer() {
    const { scene, rang } = replique;
    if (rang + 1 < HISTOIRE[scene].length) setReplique({ scene, rang: rang + 1 });
    else if (scene + 1 < HISTOIRE.length) setReplique({ scene: scene + 1, rang: 0 });
    else setPhase("carriere");
  }

  const verset = "verset" in qui ? versets.find(({ id }) => id === qui.verset) : undefined;
  const nomPorte = t.portes[porte];
  return (
    <PageJeu {...PAGE} points={chantier.points + mesures.points}>
      <div className="muraille" data-phase={phase}>
        <h1 className="invisible">{jeux.muraille.nom}</h1>
        {phase !== "histoire" && (
          <div className="muraille-etat">
            <span className="muraille-porte">{nomPorte} <small>{porte + 1}/{PORTES.length}</small></span>
            <span className="muraille-jour">{t.jour(Math.min(JOURS, joursAvant(porte) + mesures.posees + (mesures.posees < tour.total ? 1 : 0)), JOURS)}</span>
            {(phase === "tour" || phase === "pause") && (
              <button type="button" className="rond" aria-label={t.pause} disabled={phase !== "tour"} onClick={() => setPhase("pause")}>
                <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3v14M14 3v14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
              </button>
            )}
          </div>
        )}
        <div className="muraille-scene" ref={sceneRef} tabIndex={-1} role="group" aria-label={t.scene}>
          <div ref={hoteRef} className="muraille-hote" />
          {phase === "histoire" && (
            <section className="muraille-bulle" ref={bulleRef} data-qui={qui.qui}>
              <div aria-live="polite">
                <h2>{t.noms[qui.qui]}</h2>
                <p key={`${replique.scene}-${replique.rang}`}>{typo(verset ? verset.texte : t.phrases["phrase" in qui ? qui.phrase : 0])} {verset && <cite>{verset.reference}</cite>}</p>
              </div>
              <div className="actions">
                <button type="button" className="bouton bouton-doux" onClick={() => setPhase("carriere")}>{t.passer}</button>
                <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={continuer}>{t.suite}</button>
              </div>
            </section>
          )}
          {phase === "carriere" && (
            <Carriere
              key={visites} niveau={niveau} besoin={manquantes(tour)} reserve={mesures.reserve} debutant={porte === 0 && mesures.posees === 0}
              batir={(pierres) => {
                // Rien trouvé : une autre carrière s'ouvre.
                if (mesures.reserve + pierres === 0) return setVisites(visites + 1);
                livrer(tour, pierres);
                setMesures(mesurer(tour));
                setPhase("tour");
              }}
            />
          )}
          {(phase === "tour" || phase === "pause") && (
            <>
              <span className="muraille-pile" role="img" aria-label={t.reserve(mesures.reserve, tour.total - mesures.posees)}>
                <span aria-hidden="true">{Array.from({ length: tour.total }, (_, i) => <i key={i} data-pleine={i < mesures.posees || undefined} />)}</span>
                <b aria-hidden="true">{mesures.reserve}</b>
              </span>
              {mesures.vent !== 0 && (
                <span className="muraille-vent" role="img" aria-label={t.vent[mesures.vent < 0 ? 0 : 1]} data-cote={mesures.vent < 0 ? "gauche" : "droite"}>
                  <svg width="64" height="40" viewBox="0 0 64 40" aria-hidden="true"><path d="M4 14h34q8 0 8-6t-7-5M4 24h48M44 16l9 8-9 8M10 34h22" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
              )}
              {!lache && porte === 0 && <p className="muraille-aide">{t.aide}</p>}
            </>
          )}
          {(phase === "pause" || phase === "reprise" || phase === "porte") && (
            <div className="pelerin-arret">
              <section>
                <h2>{phase === "pause" ? t.pause : phase === "reprise" ? nomPorte : t.debout}</h2>
                {phase === "porte" && <p>{nomPorte}</p>}
                <div className="actions">
                  <button
                    type="button" className="bouton bouton-rouge" ref={boutonRef}
                    onClick={() => (phase === "pause" ? setPhase("tour") : phase === "reprise" ? setPhase("carriere") : entrer(chantier))}
                  >
                    {phase === "porte" ? t.suivante : t.reprendre}
                  </button>
                  {phase === "reprise" && <button type="button" className="bouton bouton-doux" onClick={toutRecommencer}>{t.recommencer}</button>}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </PageJeu>
  );
}
