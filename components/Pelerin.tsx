"use client";

import { type PointerEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  avancer, calculerPoints, type Commandes, commencer, ETAPES, type Evenement, HAUTEUR_MONDE, PARCOURS, PAS, type Partie as UnePartie, REGLES,
  relever, scoreMaximum,
} from "@/lib/pelerin";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore, marquerVu } from "@/lib/scores";
import { sonBoue, sonFaux, sonFin, sonJuste, sonLumiere, sonSaut } from "@/lib/son";
import { typo } from "@/lib/texte";
import { IconeCoeur } from "./decors/Ciel";
import { dessiner, type Effet, effetFini } from "./decors/pelerin";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "pelerin",
  jeu: "pelerin",
  decor: ["M0 90Q300 10 700 80T1440 40V170H0Z", "M0 130Q420 70 860 126T1440 100V170H0Z"],
} as const;

const ETAPE = "bourbier";
const parcours = PARCOURS[ETAPE]!;

/** Un appareil lent ralentit le jeu au lieu de sauter des obstacles. */
const RETARD_MAXIMUM = 0.1;
/** Plus de détail ne se verrait pas et fatiguerait les petits téléphones. */
const DENSITE_MAXIMUM = 2;
/** Le temps de lire une phrase, en secondes. */
const lecture = (texte: string) => Math.min(9, 3 + texte.length * (/\p{Script=Han}/u.test(texte) ? 0.12 : 0.045));

const TOUCHES: Record<string, keyof Commandes> = {
  ArrowLeft: "gauche", KeyA: "gauche", ArrowRight: "droite", KeyD: "droite", ArrowUp: "saut", KeyW: "saut", Space: "saut",
};

export interface Verset { id: string; texte: string; reference: string }
type Phase = "pret" | "jeu" | "pause" | "perdu" | "arrivee";
interface Bulle { nom?: string; texte: string; reference?: string; etat?: "juste" | "faux" }

export function Pelerin({ versets }: { versets: Verset[] }) {
  const t = useTextes().pelerin;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le niveau choisi et les préférences de l'appareil ne sont connus que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} versets={versets} niveau={niveau} premiere={numero === 0} rejouer={() => setNumero(numero + 1)} />;
}

const mesurer = (partie: UnePartie) => ({
  coeurs: partie.coeurs,
  lumieres: partie.lumieres.filter(Boolean).length,
  rouleaux: parcours.rouleaux.filter((_, i) => partie.rouleaux[i]).map((r) => r.id),
  points: calculerPoints(partie),
});

