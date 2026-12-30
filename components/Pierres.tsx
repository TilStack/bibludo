"use client";

import { type CSSProperties, type ComponentProps, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { deDroiteAGauche } from "@/lib/langues";
import { lettreTapee } from "@/lib/mots-meles";
import {
  ANGULAIRE, conseil, COTE, coupAgneau, creerPartie, type Dictionnaire, echanger, evaluer, indexerTresors, type Joueur, lettresPossibles,
  lireDictionnaire, type MotPose, type Partie, type Pierre, PLATEAU, pointsPierre, poser, POINTS_MAISON, POINTS_TRESOR, type Pose, PRIX_CONSEIL,
  rendre, type Tresor, type Tresors,
} from "@/lib/pierres";
import { melanger, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste, sonTic } from "@/lib/son";
import { ecrire, lire } from "@/lib/stockage";
import { typo } from "@/lib/texte";
import { useLangue, useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "pierres",
  jeu: "pierres",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

const CONSEILS = 3;
/** Le temps de voir que l'agneau réfléchit. */
const REFLEXION = 1100;
/** En dessous, le doigt a touché une pierre ; au-dessus, il la fait glisser. */
const GLISSE = 8;
const CLE_PARTIE = "bibludo.pierres.partie";

type Mode = "agneau" | "deux";

/** La partie en cours, gardée dans le navigateur pour la reprendre plus tard. */
interface Sauvegarde {
  langue: string;
  mode: Mode;
  niveau: Niveau;
  conseils: number;
  partie: Partie;
}

interface Curseur {
  case: number;
  vertical: boolean;
}

export function Pierres({ listes }: { listes: Tresor[][] }) {
  const { pierres: t, ponctuation } = useTextes();
  const langue = useLangue();
  const monte = useMonte();
  const { niveau } = useReglages();
  const tresors = useMemo(() => indexerTresors(listes), [listes]);
  const [dico, setDico] = useState<Dictionnaire | "echec" | null>(null);
  const [essai, setEssai] = useState(0);
  const [jeu, setJeu] = useState<Sauvegarde | null>(null);

  useEffect(() => {
    const abandon = new AbortController();
    fetch(`/mots/${langue}.txt`, { signal: abandon.signal })
      .then((reponse) => (reponse.ok ? reponse.text() : Promise.reject(new Error(String(reponse.status)))))
      .then((texte) => setDico(lireDictionnaire(texte, tresors.keys())))
      .catch(() => { if (!abandon.signal.aborted) setDico("echec"); });
    return () => abandon.abort();
  }, [langue, tresors, essai]);

  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;

  const commencer = (mode: Mode) => setJeu({ langue, mode, niveau, conseils: CONSEILS, partie: creerPartie(langue) });
  if (jeu && dico instanceof Map) {
    // Chaque nouvelle partie a un nouveau sac : son premier numéro suffit à repartir de zéro.
    return <Table key={jeu.partie.sac.map((p) => p.id).join()} depart={jeu} dico={dico} tresors={tresors} rejouer={() => commencer(jeu.mode)} />;
  }

  const gardee = lire<Sauvegarde | null>(CLE_PARTIE, null);
  const pret = dico instanceof Map;
  return (
    <PageJeu {...PAGE}>
      <section className="pierres-depart">
        <div>
          <h1 className="titre-jeu">{t.titre}</h1>
          <p>{typo(t.verset)} <cite>{t.reference}</cite></p>
        </div>
        <ul>
          {t.regles(POINTS_TRESOR, POINTS_MAISON).map((regle) => <li key={regle}>{regle}</li>)}
        </ul>
        {dico === "echec" ? (
          <div className="actions" role="alert">
            <p>{t.echec}</p>
            <button type="button" className="bouton bouton-rouge" onClick={() => { setDico(null); setEssai(essai + 1); }}>{t.reessayer}</button>
          </div>
        ) : (
          <div className="actions">
            {gardee?.langue === langue && (
              <button type="button" className="bouton bouton-rouge" disabled={!pret} onClick={() => setJeu(gardee)}>
                {t.reprendre}{ponctuation.virgule}{gardee.partie.scores.join(" – ")}
              </button>
            )}
            <button type="button" className={`bouton ${gardee?.langue === langue ? "bouton-doux" : "bouton-rouge"}`} disabled={!pret} onClick={() => commencer("agneau")}>{t.contreAgneau}</button>
            <button type="button" className="bouton bouton-jaune pierres-grand" disabled={!pret} onClick={() => commencer("deux")}>{t.aDeux}</button>
          </div>
        )}
        {dico === null && <p role="status">{t.attente}</p>}
      </section>
    </PageJeu>
  );
}

function Table({ depart, dico, tresors, rejouer }: { depart: Sauvegarde; dico: Dictionnaire; tresors: Tresors; rejouer: () => void }) {
  const { pierres: t, partie: commun, auNiveau, ponctuation } = useTextes();
  const langue = useLangue();
  const { mode, niveau } = depart;
  const seul = mode === "agneau";
  const [partie, setPartie] = useState(depart.partie);
  const [conseils, setConseils] = useState(depart.conseils);
  const [pose, setPose] = useState<Pose>([]);
  const [curseur, setCurseur] = useState<Curseur | null>(() =>
    depart.partie.cases.every((c) => c === null) ? { case: ANGULAIRE, vertical: false } : null);
  const [avis, setAvis] = useState<{ texte: string; etat?: "juste" | "faux" }>({ texte: t.depart });
  const [tresor, setTresor] = useState<Tresor | null>(null);
  /** Cases du dernier mot posé. */
  const [dernier, setDernier] = useState<number[]>([]);
  /** Pierres choisies pour l'échange, ou `null` hors de l'échange. */
  const [aRendre, setARendre] = useState<number[] | null>(null);
  /** À deux, la main reste cachée le temps de passer le téléphone. */
  const [cachee, setCachee] = useState(!seul);
  const [glisse, setGlisse] = useState<{ pierre: Pierre; x: number; y: number } | null>(null);
  const [record, setRecord] = useState<number | null>(null);
  const [fini, setFini] = useState(false);

  const plateauRef = useRef<HTMLDivElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const suiteRef = useRef<HTMLButtonElement>(null);

  const { tour, cases, sac, scores } = partie;
  /** Celui dont on voit la main : toujours le joueur contre l'agneau. */
  const joueur: Joueur = seul ? 0 : tour;
  const aMoi = !partie.finie && tour === joueur && !cachee;
  const noms = seul ? [t.toi, t.agneau] : [t.joueur(1), t.joueur(2)];
  const main = partie.mains[joueur];
  const enMain = main.filter((p) => !pose.some((x) => x.pierre.id === p.id));
  const sansLettre = pose.find((p) => !p.pierre.lettre);
  const complet = pose.length > 0 && !sansLettre;
  const coup = complet ? evaluer(langue, cases, pose, dico, tresors) : null;
  // Au niveau facile, un mot absent du dictionnaire se voit avant de le poser.
  const apercu = coup?.erreur === "inconnu" && niveau > 0 ? evaluer(langue, cases, pose, null, tresors) : coup;

  useEffect(() => {
    ecrire(CLE_PARTIE, partie.finie ? null : { langue, mode, niveau, conseils, partie } satisfies Sauvegarde);
  }, [langue, mode, niveau, conseils, partie]);

  // Sur un petit téléphone, le plateau monte en haut de l'écran pour laisser voir aussi les pierres et les boutons.
  useEffect(() => plateauRef.current?.scrollIntoView({ block: "start" }), []);

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (partie.finie || cachee) suiteRef.current?.focus({ preventScroll: true });
  }, [fini, partie.finie, cachee]);

  function finirTour(suite: Partie, texte: string, etat?: "juste") {
    setPartie(suite);
    setPose([]);
    setCurseur(null);
    setARendre(null);
    setAvis({ texte: suite.finie ? `${texte}${ponctuation.point}${t.finie}` : texte, etat });
    if (suite.finie) sonFin();
    else if (!seul) setCachee(true);
  }

  function annoncer(mots: MotPose[], points: number, maison: boolean, cible: Pose) {
    const trouve = mots.find((m) => m.tresor);
    setTresor(trouve ? tresors.get(trouve.mot)! : null);
    setDernier(cible.map((p) => p.case));
    return `${t.pose(noms[tour], mots.map((m) => m.mot).join(ponctuation.virgule), points)}${maison ? `${ponctuation.point}${t.maison(POINTS_MAISON)}` : ""}`;
  }

  const jouerAgneau = useEffectEvent(() => {
    const trouve = coupAgneau(langue, partie, dico, tresors, niveau);
    if (trouve) {
      sonTic();
      const texte = annoncer(trouve.mots, trouve.points, false, trouve.pose);
      return finirTour(poser(langue, partie, trouve.pose, trouve.points), texte);
    }
    setTresor(null);
    finirTour(echanger(langue, partie, partie.mains[tour].map((p) => p.id)), sac.length > 0 ? t.echange(noms[tour]) : t.passe(noms[tour]));
  });
  const tourAgneau = seul && tour === 1 && !partie.finie;
  useEffect(() => {
    if (!tourAgneau) return;
    const horloge = setTimeout(() => jouerAgneau(), REFLEXION);
    return () => clearTimeout(horloge);
  }, [tourAgneau]);

  function valider() {
    if (!aMoi || !coup) return;
    if (coup.erreur !== undefined) {
      sonFaux();
      return setAvis({ texte: coup.erreur === "inconnu" ? t.inconnu(coup.mots.join(ponctuation.virgule)) : t.erreurs[coup.erreur], etat: "faux" });
    }
    sonJuste();
    finirTour(poser(langue, partie, pose, coup.points), annoncer(coup.mots, coup.points, coup.maison, pose), "juste");
  }

  /** La prochaine case libre dans le sens du curseur. */
  function avancer({ case: c, vertical }: Curseur, prises: Pose): Curseur | null {
    const pas = vertical ? COTE : 1;
    for (let suite = c + pas; vertical ? suite < cases.length : suite % COTE !== 0; suite += pas) {
      if (!cases[suite] && !prises.some((p) => p.case === suite)) return { case: suite, vertical };
    }
    return null;
  }

  /** Pose une pierre de la main, ou déplace une pierre du mot en cours. */
  function placer(pierre: Pierre, c: number, suivre: boolean) {
    if (!aMoi || cases[c] || pose.some((p) => p.case === c && p.pierre.id !== pierre.id)) return;
    const suite = [...pose.filter((p) => p.pierre.id !== pierre.id), { case: c, pierre }];
    setPose(suite);
    setAvis({ texte: "" });
    sonTic();
    if (suivre) setCurseur(avancer({ case: c, vertical: curseur?.vertical ?? false }, suite));
  }

  function reprendre(id: number) {
    const retiree = pose.find((p) => p.pierre.id === id);
    if (!retiree) return;
    setPose(pose.filter((p) => p !== retiree));
    setCurseur({ case: retiree.case, vertical: curseur?.vertical ?? false });
  }

  function toucherPierre(pierre: Pierre) {
    if (aRendre) return setARendre(aRendre.includes(pierre.id) ? aRendre.filter((id) => id !== pierre.id) : [...aRendre, pierre.id]);
    if (!aMoi) return;
    if (!curseur) return setAvis({ texte: t.choisirCase });
    placer(pierre, curseur.case, true);
  }

  function toucherCase(c: number) {
    if (!aMoi || aRendre || cases[c]) return;
    const posee = pose.find((p) => p.case === c);
    if (posee) return reprendre(posee.pierre.id);
    // Un second toucher sur la même case change de sens.
    setCurseur({ case: c, vertical: curseur?.case === c ? !curseur.vertical : (curseur?.vertical ?? false) });
  }

  /** Une pierre se fait glisser depuis la main comme depuis le plateau. */
  const glissade = (pierre: Pierre) => ({
    glisser: (x: number, y: number) => { if (aMoi && !aRendre) setGlisse({ pierre, x, y }); },
    lacher(x: number, y: number) {
      if (!glisse) return;
      setGlisse(null);
      const cible = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-case]")?.dataset.case;
      if (cible === undefined) reprendre(pierre.id);
      else placer(pierre, Number(cible), true);
    },
    annuler: () => setGlisse(null),
  });

  function choisirLettre(lettre: string) {
    setPose(pose.map((p) => (p === sansLettre ? { ...p, pierre: { ...p.pierre, lettre } } : p)));
  }

  function demanderConseil() {
    const trouve = conseil(langue, partie, dico, tresors);
    if (!trouve) return setAvis({ texte: t.sansConseil });
    setConseils(conseils - 1);
    setPartie({ ...partie, scores: [Math.max(0, scores[0] - PRIX_CONSEIL), scores[1]] });
    setPose(trouve.pose);
    setCurseur(null);
    setAvis({ texte: t.conseil(trouve.mots[0].mot, PRIX_CONSEIL) });
  }

  function confirmerEchange() {
    if (!aRendre) return;
    setTresor(null);
    finirTour(echanger(langue, partie, aRendre), aRendre.length > 0 && sac.length > 0 ? t.echange(noms[tour]) : t.passe(noms[tour]));
  }

  const surTouche = useEffectEvent((e: KeyboardEvent) => {
    if (!aMoi || aRendre || e.ctrlKey || e.metaKey || e.altKey) return;
    const lettre = lettreTapee(e.key, langue);
    if (sansLettre) {
      if (lettre) choisirLettre(lettre);
      else if (e.key === "Escape") reprendre(sansLettre.pierre.id);
      return;
    }
    if (lettre && curseur) {
      const pierre = enMain.find((p) => p.lettre === lettre);
      const blanche = enMain.find((p) => p.blanche);
      if (pierre) placer(pierre, curseur.case, true);
      else if (blanche) placer({ ...blanche, lettre }, curseur.case, true);
      return;
    }
    if (e.key === "Backspace" && pose.length > 0) {
      e.preventDefault();
      return reprendre(pose[pose.length - 1].pierre.id);
    }
    const surPlateau = document.activeElement === document.body || document.activeElement?.closest("[data-case]");
    if (!surPlateau) return;
    if (e.key === "Enter" && complet) {
      e.preventDefault();
      return valider();
    }
    const fleche = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (!fleche) return;
    e.preventDefault();
    const depuis = curseur?.case ?? ANGULAIRE;
    const x = (depuis % COTE) + (deDroiteAGauche(langue) ? -fleche[0] : fleche[0]);
    const y = Math.floor(depuis / COTE) + fleche[1];
    if (x >= 0 && y >= 0 && x < COTE && y < COTE) setCurseur({ case: y * COTE + x, vertical: fleche[1] !== 0 });
  });
  useEffect(() => {
    const ecouter = (e: KeyboardEvent) => surTouche(e);
    addEventListener("keydown", ecouter);
    return () => removeEventListener("keydown", ecouter);
  }, []);

  if (fini) {
    const [a, b] = scores;
    const titre = a === b ? t.egalite : t.gagne(seul && a > b ? 0 : seul ? 1 : a > b ? 2 : 3);
    return (
      <PageJeu {...PAGE}>
        <Resultat
          titreRef={titreRef} points={a} maximum={a} record={record ?? undefined} rejouer={rejouer}
          titre={titre} gagnees={!seul || a > b ? 3 : a >= b * 0.7 ? 2 : a > 0 ? 1 : 0}
        >
          {t.score(noms[0], a)}{ponctuation.virgule}{t.score(noms[1], b)}{seul && <>{ponctuation.virgule}{auNiveau(niveau)}</>}{ponctuation.point}
          {typo(t.verset)} <strong>{t.reference}</strong>
        </Resultat>
      </PageJeu>
    );
  }

  const pierreVue = (pierre: Pierre) => (
    <>
      {pierre.lettre || "\u00a0"}
      <small>{pointsPierre(langue, pierre) || ""}</small>
    </>
  );
  const nomPierre = (pierre: Pierre) => (pierre.lettre ? `${pierre.lettre}${ponctuation.virgule}${commun.points(pointsPierre(langue, pierre))}` : t.pierreBlanche);

  return (
    <PageJeu {...PAGE}>
      <h1 className="invisible">{t.titre}</h1>
      <div className="pierres-duo">
        <div className="pierres-plateau" ref={plateauRef} role="group" aria-label={t.plateau}>
          {cases.map((fixe, c) => {
            const posee = pose.find((p) => p.case === c)?.pierre;
            const pierre = fixe ?? posee;
            const prime = PLATEAU[c];
            const actif = aMoi && !aRendre && curseur?.case === c;
            const contenu = pierre ? pierre.lettre || t.pierreBlanche : c === ANGULAIRE ? t.angulaire : prime ? t.primes[prime] : t.vide;
            return (
              <Touchable
                key={c} toucher={() => toucherCase(c)} glissade={posee && glissade(posee)} data-case={c} data-prime={pierre ? undefined : c === ANGULAIRE ? "angulaire" : prime}
                data-pierre={fixe ? "fixe" : posee ? "posee" : undefined} data-blanche={pierre?.blanche}
                data-dernier={(fixe && dernier.includes(c)) || undefined} data-sens={actif ? (curseur.vertical ? "bas" : "droite") : undefined}
                aria-current={actif ? "true" : undefined} tabIndex={c === (curseur?.case ?? ANGULAIRE) ? 0 : -1}
                aria-label={commun.caseGrille(contenu, Math.floor(c / COTE) + 1, (c % COTE) + 1)}
              >
                {pierre ? pierreVue(pierre) : actif ? null : c === ANGULAIRE ? <Angulaire /> : prime && t.sigles[prime]}
              </Touchable>
            );
          })}
        </div>

        <div className="pierres-cote">
          <div className="pierres-scores">
            {noms.map((nom, i) => (
              <div key={nom} data-tour={(!partie.finie && tour === i) || undefined}>
                {seul && i === 1 && <Mascotte pose={tourAgneau ? "reflechir" : "montrer"} />}
                <span>{nom}</span>
                <strong>{scores[i]}</strong>
              </div>
            ))}
            <div className="pierres-sac"><span>{t.sac}</span><strong>{sac.length}</strong></div>
          </div>

          <div className="pierres-avis" role="status" data-etat={avis.etat}>
            <p>{typo(apercu?.erreur === "inconnu" && !avis.texte ? t.inconnu(apercu.mots.join(ponctuation.virgule)) : tourAgneau && !tresor ? `${avis.texte}${ponctuation.point}${t.reflechit}` : avis.texte || t.depart)}</p>
            {tresor && (
              <p className="pierres-tresor">
                <strong>{t.tresor(tresor.mot, POINTS_TRESOR)}</strong> {typo(tresor.indice)}{ponctuation.virgule}{tresor.reference}
              </p>
            )}
          </div>

          {partie.finie ? (
            <button
              type="button" className="bouton bouton-rouge" ref={suiteRef}
              onClick={() => { if (seul) setRecord(enregistrerScore("pierres", niveau, scores[0])); setFini(true); }}
            >
              {commun.resultat}
            </button>
          ) : cachee ? (
            <div className="pierres-passer">
              <strong>{t.passer(noms[tour])}</strong>
              <button type="button" className="bouton bouton-rouge" ref={suiteRef} onClick={() => setCachee(false)}>{t.pret}</button>
            </div>
          ) : (
            <>
              <div className="pierres-main" role="group" aria-label={t.main}>
                {main.map((pierre) => {
                  const prise = !enMain.includes(pierre);
                  return (
                    <Touchable
                      key={pierre.id} toucher={() => toucherPierre(pierre)} glissade={glissade(pierre)} disabled={prise} data-pierre="main" data-blanche={pierre.blanche} aria-label={nomPierre(pierre)}
                      data-glisse={glisse?.pierre.id === pierre.id || undefined}
                      aria-pressed={aRendre ? aRendre.includes(pierre.id) : undefined}
                    >
                      {!prise && pierreVue(pierre)}
                    </Touchable>
                  );
                })}
              </div>
              {aRendre ? (
                <div className="actions">
                  <button type="button" className="bouton bouton-rouge" onClick={confirmerEchange}>
                    {aRendre.length > 0 && sac.length > 0 ? t.confirmer(Math.min(aRendre.length, sac.length)) : t.passerTour}
                  </button>
                  <button type="button" className="bouton bouton-clair" onClick={() => { setARendre(null); setAvis({ texte: "" }); }}>{t.annuler}</button>
                </div>
              ) : (
                <div className="actions">
                  <button type="button" className="bouton bouton-rouge" disabled={!aMoi || !complet} onClick={valider}>
                    {apercu && apercu.erreur === undefined ? t.valider(apercu.points) : t.valider(null)}
                  </button>
                  {pose.length > 0 ? (
                    <button type="button" className="bouton bouton-clair" onClick={() => { setPose([]); setCurseur({ case: pose[0].case, vertical: curseur?.vertical ?? false }); setAvis({ texte: "" }); }}>{t.toutReprendre}</button>
                  ) : (
                    <button
                      type="button" className="bouton bouton-clair"
                      onClick={() => setPartie({ ...partie, mains: joueur === 0 ? [melanger(main), partie.mains[1]] : [partie.mains[0], melanger(main)] })}
                    >
                      {t.melanger}
                    </button>
                  )}
                  <button
                    type="button" className="bouton bouton-clair" disabled={!aMoi}
                    onClick={() => { setPose([]); setARendre([]); setAvis({ texte: sac.length > 0 ? t.aideEchange : t.sacVide }); }}
                  >
                    {sac.length > 0 ? t.echanger : t.passerTour}
                  </button>
                  {seul && <button type="button" className="bouton bouton-jaune" disabled={!aMoi || conseils === 0} onClick={demanderConseil}>{t.demander(conseils)}</button>}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {sansLettre && !glisse && (
        <div className="pierres-lettres" role="dialog" aria-modal="true" aria-label={t.choisirLettre}>
          <div>
            <strong>{t.choisirLettre}</strong>
            <p>{typo(t.versetBlanche)} <cite>{t.referenceBlanche}</cite></p>
            <div className="pierres-alphabet">
              {lettresPossibles(langue).map((l, i) => <button key={l} type="button" autoFocus={i === 0} onClick={() => choisirLettre(l)}>{l}</button>)}
            </div>
            <button type="button" className="bouton bouton-doux" onClick={() => reprendre(sansLettre.pierre.id)}>{t.annuler}</button>
          </div>
        </div>
      )}
      {glisse && (
        <div className="pierres-glisse" data-pierre="main" data-blanche={glisse.pierre.blanche} aria-hidden="true" style={{ "--x": `${glisse.x}px`, "--y": `${glisse.y}px` } as CSSProperties}>
          {pierreVue(rendre(glisse.pierre))}
        </div>
      )}
    </PageJeu>
  );
}

interface Glissade {
  glisser: (x: number, y: number) => void;
  lacher: (x: number, y: number) => void;
  annuler: () => void;
}

/** Un bouton qui se touche, et qui se fait glisser s'il porte une pierre. */
function Touchable({ toucher, glissade, ...reste }: Omit<ComponentProps<"button">, "onClick"> & { toucher: () => void; glissade?: Glissade }) {
  const appui = useRef<{ x: number; y: number; bouge: boolean } | null>(null);
  return (
    <button
      type="button" {...reste}
      onPointerDown={(e) => {
        appui.current = glissade ? { x: e.clientX, y: e.clientY, bouge: false } : null;
        if (glissade) e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const debut = appui.current;
        if (!debut || e.buttons === 0) return;
        if (!debut.bouge && Math.hypot(e.clientX - debut.x, e.clientY - debut.y) < GLISSE) return;
        debut.bouge = true;
        glissade?.glisser(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => { if (appui.current?.bouge) glissade?.lacher(e.clientX, e.clientY); }}
      onPointerCancel={() => {
        appui.current = null;
        glissade?.annuler();
      }}
      onClick={() => {
        // Le navigateur envoie aussi un clic à la fin d'une glissade.
        const bouge = appui.current?.bouge;
        appui.current = null;
        if (!bouge) toucher();
      }}
    />
  );
}

/** La pierre angulaire, au milieu du plateau. */
const Angulaire = () => (
  <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5l4.4 9.6 10.4 1.2-7.7 7.1 2.1 10.3-9.2-5.2-9.2 5.2 2.1-10.3-7.7-7.1 10.4-1.2z" /></svg>
);
