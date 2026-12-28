"use client";

import { type KeyboardEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  type FicheObjet, horloge, type IdObjet, preparerMaison, PRIX_LAMPE, REGLES, scoreFinal, scoreMaximum, VIES,
} from "@/lib/maison";
import type { Rendu } from "@/lib/maison-rendu";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste, sonTic } from "@/lib/son";
import { typo } from "@/lib/texte";
import { IconeCoeur } from "./decors/Ciel";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Confettis, Resultat } from "./Resultat";

const PAGE = {
  id: "maison",
  jeu: "maison",
  decor: ["M0 92Q340 30 700 78T1440 44V170H0Z", "M0 136Q380 92 800 126T1440 104V170H0Z"],
} as const;

/** Un quart de tour en trois appuis sur une flèche. */
const PAS = Math.PI / 6;

/** Les boutons posés sur la scène et les touches qui font pareil. */
const GESTES = [
  { nom: "gauche", touches: ["ArrowLeft"], trace: "M15 5l-7 7l7 7", agir: (r: Rendu) => r.tourner(-PAS, 0) },
  { nom: "droite", touches: ["ArrowRight"], trace: "M9 5l7 7l-7 7", agir: (r: Rendu) => r.tourner(PAS, 0) },
  { nom: "haut", touches: ["ArrowUp"], trace: "M5 15l7-7l7 7", agir: (r: Rendu) => r.tourner(0, -PAS) },
  { nom: "bas", touches: ["ArrowDown"], trace: "M5 9l7 7l7-7", agir: (r: Rendu) => r.tourner(0, PAS) },
  { nom: "plus", touches: ["+", "="], trace: "M12 5v14M5 12h14", agir: (r: Rendu) => r.zoomer(1.25) },
  { nom: "moins", touches: ["-"], trace: "M5 12h14", agir: (r: Rendu) => r.zoomer(0.8) },
  { nom: "droit", touches: ["Home"], trace: "M4 12l8-7l8 7M6.5 10.5V19h11v-8.5", agir: (r: Rendu) => r.redresser() },
] as const;

type Phase = "pret" | "jeu" | "propre" | "vies" | "nuit";