function Partie({ versets, niveau, premiere, rejouer }: { versets: Verset[]; niveau: Niveau; premiere: boolean; rejouer: () => void }) {
  const { pelerin: t, auNiveau, ponctuation, catalogue } = useTextes();
  const [phase, setPhase] = useState<Phase>(premiere ? "pret" : "jeu");
  /** Ce que la page affiche de la partie. Le reste vit dans `partie`, hors de React, et change soixante fois par seconde. */
  const [mesures, setMesures] = useState(() => mesurer(commencer(parcours, niveau)));
  const [bulle, setBulle] = useState<Bulle | null>(null);
  const [record, setRecord] = useState(0);
  const [releve, setReleve] = useState(false);

  const partie = useRef<UnePartie | null>(null);
  const commandes = useRef<Commandes>({ gauche: false, droite: false, saut: false });
  const effets = useRef<Effet[]>([]);
  const finBulle = useRef(0);
  /** Une phrase qui attend la fin du verset affiché. */
  const suivante = useRef<Bulle | null>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const agneau = useRef<HTMLImageElement | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);

  const regles = REGLES[niveau];
  const verset = (id: string) => versets.find((v) => v.id === id)!;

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

  function dire(message: Bulle) {
    suivante.current = null;
    setBulle(message);
    finBulle.current = (partie.current?.temps ?? 0) + lecture(message.texte);
  }

  /** Laisse le temps de lire un verset avant de parler d'autre chose. */
  function direEnsuite(message: Bulle) {
    if (bulle?.reference) suivante.current = message;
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
        const { texte, reference } = verset(evenement.id);
        return dire({ texte: typo(texte), reference, etat: "juste" });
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
        return dire({ nom: t.personnages.secourable, texte: t.secours });
      case "touche":
        sonFaux();
        return dire({ texte: t.touche, etat: "faux" });
      case "dissipe":
        effet("fumee");
        sonJuste();
        return bulle?.reference ? undefined : dire({ texte: t.dissipe, etat: "juste" });
      case "perdu": return setPhase("perdu");
      case "arrivee":
        sonFin();
        marquerVu("pelerin", ETAPE);
        setRecord(enregistrerScore(`pelerin.${ETAPE}`, niveau, calculerPoints(p)));
        setReleve(p.releves > 0);
        return setPhase("arrivee");
    }
  }

  const passer = useEffectEvent(() => {
    const p = (partie.current ??= commencer(parcours, niveau));
    const evenements = avancer(p, parcours, niveau, commandes.current);
    evenements.forEach((evenement) => reagir(evenement, p));
    if (evenements.length > 0) setMesures(mesurer(p));
    if (bulle && p.temps > finBulle.current) {
      if (suivante.current) dire(suivante.current);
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
    let ancien = { x: p.x, y: p.y, temps: p.temps };
    let reste = 0;

    function peindre(part: number) {
      const echelle = canevas!.height / HAUTEUR_MONDE;
      contexte!.setTransform(echelle, 0, 0, echelle, 0, 0);
      const lisser = (cle: "x" | "y" | "temps") => ancien[cle] + (p[cle] - ancien[cle]) * part;
      dessiner(contexte!, {
        parcours, partie: p, niveau, x: lisser("x"), y: lisser("y"), temps: lisser("temps"),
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
        ancien = { x: p.x, y: p.y, temps: p.temps };
        p = passer();
        // Ramené à l'abri par Secourable : il n'y glisse pas, il y est.
        if (Math.abs(p.x - ancien.x) > 20) ancien = { x: p.x, y: p.y, temps: p.temps };
        reste -= PAS;
      }
      peindre(p.finie ? 1 : reste / PAS);
      image = requestAnimationFrame(animer);
    });
    return () => {
      cancelAnimationFrame(image);
      surTaille.disconnect();
    };
  }, [enJeu, phase, niveau]);

  const lacher = () => { commandes.current = { gauche: false, droite: false, saut: false }; };

  useEffect(() => {
    if (phase !== "jeu") return;
    const arreter = () => {
      lacher();
      setPhase("pause");
    };
    const appuyer = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === "KeyP" || e.code === "Escape") return arreter();
      const commande = TOUCHES[e.code];
      // Espace garde son rôle sur un bouton choisi au clavier.
      if (!commande || (e.code === "Space" && e.target instanceof HTMLElement && e.target.closest("button, a"))) return;
      e.preventDefault();
      commandes.current[commande] = true;
    };
    const relacher = (e: KeyboardEvent) => {
      const commande = TOUCHES[e.code];
      if (commande) commandes.current[commande] = false;
    };
    const surOnglet = () => { if (document.hidden) arreter(); };
    addEventListener("keydown", appuyer);
    addEventListener("keyup", relacher);
    addEventListener("blur", arreter);
    document.addEventListener("visibilitychange", surOnglet);
    return () => {
      removeEventListener("keydown", appuyer);
      removeEventListener("keyup", relacher);
      removeEventListener("blur", arreter);
      document.removeEventListener("visibilitychange", surOnglet);
      lacher();
    };
  }, [phase]);

  /** Le pouce peut glisser d'une flèche à l'autre sans se lever. */
  const marcher = (e: PointerEvent<HTMLDivElement>) => {
    const cadre = e.currentTarget.getBoundingClientRect();
    const versLaDroite = e.clientX > cadre.left + cadre.width / 2;
    commandes.current = { ...commandes.current, gauche: !versLaDroite, droite: versLaDroite };
  };
  const arreterMarche = () => { commandes.current = { ...commandes.current, gauche: false, droite: false }; };
  const sauter = (saut: boolean) => { commandes.current = { ...commandes.current, saut }; };

  function reprendre() {
    if (phase === "perdu") {
      if (!regles.relever) return rejouer();
      const p = partie.current!;
      relever(p, niveau);
      setMesures(mesurer(p));
      setBulle(null);
    }
    setPhase("jeu");
  }

  const etapes = (
    <section className="pelerin-voyage">
      <h2>{t.voyage}</h2>
      <ol>
        {t.etapes.map((nom, i) => (
          <li key={nom} data-ouverte={PARCOURS[ETAPES[i]] ? true : undefined}>
            <span>{nom}</span>
            {!PARCOURS[ETAPES[i]] && <small>{catalogue.bientot}</small>}
          </li>
        ))}
      </ol>
    </section>
  );

  if (phase === "pret") {
    return (
      <PageJeu {...PAGE}>
        <div>
          <h1 className="titre-jeu">{t.etapes[0]}</h1>
          <p className="progression">{t.rang(1, ETAPES.length)}</p>
        </div>
        <section className="pelerin-depart">
          <p className="pelerin-histoire">{t.histoire}</p>
          <p>{t.regles[niveau]}</p>
          <p className="pelerin-aide-tactile">{t.tactile}</p>
          <p className="pelerin-aide-clavier">{t.clavier}</p>
          <button type="button" className="bouton bouton-rouge" onClick={() => setPhase("jeu")}>{t.partir}</button>
        </section>
        {etapes}
      </PageJeu>
    );
  }

  const { coeurs, lumieres, rouleaux, points } = mesures;
  if (phase === "arrivee") {
    const trouves = [...versets.filter((v) => v.id === "repos" || v.id === "porte"), ...rouleaux.map(verset)];
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={scoreMaximum(parcours, niveau)} record={record} rejouer={rejouer}>
          {t.fin}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{t.suite}
          {releve && <> {t.releve}</>}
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
        <h1 className="invisible">{t.etapes[0]}</h1>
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
          {phase !== "jeu" && (
            <div className="pelerin-arret">
              <section>
                <h2>{phase === "pause" ? t.pause : t.epuise}</h2>
                {phase === "perdu" && <p>{regles.relever ? t.epuiseTexte : t.epuiseDur}</p>}
                <div className="actions">
                  <button type="button" className="bouton bouton-rouge" ref={boutonRef} onClick={reprendre}>
                    {phase === "pause" ? t.reprendre : regles.relever ? t.relever : t.recommencer}
                  </button>
                  {(phase === "pause" || regles.relever) && <button type="button" className="bouton bouton-doux" onClick={rejouer}>{t.recommencer}</button>}
                </div>
              </section>
            </div>
          )}
        </div>
        <div className="pelerin-touches" onContextMenu={(e) => e.preventDefault()}>
          <div
            className="pelerin-fleches"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              marcher(e);
            }}
            onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) marcher(e); }}
            onPointerUp={arreterMarche} onPointerCancel={arreterMarche}
          >
            {([["gauche", "M26 8L12 20l14 12"], ["droite", "M14 8l14 12-14 12"]] as const).map(([sens, trace]) => (
              <button key={sens} type="button" tabIndex={-1} aria-label={t[sens]}>
                <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d={trace} /></svg>
              </button>
            ))}
          </div>
          <button
            type="button" tabIndex={-1} className="pelerin-saut"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              sauter(true);
            }}
            onPointerUp={() => sauter(false)} onPointerCancel={() => sauter(false)}
          >
            {t.sauter}
          </button>
        </div>
      </div>
    </PageJeu>
  );
}
