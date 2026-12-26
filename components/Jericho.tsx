"use client";

import { useEffect, useRef, useState } from "react";
import { composer, FREQUENCES, notesDuTour, pointsApres, REGLES, scoreMaximum, TOURS, VIES } from "@/lib/jericho";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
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

/** Temps pendant lequel une trompette reste allumée, en millisecondes. */
const ECLAT = 300;
const SILENCE = 400;

type Phase = "pret" | "ecoute" | "joue" | "rate" | "fin";

export function Jericho() {
  const t = useTextes().jericho;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // La sonnerie est tirée au hasard : elle n'est connue que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const { jericho: t, partie: commun, auNiveau, ponctuation } = useTextes();
  const [sonnerie] = useState(() => composer(niveau));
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

  function sonner(note: number) {
    sonCor(FREQUENCES[note]);
    setAllumee(note);
    clearTimeout(eteindre.current);
    eteindre.current = setTimeout(() => setAllumee(null), ECLAT);
  }

  function ecouter() {
    const { rythme } = REGLES[niveau];
    setPhase("ecoute");
    setJouees(0);
    minuteries.current = [
      ...sonnerie.slice(0, notes).map((note, i) => setTimeout(() => sonner(note), SILENCE + i * rythme)),
      setTimeout(() => setPhase("joue"), SILENCE + notes * rythme),
    ];
  }

  function jouer(note: number) {
    if (phase !== "joue") return;
    if (note !== sonnerie[jouees]) {
      sonFaux();
      setVies(vies - 1);
      return setPhase(vies === 1 ? "fin" : "rate");
    }
    sonner(note);
    if (jouees + 1 < notes) return setJouees(jouees + 1);
    setReussis(reussis + 1);
    setPhase(reussis + 1 === TOURS ? "fin" : "pret");
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={scoreMaximum(niveau)} record={record} rejouer={rejouer}>
          {t.fin(reussis, TOURS)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}
          {gagne ? <>{t.recit} <strong>{t.reference}</strong></> : t.encore}
        </Resultat>
      </PageJeu>
    );
  }

  const [message, etat] =
    phase === "ecoute" ? [t.ecoute(notes)]
    : phase === "joue" ? [t.joue(jouees + 1, notes)]
    : phase === "rate" ? [t.faux, "faux"]
    : phase === "fin" ? (gagne ? [t.crie, "juste"] : [t.tient, "faux"])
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
            onClick={phase === "fin" ? () => { setRecord(enregistrerScore("jericho", niveau, points)); sonFin(); } : ecouter}
          >
            {phase === "fin" ? commun.resultat : phase === "rate" ? t.reecouter : t.ecouter}
          </button>
        )}
      </div>
      <div className="jericho-cors" ref={corsRef}>
        {t.notes.map((nom, i) => (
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
