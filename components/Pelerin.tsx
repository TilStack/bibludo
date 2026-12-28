"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  avancer, calculerPoints, commencer, type Etape, type EtapeJouable, etapeOuverte, ETAPES, etapeSortie, type Evenement, HAUTEUR_MONDE, type Parcours,
  PARCOURS, PAS, type Partie as UnePartie, REGLES, scoreMaximum,
} from "@/lib/pelerin";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { useSorti } from "@/lib/sortie";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonBoue, sonFaux, sonFin, sonJuste, sonLibre, sonLumiere, sonSaut } from "@/lib/son";
import { typo } from "@/lib/texte";
import { IconeCoeur } from "./decors/Ciel";
import { dessiner, type Effet, effetFini } from "./decors/pelerin";
import { Lien, useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "pelerin",
  jeu: "pelerin",
  decor: ["M0 90Q300 10 700 80T1440 40V170H0Z", "M0 130Q420 70 860 126T1440 100V170H0Z"],
} as const;

/** Un appareil lent ralentit le jeu au lieu de sauter des obstacles. */
const RETARD_MAXIMUM = 0.1;
/** Plus de détail ne se verrait pas et fatiguerait les petits téléphones. */
const DENSITE_MAXIMUM = 2;
/** Le temps de lire une phrase, en secondes. */
const lecture = (texte: string) => Math.min(9, 3 + texte.length * (/\p{Script=Han}/u.test(texte) ? 0.12 : 0.045));

const TOUCHES_SAUT = ["Space", "ArrowUp", "KeyW"];

export interface Verset { id: string; texte: string; reference: string }
type Phase = "pret" | "jeu" | "pause" | "perdu" | "arrivee";
interface Bulle { nom?: string; texte: string; reference?: string; etat?: "juste" | "faux" }

export function Pelerin({ versets }: { versets: Verset[] }) {
  const t = useTextes().pelerin;
  const monte = useMonte();
  const { niveau } = useReglages();
  const sorti = useSorti("pelerin");

  // Le niveau choisi et les étapes finies ne sont connus que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  if (!sorti && !etapeOuverte(etapeDemandee() as Etape, [], etapeDemandee())) return <Attente />;
  return <Voyage versets={versets} niveau={niveau} />;
}

/** Avant la sortie : la date. Une étape demandée dans l'adresse s'ouvre quand même, pour l'essayer. */
function Attente() {
  const { jeux, catalogue, site } = useTextes();
  return (
    <PageJeu {...PAGE}>
      <section className="resultat">
        <Mascotte pose="saluer" />
        <h1>{catalogue.disponible}</h1>
        <p>{jeux.pelerin.texte}</p>
        <div className="actions"><Lien href="/jeux" className="bouton bouton-rouge">{site.tousLesJeux}</Lien></div>
      </section>
    </PageJeu>
  );
}

/** L'étape demandée dans l'adresse, comme `/jeux/pelerin#croix`. */
const etapeDemandee = () => location.hash.slice(1);

/** La première étape ouverte qui n'est pas finie, sinon la dernière ouverte. */
function etapeDeDepart(): EtapeJouable {
  const finies = dejaVus("pelerin");
  const ouvertes = ETAPES.filter((etape) => etapeOuverte(etape, finies, etapeDemandee()));
  return ouvertes.find((etape) => etape === etapeDemandee()) ?? ouvertes.find((etape) => !finies.includes(etape)) ?? ouvertes[ouvertes.length - 1];
}

function Voyage({ versets, niveau }: { versets: Verset[]; niveau: Niveau }) {
  const [{ etape, numero, premiere }, setCourante] = useState(() => ({ etape: etapeDeDepart(), numero: 0, premiere: true }));
  return (
    <Partie
      key={numero}
      versets={versets}
      niveau={niveau}
      etape={etape}
      premiere={premiere}
      rejouer={() => setCourante({ etape, numero: numero + 1, premiere: false })}
      choisir={(autre) => {
        setCourante({ etape: autre, numero: numero + 1, premiere: true });
        scrollTo({ top: 0 });
      }}
    />
  );
}

