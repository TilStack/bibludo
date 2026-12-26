"use client";

import { useEffect, useRef, useState } from "react";
import { AIRS, choisirAir, FREQUENCES, type Note, notesDuTour, pointsApres, REGLES, scoreMaximum, TOURS, VIES } from "@/lib/jericho";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonCor, sonFaux, sonFin } from "@/lib/son";
import { Cor, Muraille } from "./decors/Muraille";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "jericho",
  jeu: "jericho",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

/** Temps pendant lequel une trompette reste allumée, en millisecondes. Moins pour une note courte. */
const ECLAT = 300;
const SILENCE = 400;
/** Après la dernière note, la muraille tombe, puis l'air entier sonne. */
const AVANT_FINALE = 900;

type Phase = "pret" | "ecoute" | "joue" | "rate" | "fin";

export function Jericho() {
  const t = useTextes().jericho;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // L'air est tiré au hasard : il n'est connu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const { jericho: t, partie: commun, auNiveau, ponctuation } = useTextes();
  const [air] = useState(() => choisirAir(niveau, dejaVus("jericho")));
  const [reussis, setReussis] = useState(0);
  const [phase, setPhase] = useState<Phase>("pret");
  /** Notes déjà rejouées dans ce tour. */
  const [jouees, setJouees] = useState(0);
  const [vies, setVies] = useState(VIES);
  const [allumee, setAllumee] = useState<number | null>(null);
  const [record, setRecord] = useState<number | null>(null);

  const minuteries = useRef<ReturnType<typeof setTimeout>[]>([]);
  const eteindre = useRef<ReturnType<typeof setTimeout>>(undefined);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const suiteRef = useRef<HTMLButtonElement>(null);
  const corsRef = useRef<HTMLDivElement>(null);
  const premierAffichage = useRef(true);

  const sonnerie: readonly Note[] = AIRS[air];
  const { temps, trompettes } = REGLES[niveau];
  const gagne = reussis === TOURS;
  const tour = Math.min(reussis + 1, TOURS);
  const notes = notesDuTour(tour, niveau);
  const points = pointsApres(reussis, niveau);
  const fini = record !== null;

  useEffect(() => () => {
    minuteries.current.forEach(clearTimeout);
    clearTimeout(eteindre.current);
  }, []);

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (phase === "joue") corsRef.current?.querySelector("button")?.focus({ preventScroll: true });
    else if (phase !== "ecoute") suiteRef.current?.focus({ preventScroll: true });
  }, [phase, fini]);

  function sonner({ note, duree }: Note) {
    sonCor(FREQUENCES[note], Math.max(0.3, (duree * temps * 0.9) / 1000));
    setAllumee(note);
    clearTimeout(eteindre.current);
    eteindre.current = setTimeout(() => setAllumee(null), Math.min(ECLAT, duree * temps * 0.7));
  }

  /** Joue le début de l'air, et rend le moment où il finit, en millisecondes. */
  function sonnerAir(nombre: number, attente: number) {
    let moment = attente;
    minuteries.current = sonnerie.slice(0, nombre).map((note) => {
      const minuterie = setTimeout(() => sonner(note), moment);
      moment += note.duree * temps;
      return minuterie;
    });
    return moment;
  }

  function ecouter() {
    setPhase("ecoute");
    setJouees(0);
    const fin = sonnerAir(notes, SILENCE);
    minuteries.current.push(setTimeout(() => setPhase("joue"), fin));
  }

  function jouer(note: number) {
    if (phase !== "joue") return;
    if (note !== sonnerie[jouees].note) {
      sonFaux();
      setVies(vies - 1);
      return setPhase(vies === 1 ? "fin" : "rate");
    }
    sonner({ note, duree: 1 });
    if (jouees + 1 < notes) return setJouees(jouees + 1);
    setReussis(reussis + 1);
    if (reussis + 1 < TOURS) return setPhase("pret");
    setPhase("fin");
    sonnerAir(sonnerie.length, AVANT_FINALE);
  }

  function terminer() {
    minuteries.current.forEach(clearTimeout);
    marquerVu("jericho", air);
    setRecord(enregistrerScore("jericho", niveau, points));
    sonFin();
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={scoreMaximum(niveau)} record={record} rejouer={rejouer}>
          {t.fin(reussis, TOURS)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{t.air(t.airs[air])}{" "}
          {gagne ? <>{t.recit} <strong>{t.reference}</strong></> : t.encore}
        </Resultat>
      </PageJeu>
    );
  }

  const [message, etat] =
    phase === "ecoute" ? [t.ecoute(notes)]
    : phase === "joue" ? [t.joue(jouees + 1, notes)]
    : phase === "rate" ? [t.faux, "faux"]
    : phase === "fin" ? (gagne ? [`${t.crie} ${t.air(t.airs[air])}`, "juste"] : [t.tient, "faux"])
    : reussis > 0 ? [t.reussi, "juste"]
    : [t.depart];
  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <h1 className="titre-jeu">{t.titre}</h1>
        <div className="progression">
          <span>{t.rang(tour, TOURS)}</span>
          <span className="vies" role="img" aria-label={t.souffle(vies, VIES)}>
            {Array.from({ length: VIES }, (_, i) => (
              <svg key={i} width="28" height="28" viewBox="0 0 24 24" className={i < vies ? "vie" : "vie perdue"}>
                <path d="M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13Z" />
              </svg>
            ))}
          </span>
        </div>
      </div>
      <div className="jericho-mur"><Muraille titre={t.mur(reussis, TOURS)} tours={reussis} /></div>
      <div className="jericho-bas">
        <p role="status" className="avis" data-etat={etat}>{message}</p>
        {phase !== "ecoute" && phase !== "joue" && (
          <button
            type="button" className="bouton bouton-rouge" ref={suiteRef}
            onClick={phase === "fin" ? terminer : ecouter}
          >
            {phase === "fin" ? commun.resultat : phase === "rate" ? t.reecouter : t.ecouter}
          </button>
        )}
      </div>
      <div className="jericho-cors" ref={corsRef} data-trompettes={trompettes}>
        {t.notes.slice(0, trompettes).map((nom, i) => (
          <button
            key={nom} type="button" data-note={i} data-allumee={i === allumee || undefined} aria-disabled={phase !== "joue"}
            aria-label={t.trompette(nom)} onClick={() => jouer(i)}
          >
            <Cor />
            {nom}
          </button>
        ))}
      </div>
    </PageJeu>
  );
}
