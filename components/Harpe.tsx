"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  ACCORD_FINAL, accordDe, avancer, cleSoirees, commencer, commencerChant, cordesGagnees, epreuveDuSoir, type Epreuve, EPREUVES, estOuvert, etoilesDe, type EvenementHarpe, formeDuSoir, GAMME, glisser, inspire, longueur, lueur,
  type NomEpreuve, noteDuSouffle, paixDe, plusLongue, pointsDe, reecouter, regles, rejouer, sauter, SEUILS, SOIRS, type Soirees, soirSuivant, tendre, toucher, VIES,
} from "@/lib/harpe";
import { COULEURS, type Instrument, monterHarpe } from "@/lib/harpe-corde";
import type { RenduHarpe, Zone } from "@/lib/harpe-rendu";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonAccord, sonCorde, sonFaux, sonLance } from "@/lib/son";
import { ecrire, lire } from "@/lib/stockage";
import { typo } from "@/lib/texte";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Confettis } from "./Resultat";

const PAGE = {
  id: "harpe",
  jeu: "harpe",
  decor: ["M0 92Q340 40 700 84T1440 54V170H0Z", "M0 130Q380 92 780 124T1440 100V170H0Z"],
} as const;

const PAS = 1 / 60;
const RETARD_MAXIMUM = 0.1;
/** Secondes pour voir la fin d'une épreuve avant la suivante. */
const FINALE = 1.1;
/** Centièmes de demi-ton pour un doigt qui traverse toute la harpe, puis pour une touche du clavier. */
const COURSE = 420;
const CRAN = 7;
/** Au clavier, la main traverse les cordes en un peu plus d'une seconde. */
const VITESSE_MAIN = 0.85;
/** La série s'affiche à partir de là. */
const BELLE_SERIE = 5;

export interface VersetHarpe { id: string; texte: string; reference: string }
type Phase = "soirs" | "intro" | "jeu" | "pause" | "bilan" | "chant";

export function Harpe({ versets }: { versets: VersetHarpe[] }) {
  const t = useTextes().harpe;
  const monte = useMonte();
  const { niveau } = useReglages();
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Palais key={niveau} versets={versets} niveau={niveau} />;
}

/** Ce que React affiche d'une épreuve. Le reste est dessiné à chaque image. */
function mesurer(p: Epreuve | null) {
  return {
    paix: p ? paixDe(p) : 0,
    ecoute: p?.genre === "melodie" && p.phase === "ecoute",
    rang: p?.genre === "melodie" && p.phase === "joue" ? p.rang : 0,
    entendues: p?.genre === "melodie" && p.phase === "ecoute" ? p.rang : 0,
    envers: p?.genre === "melodie" && p.envers,
    longueur: p?.genre === "melodie" ? longueur(p) : 0,
    vies: p?.genre === "melodie" ? p.vies : 0,
    serie: p?.genre === "lumieres" ? p.serie : 0,
    lance: p?.genre === "lumieres" && p.lance?.juste === null ? p.lance.cote : 0,
    saut: p?.genre === "lumieres" && p.lance ? p.lance.juste : null,
    inspire: p?.genre === "souffle" && inspire(p),
  };
}

const Etoiles = ({ nombre, nom }: { nombre: number; nom?: string }) => (
  <span className="harpe-etoiles" role={nom ? "img" : undefined} aria-label={nom} aria-hidden={nom ? undefined : true}>
    {SEUILS.map((seuil, i) => <svg key={seuil} viewBox="0 0 24 24" data-pleine={i < nombre || undefined}><path d="M12 1.500l3.200 6.900 7.500.9-5.500 5.200 1.400 7.400L12 18.200l-6.600 3.700 1.400-7.400L1.300 9.300l7.500-.9z" /></svg>)}
  </span>
);

const SIGNES: Record<NomEpreuve, string> = {
  accord: "M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5",
  melodie: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  lumieres: "M12 2v4M5 5l2.500 2.500M19 5l-2.500 2.500M18 15a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z",
  souffle: "M2 9h12a3 3 0 1 0-3-3M2 14h17a3 3 0 1 1-3 3M2 19h8",
};
/** Le signe d'une épreuve. */
const Signe = ({ nom, titre }: { nom: NomEpreuve; titre?: string }) => (
  <svg className="harpe-signe" viewBox="0 0 24 24" role={titre ? "img" : undefined} aria-label={titre} aria-hidden={titre ? undefined : true} style={{ "--corde": COULEURS[EPREUVES.indexOf(nom)] } as React.CSSProperties}><path d={SIGNES[nom]} /></svg>
);