export function Maison({ fiches }: { fiches: FicheObjet[] }) {
  const t = useTextes().maison;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Les cachettes sont tirées au hasard : seulement dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} fiches={fiches} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ fiches, niveau, rejouer }: { fiches: FicheObjet[]; niveau: Niveau; rejouer: () => void }) {
  const { maison: t, partie: commun, auNiveau, ponctuation, citer } = useTextes();
  const regles = REGLES[niveau];
  const [places] = useState(() => preparerMaison(niveau));
  const [phase, setPhase] = useState<Phase>("pret");
  const [scene, setScene] = useState<"attente" | "prete" | "absente">("attente");
  const [retires, setRetires] = useState<IdObjet[]>([]);
  /** Objets à garder déjà touchés : chacun ne coûte une vie qu'une fois. */
  const [erreurs, setErreurs] = useState<IdObjet[]>([]);
  const [lampes, setLampes] = useState(0);
  const [restant, setRestant] = useState(regles.secondes);
  const [avis, setAvis] = useState<{ titre: string; fiche?: FicheObjet; etat?: "juste" | "faux" }>({ titre: t.aide });
  const [record, setRecord] = useState<number | null>(null);
  /** Objet désigné au clavier. */
  const [vise, setVise] = useState<IdObjet | null>(null);

  const hote = useRef<HTMLDivElement>(null);
  const rendu = useRef<Rendu | null>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const suiteRef = useRef<HTMLButtonElement>(null);

  const fiche = (id: IdObjet) => fiches.find((f) => f.id === id)!;
  const aRetirer = places.filter((p) => !p.garder).map((p) => p.objet);
  const vies = VIES - erreurs.length;
  const finie = phase !== "pret" && phase !== "jeu";
  const points = scoreFinal(retires.length, lampes, vies, phase === "propre");

  function terminer(fin: Phase) {
    setPhase(fin);
    rendu.current?.redresser();
    rendu.current?.promener(true);
  }

  function toucher(id: IdObjet) {
    if (phase !== "jeu") return;
    if (!aRetirer.includes(id)) {
      rendu.current?.secouer(id);
      sonFaux();
      setAvis({ titre: t.garder(fiche(id).objet, !erreurs.includes(id)), fiche: fiche(id), etat: "faux" });
      if (erreurs.includes(id)) return;
      setErreurs([...erreurs, id]);
      if (vies === 1) terminer("vies");
      return;
    }
    const suite = [...retires, id];
    setRetires(suite);
    rendu.current?.retirer(id);
    rendu.current?.nettoyer(suite.length / aRetirer.length);
    setAvis({ titre: t.retire(fiche(id).nom), fiche: fiche(id), etat: "juste" });
    if (suite.length < aRetirer.length) return sonJuste();
    sonFin();
    terminer("propre");
  }
  const surToucher = useEffectEvent(toucher);

  useEffect(() => {
    let parti = false;
    // La 3D pèse lourd : elle n'est chargée que sur cette page, pendant que le joueur lit la consigne.
    import("@/lib/maison-rendu").then(({ afficherMaison }) => {
      if (parti || !hote.current) return;
      rendu.current = afficherMaison(hote.current, places, {
        calme: matchMedia("(prefers-reduced-motion: reduce)").matches, toucher: (id) => surToucher(id),
      });
      rendu.current.promener(true);
      setScene("prete");
    }).catch(() => { if (!parti) setScene("absente"); });
    return () => {
      parti = true;
      rendu.current?.detruire();
      rendu.current = null;
    };
  }, [places]);

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (record !== null) titreRef.current?.focus({ preventScroll: true });
    else if (finie) suiteRef.current?.focus({ preventScroll: true });
    else return;
    scrollTo({ top: 0 });
  }, [finie, record]);

  const passer = useEffectEvent(() => {
    if (document.hidden || restant === null) return;
    setRestant(restant - 1);
    if (restant <= 11 && restant > 1) sonTic();
    if (restant === 1) {
      sonFaux();
      terminer("nuit");
    }
  });

  useEffect(() => {
    if (phase !== "jeu" || regles.secondes === null) return;
    const minuteur = setInterval(() => passer(), 1000);
    return () => clearInterval(minuteur);
  }, [phase, regles.secondes]);

  function commencer() {
    rendu.current?.promener(false);
    rendu.current?.redresser();
    setPhase("jeu");
    hote.current?.focus({ preventScroll: true });
  }

  function allumer() {
    const [id] = aRetirer.filter((objet) => !retires.includes(objet));
    setLampes(lampes + 1);
    rendu.current?.montrer(id);
    setAvis({ titre: t.lampeAllumee });
  }

  function auClavier(e: KeyboardEvent) {
    if (phase !== "jeu" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!rendu.current) return;
    const geste = GESTES.find(({ touches }) => (touches as readonly string[]).includes(e.key));
    if (geste) geste.agir(rendu.current);
    else if (e.key === " ") {
      const id = rendu.current.viser();
      setVise(id);
      setAvis({ titre: id ? t.vise(fiche(id).objet) : t.rienEnVue });
    } else if (e.key === "Enter" && vise) {
      setVise(null);
      toucher(vise);
    } else return;
    e.preventDefault();
  }

  if (record !== null) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={scoreMaximum(niveau)} record={record} rejouer={rejouer}>
          {t.fin(retires.length, aRetirer.length)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{t.recit} <strong>{t.reference}</strong>
        </Resultat>
      </PageJeu>
    );
  }

  const oublies = aRetirer.filter((id) => !retires.includes(id));

  return (
    <PageJeu {...PAGE} points={points}>
      <div className="maison-etat">
        <h1 className="titre-jeu">{t.titre}</h1>
        <div className="progression">
          <span>{t.compte(retires.length, aRetirer.length)}</span>
          {restant !== null && <span className="maison-heure" data-presse={restant <= 30 || undefined}>{t.nuit(horloge(restant))}</span>}
          <span className="ballons-vies" role="img" aria-label={t.vies(vies, VIES)}>
            {Array.from({ length: VIES }, (_, i) => <IconeCoeur key={i} perdu={i >= vies} />)}
          </span>
        </div>
      </div>

      <div className="maison-cadre">
        <div
          ref={hote} className="maison-scene" role="application" tabIndex={phase === "jeu" ? 0 : -1}
          aria-label={t.scene} onKeyDown={auClavier}
        />
        {phase === "propre" && <Confettis />}
        {phase === "pret" && (
          <div className="maison-consigne">
            {scene === "absente" ? <p>{t.sans3d}</p> : (
              <>
                <strong>{typo(t.consigne)}</strong>
                <p>{t.depart[niveau]}</p>
                <button type="button" className="bouton bouton-rouge" disabled={scene !== "prete"} onClick={commencer}>
                  {scene === "prete" ? t.commencer : t.attente}
                </button>
              </>
            )}
          </div>
        )}
        {phase === "jeu" && (
          <div className="maison-commandes" role="group" aria-label={t.commandes}>
            {GESTES.map(({ nom, trace, agir }) => (
              <button key={nom} type="button" data-geste={nom} aria-label={t.gestes[nom]} title={t.gestes[nom]} onClick={() => rendu.current && agir(rendu.current)}>
                <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={trace} /></svg>
              </button>
            ))}
          </div>
        )}
      </div>

      {phase === "jeu" && (
        <>
          <div className="maison-bas">
            <p role="status" className="avis" data-etat={avis.etat}>
              <span><strong>{avis.titre}</strong>{avis.fiche && <> {citer(typo(avis.fiche.verset))} <cite>{avis.fiche.reference}</cite></>}</span>
            </p>
            <button type="button" className="bouton bouton-jaune" onClick={allumer}>{t.lampe(PRIX_LAMPE)}</button>
          </div>
          <ul className="maison-liste" aria-label={t.liste}>
            {regles.liste
              ? aRetirer.map((id) => <li key={id} data-trouve={retires.includes(id) || undefined}>{retires.includes(id) ? fiche(id).nom : fiche(id).objet}</li>)
              : aRetirer.map((_, i) => <li key={i} data-trouve={i < retires.length || undefined}>{i < retires.length ? fiche(retires[i]).nom : "?"}</li>)}
          </ul>
        </>
      )}

      {finie && (
        <section className="peche-bilan" role="status">
          <h2>{phase === "propre" ? t.propre : phase === "nuit" ? t.tombee : t.plusDeVies}</h2>
          <p>{phase === "propre" ? t.remplir : t.reste}</p>
          {oublies.length > 0 && (
            <ul>
              {oublies.map((id) => (
                <li key={id}><strong>{fiche(id).nom}</strong><p>{typo(fiche(id).verset)} <cite>{fiche(id).reference}</cite></p></li>
              ))}
            </ul>
          )}
          <button
            type="button" className="bouton bouton-rouge" ref={suiteRef}
            onClick={() => { setRecord(enregistrerScore("maison", niveau, points)); sonFin(); }}
          >
            {commun.resultat}
          </button>
        </section>
      )}
    </PageJeu>
  );
}