const mesurer = (partie: UnePartie, parcours: Parcours) => ({
  coeurs: partie.coeurs,
  lumieres: partie.lumieres.filter(Boolean).length,
  rouleaux: parcours.rouleaux.filter((_, i) => partie.rouleaux[i]).map((r) => r.id),
  points: calculerPoints(partie),
  attend: partie.attend && partie.delivrance === 0,
  dort: partie.sommeil > 0,
});

interface PropsPartie {
  versets: Verset[];
  niveau: Niveau;
  etape: EtapeJouable;
  /** On raconte l'étape avant la première partie, pas quand le joueur recommence. */
  premiere: boolean;
  rejouer: () => void;
  choisir: (etape: EtapeJouable) => void;
}

function Partie({ versets, niveau, etape, premiere, rejouer, choisir }: PropsPartie) {
  const { pelerin: t, auNiveau, ponctuation, catalogue } = useTextes();
  const parcours = PARCOURS[etape];
  const recit = t.recit[etape];
  const rang = ETAPES.indexOf(etape);
  const [phase, setPhase] = useState<Phase>(premiere ? "pret" : "jeu");
  /** Ce que la page affiche de la partie. Le reste vit dans `partie`, hors de React, et change soixante fois par seconde. */
  const [mesures, setMesures] = useState(() => mesurer(commencer(parcours, niveau), parcours));
  const [bulle, setBulle] = useState<Bulle | null>(null);
  const [record, setRecord] = useState(0);

  const partie = useRef<UnePartie | null>(null);
  /** Vrai depuis que le joueur a touché l'écran, jusqu'au pas de calcul qui en tient compte. */
  const saut = useRef(false);
  const effets = useRef<Effet[]>([]);
  const finBulle = useRef(0);
  /** Les phrases qui attendent la fin de celle qui est affichée. */
  const suivantes = useRef<Bulle[]>([]);
  const toile = useRef<HTMLCanvasElement>(null);
  const agneau = useRef<HTMLImageElement | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);

  const regles = REGLES[niveau];
  const verset = (id: string) => versets.find((v) => v.id === id)!;
  const citer = (id: string): Bulle => {
    const { texte, reference } = verset(id);
    return { texte: typo(texte), reference, etat: "juste" };
  };

  useEffect(() => {
    const image = new Image();
    image.src = "/mascotte/montrer.webp";
    image.onload = () => { agneau.current = image; };
  }, []);

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (phase === "jeu") sceneRef.current?.focus({ preventScroll: true });
    else if (phase === "arrivee") {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (phase !== "pret") boutonRef.current?.focus({ preventScroll: true });
  }, [phase]);

  function afficher(message: Bulle) {
    setBulle(message);
    finBulle.current = (partie.current?.temps ?? 0) + lecture(message.texte);
  }

  function dire(...messages: Bulle[]) {
    const [message, ...suite] = messages;
    suivantes.current = suite;
    afficher(message);
  }

  /** Laisse le temps de lire un verset avant de parler d'autre chose. */
  function direEnsuite(message: Bulle) {
    if (bulle?.reference || suivantes.current.length > 0) suivantes.current.push(message);
    else dire(message);
  }

  function reagir(evenement: Evenement, p: UnePartie) {
    const effet = (genre: Effet["genre"], y = p.y - 20) => effets.current.push({ genre, x: p.x, y, depuis: p.temps });
    switch (evenement.genre) {
      case "saut": return sonSaut();
      case "lumiere":
        effet("eclat");
        return sonLumiere();
      case "rouleau": {
        effet("eclat");
        sonJuste();
        return dire(citer(evenement.id));
      }
      case "rencontre": {
        const { qui } = parcours.rencontres.find((r) => r.id === evenement.id)!;
        return direEnsuite({ nom: t.personnages[qui], texte: t.paroles[evenement.id as keyof typeof t.paroles] });
      }
      case "boue":
        effet("boue", p.y);
        sonBoue();
        return dire({ texte: t.boue, etat: "faux" });
      case "secours":
        sonFaux();
        return dire(parcours.fond === "boue" ? { nom: t.personnages.secourable, texte: t.secours } : { nom: t.personnages.agneau, texte: t.ravin });
      case "touche":
        sonFaux();
        return dire({ texte: t.touche, etat: "faux" });
      case "ronces":
        sonFaux();
        return dire({ texte: t.ronces, etat: "faux" });
      case "liberation":
        sonLibre();
        return dire({ nom: t.personnages.lumiere, texte: t.liberation }, citer("libre"));
      case "rocher":
      case "lion":
        sonFaux();
        return dire({ texte: t[evenement.genre], etat: "faux" });
      case "sommeil": return dire(citer("reveil"));
      case "reveil":
        effet("eclat");
        sonJuste();
        return setBulle(null);
      case "retard":
        sonFaux();
        return dire({ texte: t.retard, etat: "faux" });
      case "dissipe":
        effet("fumee");
        sonJuste();
        return bulle?.reference || suivantes.current.length > 0 ? undefined : dire({ texte: t.dissipe, etat: "juste" });
      case "perdu": return setPhase("perdu");
      case "arrivee":
        sonFin();
        marquerVu("pelerin", etape);
        setRecord(enregistrerScore(`pelerin.${etape}`, niveau, calculerPoints(p)));
        return setPhase("arrivee");
    }
  }

  const passer = useEffectEvent(() => {
    const p = (partie.current ??= commencer(parcours, niveau));
    const evenements = avancer(p, parcours, niveau, saut.current);
    saut.current = false;
    evenements.forEach((evenement) => reagir(evenement, p));
    if (evenements.length > 0 || mesurer(p, parcours).attend !== mesures.attend) setMesures(mesurer(p, parcours));
    if (bulle && p.temps > finBulle.current) {
      const prochaine = suivantes.current.shift();
      if (prochaine) afficher(prochaine);
      else setBulle(null);
    }
    effets.current = effets.current.filter((effet) => !effetFini(effet, p.temps));
    return p;
  });

  const enJeu = phase === "jeu" || phase === "pause" || phase === "perdu";
  useEffect(() => {
    const canevas = toile.current;
    const contexte = canevas?.getContext("2d");
    if (!enJeu || !canevas || !contexte) return;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let p = (partie.current ??= commencer(parcours, niveau));
    let ancien = { x: p.x, y: p.y, vue: p.vue, temps: p.temps };
    let reste = 0;

    function peindre(part: number) {
      const echelle = canevas!.height / HAUTEUR_MONDE;
      contexte!.setTransform(echelle, 0, 0, echelle, 0, 0);
      const lisser = (cle: "x" | "y" | "vue" | "temps") => ancien[cle] + (p[cle] - ancien[cle]) * part;
      dessiner(contexte!, {
        parcours, partie: p, niveau, x: lisser("x"), y: lisser("y"), vue: lisser("vue"), temps: lisser("temps"),
        largeur: canevas!.width / echelle, effets: effets.current, agneau: agneau.current, calme,
      });
    }

    const surTaille = new ResizeObserver(() => {
      // Le canevas vient d'être retiré de la page.
      if (canevas.clientHeight === 0) return;
      const densite = Math.min(DENSITE_MAXIMUM, devicePixelRatio);
      canevas.width = Math.round(canevas.clientWidth * densite);
      canevas.height = Math.round(canevas.clientHeight * densite);
      peindre(1);
    });
    surTaille.observe(canevas);
    if (phase !== "jeu") return () => surTaille.disconnect();

    let avant: number | null = null;
    let image = requestAnimationFrame(function animer(maintenant) {
      reste += Math.min(RETARD_MAXIMUM, (maintenant - (avant ?? maintenant)) / 1000);
      avant = maintenant;
      while (reste >= PAS && !p.finie) {
        ancien = { x: p.x, y: p.y, vue: p.vue, temps: p.temps };
        p = passer();
        // Ramené à l'abri : il n'y glisse pas, il y est.
        if (Math.abs(p.x - ancien.x) + Math.abs(p.y - ancien.y) > 20) ancien = { x: p.x, y: p.y, vue: p.vue, temps: p.temps };
        reste -= PAS;
      }
      peindre(p.finie ? 1 : reste / PAS);
      image = requestAnimationFrame(animer);
    });
    return () => {
      cancelAnimationFrame(image);
      surTaille.disconnect();
    };
  }, [enJeu, phase, niveau, parcours]);

  // Toucher n'importe où fait sauter, sauf sur un bouton ou un lien.
  useEffect(() => {
    if (phase !== "jeu") return;
    const surBouton = (e: Event) => e.target instanceof Element && e.target.closest("button, a") !== null;
    const arreter = () => setPhase("pause");
    const toucher = (e: PointerEvent) => { if (e.button === 0 && !surBouton(e)) saut.current = true; };
    const appuyer = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyP" || e.code === "Escape") return arreter();
      if (!TOUCHES_SAUT.includes(e.code) || (e.code === "Space" && surBouton(e))) return;
      e.preventDefault();
      if (!e.repeat) saut.current = true;
    };
    const surOnglet = () => { if (document.hidden) arreter(); };
    addEventListener("pointerdown", toucher);
    addEventListener("keydown", appuyer);
    addEventListener("blur", arreter);
    document.addEventListener("visibilitychange", surOnglet);
    return () => {
      removeEventListener("pointerdown", toucher);
      removeEventListener("keydown", appuyer);
      removeEventListener("blur", arreter);
      document.removeEventListener("visibilitychange", surOnglet);
      saut.current = false;
    };
  }, [phase]);

  // Finir une étape ouvre la suivante : on relit la progression à chaque affichage de la liste.
  const liste = phase === "pret" || phase === "arrivee";
  const finies = liste ? dejaVus("pelerin") : [];
  const ouverte = (une: Etape) => etapeOuverte(une, finies, etapeDemandee());
  const etapes = liste && (
    <section className="pelerin-voyage">
      <h2>{t.voyage}</h2>
      <ol>
        {ETAPES.map((une, i) => {
          const ici = une === etape && phase === "pret";
          return (
            <li key={une} data-ouverte={ouverte(une) || undefined} data-finie={finies.includes(une) || undefined}>
              {ouverte(une) ? (
                <button type="button" aria-current={ici ? "step" : undefined} onClick={() => { if (!ici) choisir(une); }}>{t.etapes[i]}</button>
              ) : (
                <>
                  <span>{t.etapes[i]}</span>
                  <small>{etapeSortie(une) ? t.fermee(i) : catalogue.bientot}</small>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );

  if (phase === "pret") {
    return (
      <PageJeu {...PAGE}>
        <div>
          <h1 className="titre-jeu">{t.etapes[rang]}</h1>
          <p className="progression">{t.rang(rang + 1, ETAPES.length)}</p>
        </div>
        <section className="pelerin-depart">
          <p className="pelerin-histoire">{recit.histoire}</p>
          <p>{recit.regles[niveau]}</p>
          <p className="pelerin-aide-tactile">{t.tactile}</p>
          <p className="pelerin-aide-clavier">{t.clavier}</p>
          <button type="button" className="bouton bouton-rouge" onClick={() => setPhase("jeu")}>{t.partir}</button>
        </section>
        {etapes}
      </PageJeu>
    );
  }

  const { coeurs, lumieres, rouleaux, points, attend, dort } = mesures;
  if (phase === "arrivee") {
    const trouves = [...parcours.versets, ...rouleaux].map(verset);
    const suivante = ETAPES[rang + 1];
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={scoreMaximum(parcours, niveau)} record={record} rejouer={rejouer}
          actions={etapeOuverte(suivante, finies, etapeDemandee()) && (
            <button type="button" className="bouton bouton-vert" onClick={() => choisir(suivante)}>{t.suivante}</button>
          )}
        >
          {recit.fin}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{recit.suite}
        </Resultat>
        <section className="pelerin-versets">
          <h2>{t.trouves}</h2>
          <ul>{trouves.map((v) => <li key={v.id}>{typo(v.texte)} <cite>{v.reference}</cite></li>)}</ul>
        </section>
        {etapes}
      </PageJeu>
    );
  }

  const nombreLumieres = parcours.lumieres.length;
  return (
    <PageJeu {...PAGE} points={points}>
      <div className="pelerin">
        <h1 className="invisible">{t.etapes[rang]}</h1>
        <div className="pelerin-etat">
          <span className="ballons-vies" role="img" aria-label={t.coeurs(coeurs, regles.coeurs)}>
            {Array.from({ length: regles.coeurs }, (_, i) => <IconeCoeur key={i} perdu={i >= coeurs} />)}
          </span>
          <span role="img" aria-label={t.lumieres(lumieres, nombreLumieres)}>
            <svg width="22" height="26" viewBox="0 0 22 26"><path d="M11 1Q24 14 11 25Q-2 14 11 1z" fill="#ffc629" stroke="#8a5a00" strokeWidth="1.5" /></svg>
            {lumieres}/{nombreLumieres}
          </span>
          <span role="img" aria-label={t.rouleaux(rouleaux.length, parcours.rouleaux.length)}>
            <svg width="24" height="26" viewBox="0 0 24 26"><path d="M4 3h16v20H4z" fill="#fff3d6" /><path d="M8 9h8M8 13h8M8 17h5" stroke="#c79a5b" strokeWidth="2" /><path d="M2 3h20M2 23h20" stroke="#d23a22" strokeWidth="4" strokeLinecap="round" /></svg>
            {rouleaux.length}/{parcours.rouleaux.length}
          </span>
          <button type="button" className="rond" aria-label={t.pause} disabled={phase !== "jeu"} onClick={() => setPhase("pause")}>
            <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3v14M14 3v14" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="pelerin-scene" ref={sceneRef} tabIndex={-1} role="group" aria-label={t.scene}>
          <canvas ref={toile} aria-hidden="true" />
          <div role="status" className="pelerin-parole">
            {bulle && phase === "jeu" && (
              <p key={bulle.texte} data-etat={bulle.etat}>
                {bulle.nom && <strong>{bulle.nom}</strong>}
                {bulle.texte}
                {bulle.reference && <> <cite>{bulle.reference}</cite></>}
              </p>
            )}
          </div>
          {attend && phase === "jeu" && <p className="pelerin-repartir">{t.repartir}</p>}
          {dort && phase === "jeu" && <p className="pelerin-repartir">{t.reveiller}</p>}
          {phase !== "jeu" && (
            <div className="pelerin-arret">
              <section>
                <h2>{phase === "pause" ? t.pause : t.perdu}</h2>
                {phase === "perdu" && <p>{t.perduTexte}</p>}
                <div className="actions">
                  {phase === "pause" && <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={() => setPhase("jeu")}>{t.reprendre}</button>}
                  <button type="button" className={phase === "pause" ? "bouton bouton-doux" : "bouton bouton-rouge"} ref={phase === "perdu" ? boutonRef : undefined} onClick={rejouer}>{t.recommencer}</button>
                  {phase === "perdu" && <Lien href="/jeux" className="bouton bouton-doux">{t.quitter}</Lien>}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
    </PageJeu>
  );
}