function Palais({ versets, niveau }: { versets: VersetHarpe[]; niveau: Niveau }) {
  const { harpe: t, partie: commun, jeux } = useTextes();
  const [soirees, setSoirees] = useState(() => lire<Soirees>(cleSoirees(niveau), {}));
  const [recordChant, setRecordChant] = useState(() => lire<Soirees>("bibludo.harpe.chant.records", {})[niveau] ?? 0);
  const [phase, setPhase] = useState<Phase>("soirs");
  const [soir, setSoir] = useState(() => soirSuivant(soirees));
  /** Le chant sans fin n'appartient à aucun soir. */
  const [sansFin, setSansFin] = useState(false);
  /** L'épreuve vit hors de React : elle change soixante fois par seconde. */
  const [epreuve, setEpreuve] = useState<Epreuve | null>(null);
  const [mesures, setMesures] = useState(() => mesurer(null));
  const [avant, setAvant] = useState(0);
  const [sans3d, setSans3d] = useState(false);

  const rendu = useRef<RenduHarpe | null>(null);
  const instrument = useRef<Instrument | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const hoteRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const toileRef = useRef<HTMLCanvasElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const libre = useRef<Zone>({ x: 0, y: 0, l: 1, h: 1 });
  const doigt = useRef<{ id: number; y: number } | null>(null);
  const fleche = useRef(0);

  const [nom, forme] = [epreuveDuSoir(soir), formeDuSoir(soir)];
  const cordes = epreuve?.genre === "melodie" ? epreuve.cordes : regles(soir, niveau).cordes;
  const paix = mesures.paix;
  const etoiles = etoilesDe(paix);

  useEffect(() => {
    if (phase === "jeu") toileRef.current?.focus({ preventScroll: true });
    else boutonRef.current?.focus({ preventScroll: true });
  }, [phase, nom]);

  useEffect(() => {
    const [hote, toile, scene, zone] = [hoteRef.current!, toileRef.current!, sceneRef.current!, zoneRef.current!];
    let parti = false;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    instrument.current = monterHarpe(toile, calme);
    import("@/lib/harpe-rendu").then(({ afficherHarpe }) => {
      if (!parti) rendu.current = afficherHarpe(hote, calme);
    }).catch(() => setSans3d(true));
    const placer = () => {
      const [l, h] = [scene.clientWidth, scene.clientHeight];
      // La harpe est à droite, ou en bas sur un écran debout.
      // Sur un petit écran, le bilan couvre la scène : le cadrage ne bouge pas.
      if (zone.offsetLeft <= l / 4 && zone.offsetTop < h / 5) return;
      libre.current = zone.offsetLeft > l / 4 ? { x: 0, y: h * 0.1, l: zone.offsetLeft, h: h * 0.86 } : { x: 0, y: 6, l, h: zone.offsetTop - 8 };
    };
    placer();
    const surTaille = new ResizeObserver(placer);
    surTaille.observe(scene);
    surTaille.observe(zone);
    return () => {
      parti = true;
      surTaille.disconnect();
      rendu.current?.detruire();
      rendu.current = instrument.current = null;
    };
  }, []);

  function reagir(evenements: EvenementHarpe[], p: Epreuve) {
    const h = instrument.current;
    for (const e of evenements) {
      switch (e.genre) {
        case "corde":
          h?.vibrer(e.corde, e.guide ? 1 : 0.8);
          if (e.guide) h?.eclater(e.corde, cordes, COULEURS[e.corde], 0.9, true);
          sonCorde(GAMME[e.corde], e.guide ? 0.55 : 0.42, e.ecart, e.retard);
          break;
        case "accordee":
          h?.vibrer(e.corde);
          h?.eclater(e.corde, cordes, COULEURS[e.corde], 1.5, true);
          sonCorde(GAMME[e.corde], 0.5);
          sonCorde(GAMME[e.corde] * 2, 0.32, 0, 0.12);
          rendu.current?.envoyer(COULEURS[e.corde]);
          break;
        case "touchee":
          h?.vibrer(e.corde);
          h?.eclater(e.corde, cordes, COULEURS[e.corde], e.parfaite ? 1.25 : 0.85, p.genre === "melodie");
          sonCorde(GAMME[e.corde], 0.62);
          rendu.current?.envoyer(COULEURS[e.corde]);
          break;
        case "ratee": navigator.vibrate?.(60); sonFaux(); break;
        case "tour": sonAccord(accordDe("sol"), 0.2, 0.08); break;
        case "accord": sonAccord(accordDe(e.nom)); break;
        case "lance": rendu.current?.lever(); break;
        case "saut": rendu.current?.lancer(e.cote, sonLance); break;
        case "calme": rendu.current?.reprendre(); break;
        case "souffle":
          h?.vibrer(e.corde);
          sonCorde(noteDuSouffle(e.corde, e.demi), e.tenu ? 0.42 : 0.2);
          if (e.tenu && e.corde % 3 === 1) rendu.current?.envoyer("#ffd86a");
      }
    }
  }

  const passer = useEffectEvent((p: Epreuve, dt: number) => {
    if (p.genre === "souffle" && fleche.current) reagir(glisser(p, (p.main ?? lueur(p)) + fleche.current * dt * VITESSE_MAIN), p);
    reagir(avancer(p, dt), p);
    const nouvelles = mesurer(p);
    if ((Object.keys(nouvelles) as (keyof typeof nouvelles)[]).some((cle) => nouvelles[cle] !== mesures[cle])) setMesures(nouvelles);
  });

  const conclure = useEffectEvent((p: Epreuve) => {
    doigt.current = null;
    if (sansFin && p.genre === "melodie") {
      setAvant(enregistrerScore("harpe.chant", niveau, plusLongue(p)));
      setRecordChant(Math.max(recordChant, plusLongue(p)));
      return setPhase("chant");
    }
    const total = paixDe(p);
    setAvant(soirees[soir] ?? 0);
    if (total > (soirees[soir] ?? 0)) {
      const nouvelles = { ...soirees, [soir]: total };
      ecrire(cleSoirees(niveau), nouvelles);
      enregistrerScore("harpe", niveau, pointsDe(nouvelles));
      setSoirees(nouvelles);
    }
    if (total >= SEUILS[0]) sonAccord(ACCORD_FINAL, 0.4, 0.12);
    setPhase("bilan");
  });

  const paixVue = phase === "bilan" ? (etoiles > 0 ? 1 : paix / 100) : phase === "soirs" ? 0.05 : sansFin ? Math.min(1, mesures.longueur / 14) : paix / 100;
  useEffect(() => {
    let apres = 0;
    let precedent: number | null = null;
    let image = requestAnimationFrame(function animer(maintenant) {
      const ecoule = Math.min(RETARD_MAXIMUM, (maintenant - (precedent ?? maintenant)) / 1000);
      precedent = maintenant;
      if (phase === "jeu" && epreuve) {
        for (let reste = ecoule; reste > 1e-4 && !epreuve.fini; reste -= PAS) passer(epreuve, Math.min(PAS, reste));
        if (epreuve.fini) {
          apres += ecoule;
          if (apres > FINALE) return conclure(epreuve);
        }
      }
      instrument.current?.peindre(epreuve, cordes, maintenant / 1000, phase === "pause" ? 0 : ecoule);
      rendu.current?.peindre({ soir, paix: paixVue, souffle: epreuve?.genre === "souffle" && phase === "jeu" ? lueur(epreuve) : null, joue: phase === "jeu", libre: libre.current }, maintenant / 1000);
      image = requestAnimationFrame(animer);
    });
    return () => cancelAnimationFrame(image);
  }, [phase, epreuve, cordes, soir, paixVue]);

  /** `part` : place du doigt, de 0 à 1 dans la largeur de la harpe. */
  const poser = useEffectEvent((part: number) => {
    if (!epreuve || phase !== "jeu") return;
    const h = instrument.current!;
    if (epreuve.genre === "accord") reagir(tendre(epreuve, 0), epreuve);
    else if (epreuve.genre === "souffle") reagir(glisser(epreuve, h.glissement(part)), epreuve);
    else jouerCorde(h.corde(part, cordes));
  });
  const bouger = useEffectEvent((part: number, montee: number) => {
    if (!epreuve || phase !== "jeu") return;
    if (epreuve.genre === "accord") reagir(tendre(epreuve, montee * COURSE), epreuve);
    else if (epreuve.genre === "souffle") reagir(glisser(epreuve, instrument.current!.glissement(part)), epreuve);
  });
  const lever = useEffectEvent(() => {
    if (epreuve?.genre === "souffle") glisser(epreuve, null);
  });
  function jouerCorde(corde: number) {
    if (corde >= cordes) return;
    if (epreuve?.genre === "melodie") reagir(rejouer(epreuve, corde), epreuve);
    else if (epreuve?.genre === "lumieres") reagir(toucher(epreuve, corde), epreuve);
  }
  function esquiver(cote: number) {
    if (epreuve?.genre === "lumieres") reagir(sauter(epreuve, cote), epreuve);
  }
  const taper = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !epreuve) return;
    if (e.code === "KeyP" || e.code === "Escape") return setPhase("pause");
    const chiffre = /^(?:Digit|Numpad)([1-7])$/.exec(e.code);
    if (chiffre && !e.repeat) return jouerCorde(Number(chiffre[1]) - 1);
    const cote = e.code === "ArrowLeft" ? -1 : e.code === "ArrowRight" ? 1 : 0;
    const sens = e.code === "ArrowUp" ? 1 : e.code === "ArrowDown" ? -1 : 0;
    if (!cote && !sens) return;
    e.preventDefault();
    if (epreuve.genre === "accord") reagir(tendre(epreuve, sens * CRAN), epreuve);
    else if (epreuve.genre === "souffle") fleche.current = cote;
    else if (cote && !e.repeat) esquiver(cote);
  });

  useEffect(() => {
    if (phase !== "jeu") return;
    const toile = toileRef.current!;
    const ou = (e: PointerEvent) => {
      const { left, top, width, height } = toile.getBoundingClientRect();
      return { part: (e.clientX - left) / width, y: (e.clientY - top) / height };
    };
    const appuyer = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      toile.focus({ preventScroll: true });
      toile.setPointerCapture(e.pointerId);
      const { part, y } = ou(e);
      doigt.current ??= { id: e.pointerId, y };
      poser(part);
    };
    const deplacer = (e: PointerEvent) => {
      if (doigt.current?.id !== e.pointerId) return;
      const { part, y } = ou(e);
      bouger(part, doigt.current.y - y);
      doigt.current.y = y;
    };
    const relacher = (e: PointerEvent) => {
      if (doigt.current?.id !== e.pointerId) return;
      doigt.current = null;
      lever();
    };
    const arreter = () => setPhase("pause");
    const surOnglet = () => { if (document.hidden) arreter(); };
    const surTouche = (e: KeyboardEvent) => taper(e);
    const finTouche = () => { fleche.current = 0; };
    toile.addEventListener("pointerdown", appuyer);
    toile.addEventListener("pointermove", deplacer);
    toile.addEventListener("pointerup", relacher);
    toile.addEventListener("pointercancel", relacher);
    addEventListener("keydown", surTouche);
    addEventListener("keyup", finTouche);
    addEventListener("blur", arreter);
    document.addEventListener("visibilitychange", surOnglet);
    return () => {
      doigt.current = null;
      fleche.current = 0;
      toile.removeEventListener("pointerdown", appuyer);
      toile.removeEventListener("pointermove", deplacer);
      toile.removeEventListener("pointerup", relacher);
      toile.removeEventListener("pointercancel", relacher);
      removeEventListener("keydown", surTouche);
      removeEventListener("keyup", finTouche);
      removeEventListener("blur", arreter);
      document.removeEventListener("visibilitychange", surOnglet);
    };
  }, [phase]);

  if (sans3d) return <PageJeu {...PAGE}><h1 className="question">{t.sans3d}</h1></PageJeu>;

  function ouvrir(numero: number) {
    rendu.current?.reprendre();
    instrument.current?.vider();
    setSansFin(false);
    setSoir(numero);
    setEpreuve(null);
    setMesures(mesurer(null));
    setPhase("intro");
  }
  function chanter() {
    rendu.current?.reprendre();
    instrument.current?.vider();
    const p = commencerChant(niveau);
    setSansFin(true);
    setEpreuve(p);
    setMesures(mesurer(p));
    setPhase("jeu");
  }
  function lancer() {
    const p = commencer(soir, niveau);
    setEpreuve(p);
    setMesures(mesurer(p));
    setPhase("jeu");
  }
  function retourner() {
    rendu.current?.reprendre();
    instrument.current?.vider();
    setSansFin(false);
    setEpreuve(null);
    setSoir(soirSuivant(soirees));
    setMesures(mesurer(null));
    setPhase("soirs");
  }

  const gagnees = cordesGagnees(soirees);
  const enSoiree = phase !== "soirs" && !sansFin;
  const genre = epreuve?.genre;
  const annonce = (s: number) => (formeDuSoir(s) > 0 ? t.variantes[epreuveDuSoir(s)][formeDuSoir(s) - 1] : t.epreuves[epreuveDuSoir(s)].nom);
  const verset = versets[soir];
  return (
    <PageJeu {...PAGE} points={pointsDe(soirees)}>
      <div className="harpe" data-phase={phase}>
        <h1 className="invisible">{jeux.harpe.nom}</h1>
        <div className="harpe-etat">
          <span className="harpe-soir">{enSoiree ? t.soir(soir + 1, SOIRS) : sansFin ? t.chant : jeux.harpe.nom}</span>
          {enSoiree && (
            <span className="harpe-paix" role="progressbar" aria-label={t.paix} aria-valuenow={paix} aria-valuemin={0} aria-valuemax={100}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18V7l5 4 4-7 4 7 5-4v11Z" /></svg>
              <span><i style={{ inlineSize: `${paix}%` }} />{SEUILS.map((seuil) => <b key={seuil} data-passe={paix >= seuil || undefined} style={{ insetInlineStart: `${seuil}%` }} />)}</span>
            </span>
          )}
          {sansFin && <span className="harpe-record">{t.record(recordChant)}</span>}
          {(phase === "jeu" || phase === "pause") && (
            <button type="button" className="rond" aria-label={t.pause} disabled={phase !== "jeu"} onClick={() => setPhase("pause")}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3v14M14 3v14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
            </button>
          )}
        </div>
        <div className="harpe-scene" ref={sceneRef} role="group" aria-label={t.scene}>
          <div ref={hoteRef} className="harpe-hote" />
          {((phase === "bilan" && etoiles > 0) || (phase === "chant" && epreuve?.genre === "melodie" && plusLongue(epreuve) > avant)) && <Confettis />}
          <div className="harpe-zone" ref={zoneRef}>
            <canvas ref={toileRef} className="harpe-toile" tabIndex={phase === "jeu" ? 0 : -1} role="application" aria-label={t.harpe} />
            {phase === "jeu" && (
              <div className="harpe-mot" aria-live="polite">
                {genre === "melodie" && (
                  <>
                    <strong>{mesures.ecoute ? t.ecoute : mesures.envers ? t.envers : t.aToi}</strong>
                    <span className="harpe-notes" aria-hidden="true">
                      {Array.from({ length: mesures.longueur }, (_, i) => {
                        const ordre = mesures.envers ? mesures.longueur - 1 - i : i;
                        return <i key={i} data-entendue={i < mesures.entendues || undefined} data-faite={ordre < mesures.rang || undefined} data-ici={(!mesures.ecoute && ordre === mesures.rang) || undefined} />;
                      })}
                      {mesures.envers && !mesures.ecoute && <svg viewBox="0 0 24 24"><path d="M21 12H4M11 5l-7 7 7 7" /></svg>}
                    </span>
                    {mesures.vies < VIES && !sansFin && <span className="harpe-vies" role="img" aria-label={`${mesures.vies}/${VIES}`}>{Array.from({ length: VIES }, (_, i) => <svg key={i} viewBox="0 0 24 24" data-perdue={i >= mesures.vies || undefined}><path d="M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13Z" /></svg>)}</span>}
                  </>
                )}
                {genre === "souffle" && <strong>{mesures.inspire ? t.inspire : t.souffle}</strong>}
                {genre === "lumieres" && mesures.saut !== null && <strong>{mesures.saut ? t.esquive : t.ouf}</strong>}
                {genre === "lumieres" && mesures.saut === null && !mesures.lance && mesures.serie >= BELLE_SERIE && <strong>{t.serie(mesures.serie)}</strong>}
              </div>
            )}
            {phase === "jeu" && genre === "melodie" && !sansFin && (
              <button type="button" className="bouton harpe-reecouter" disabled={mesures.ecoute} onClick={() => reecouter(epreuve as Extract<Epreuve, { genre: "melodie" }>)}>{t.reecouter}</button>
            )}
            {phase === "jeu" && mesures.lance !== 0 && (
              <div className="harpe-lance">
                {[-1, 1].map((cote) => (
                  <button key={cote} type="button" data-libre={cote === mesures.lance || undefined} aria-label={cote === mesures.lance ? t.saute : t.gare} onPointerDown={() => esquiver(cote)} onClick={() => esquiver(cote)}>
                    {cote === mesures.lance ? (
                      <>
                        <svg viewBox="0 0 64 48" aria-hidden="true" style={cote > 0 ? { scale: "-1 1" } : undefined}><path d="M56 24H8M26 6 8 24l18 18" /></svg>
                        {t.saute}
                      </>
                    ) : <svg className="harpe-pointe" viewBox="0 0 40 200" aria-hidden="true"><path d="M20 0v150" /><path d="M4 142h32L20 196Z" /></svg>}
                  </button>
                ))}
              </div>
            )}

            {phase === "intro" && (
              <section className="harpe-carte">
                <Signe nom={nom} />
                <h2>{t.epreuves[nom].nom}</h2>
                <p>{forme > 0 ? t.variantes[nom][forme - 1] : t.epreuves[nom].aide}{nom === "lumieres" && regles(soir, niveau).lances > 0 && <> <strong>{t.gare}</strong></>}</p>
                <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={lancer}>{t.commencer}</button>
              </section>
            )}
            {phase === "pause" && (
              <section className="harpe-carte">
                <h2>{t.pause}</h2>
                <div className="actions">
                  <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={() => setPhase("jeu")}>{t.reprendre}</button>
                  <button type="button" className="bouton bouton-doux" onClick={retourner}>{t.arreter}</button>
                </div>
              </section>
            )}
            {phase === "chant" && epreuve?.genre === "melodie" && (
              <section className="harpe-carte">
                <h2>{t.notes(plusLongue(epreuve))}</h2>
                <p>{plusLongue(epreuve) > avant ? (avant > 0 ? commun.nouveauRecord(avant) : commun.premierRecord) : commun.record(avant)}</p>
                <div className="actions">
                  <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={chanter}>{t.rejouer}</button>
                  <button type="button" className="bouton bouton-doux" onClick={retourner}>{t.soirs}</button>
                </div>
              </section>
            )}
            {phase === "bilan" && (
              <section className="harpe-carte">
                <Etoiles nombre={etoiles} nom={commun.etoiles(etoiles)} />
                <h2>{etoiles > 0 ? t.apaise : t.agite}</h2>
                {etoiles > 0 && avant < SEUILS[0] && <p className="harpe-gain">{gagnees === SOIRS ? t.fin : t.corde}</p>}
                {etoiles > 0 ? <p className="harpe-verset">{typo(verset.texte)} <cite>{verset.reference}</cite></p> : <p>{t.essaie}</p>}
                {etoiles < SEUILS.length && <p className="harpe-manque">{t.encore(paix, SEUILS[etoiles])}</p>}
                {etoiles > 0 && soir + 1 < SOIRS && <p className="harpe-demain"><strong>{t.demain}</strong> · {annonce(soir + 1)}</p>}
                <div className="actions">
                  {etoiles > 0 && soir + 1 < SOIRS && <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={() => ouvrir(soir + 1)}>{t.suivant}</button>}
                  <button type="button" className={`bouton ${etoiles > 0 && soir + 1 < SOIRS ? "bouton-doux" : "bouton-rouge"}`} ref={etoiles > 0 && soir + 1 < SOIRS ? undefined : boutonRef} onClick={() => ouvrir(soir)}>{t.rejouer}</button>
                  <button type="button" className="bouton bouton-doux" onClick={retourner}>{t.soirs}</button>
                </div>
              </section>
            )}
            {phase === "soirs" && (
              <section className="harpe-carte harpe-soirs">
                <div className="harpe-methodes">{EPREUVES.map((e) => <Signe key={e} nom={e} titre={t.epreuves[e].nom} />)}</div>
                <ol>
                  {Array.from({ length: SOIRS }, (_, i) => {
                    const n = etoilesDe(soirees[i] ?? 0);
                    const ouvert = estOuvert(soirees, i);
                    return (
                      <li key={i}>
                        <button
                          type="button" disabled={!ouvert} data-gagnee={n > 0 || undefined} aria-current={i === soir ? "step" : undefined} style={{ "--corde": COULEURS[i % EPREUVES.length] } as React.CSSProperties}
                          aria-label={`${t.soir(i + 1, SOIRS)}, ${t.epreuves[epreuveDuSoir(i)].nom}, ${ouvert ? commun.etoiles(n) : t.ferme}`} onClick={() => ouvrir(i)}
                        >
                          {ouvert ? i + 1 : <svg className="harpe-cadenas" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" /></svg>}
                          {ouvert && <Etoiles nombre={n} />}
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <div className="actions">
                  <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={() => ouvrir(soir)}>{t.jouer}</button>
                  <button type="button" className="bouton bouton-doux harpe-chant" onClick={chanter} title={t.chantAide}>
                    <span>{t.chant}<small>{recordChant > 0 ? t.record(recordChant) : t.chantAide}</small></span>
                  </button>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </PageJeu>
  );
}
