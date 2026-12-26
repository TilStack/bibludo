"use client";

import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from "react";
import { estSorti, type Filet, FILETS, pointsPrise, position, preparerPeche, scoreMaximum, tailleTexte, VIES } from "@/lib/peche";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { Barque, Eau, IconeFilet, Poisson } from "./decors/Lac";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "peche",
  jeu: "peche",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

/** Un onglet mis de côté puis repris ne doit pas faire sauter les poissons. */
const PAUSE_MAXIMUM = 0.05;

type Phase = "pret" | "nage" | "fin";

export function Peche({ filets }: { filets: Filet[] }) {
  const t = useTextes().peche;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} filets={filets} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ filets, niveau, rejouer }: { filets: Filet[]; niveau: Niveau; rejouer: () => void }) {
  const { peche: t, partie: commun, auNiveau, ponctuation } = useTextes();
  const [calme] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [peches] = useState(() => preparerPeche(filets, calme, dejaVus("peche")));
  const [rang, setRang] = useState(0);
  const [phase, setPhase] = useState<Phase>("pret");
  const [secondes, setSecondes] = useState(0);
  /** Numéros des poissons déjà touchés dans ce filet. */
  const [touches, setTouches] = useState<number[]>([]);
  const [vies, setVies] = useState(VIES);
  const [serie, setSerie] = useState(0);
  const [prises, setPrises] = useState(0);
  const [points, setPoints] = useState(0);
  const [avis, setAvis] = useState<{ texte: string; etat?: "juste" | "faux" }>({ texte: calme ? t.departCalme : t.depart });
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suiteRef = useRef<HTMLButtonElement>(null);

  const { filet, poissons } = peches[rang];
  const dechire = vies === 0;
  const dernier = rang === peches.length - 1;
  const fini = record !== null;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (phase === "fin") suiteRef.current?.focus();
  }, [phase, fini]);

  function terminer(pris: number[]) {
    const oublies = poissons.filter((p, i) => p.bon && !pris.includes(i)).map((p) => p.texte);
    setPhase("fin");
    marquerVu("peche", filet.id);
    setAvis(oublies.length > 0 ? { texte: t.manque(oublies.join(ponctuation.virgule)) } : { texte: t.plein, etat: "juste" });
  }

  const avancer = useEffectEvent((duree: number) => {
    const suite = secondes + duree;
    setSecondes(suite);
    if (poissons.every((p, i) => touches.includes(i) || estSorti(position(p, suite, rang, niveau)))) terminer(touches);
  });

  useEffect(() => {
    if (phase !== "nage" || calme) return;
    let avant: number | null = null;
    let image = requestAnimationFrame(function nager(maintenant) {
      avancer(Math.min(PAUSE_MAXIMUM, (maintenant - (avant ?? maintenant)) / 1000));
      avant = maintenant;
      image = requestAnimationFrame(nager);
    });
    return () => cancelAnimationFrame(image);
  }, [phase, calme]);

  function toucher(i: number) {
    if (phase !== "nage" || touches.includes(i)) return;
    const { texte, bon } = poissons[i];
    const pris = [...touches, i];
    setTouches(pris);
    if (!bon) {
      sonFaux();
      setSerie(0);
      setVies(vies - 1);
      if (vies === 1) {
        setPhase("fin");
        marquerVu("peche", filet.id);
      }
      return setAvis({ texte: t.intrus(texte), etat: "faux" });
    }
    sonJuste();
    setPoints(points + pointsPrise(serie));
    setSerie(serie + 1);
    setPrises(prises + 1);
    if (poissons.every((p, n) => !p.bon || pris.includes(n))) return terminer(pris);
    setAvis({ texte: t.prise(texte), etat: "juste" });
  }

  function continuer() {
    if (phase === "pret") {
      setPhase("nage");
      return setAvis({ texte: t.nage });
    }
    if (phase === "nage") return terminer(touches);
    if (dechire || dernier) {
      setRecord(enregistrerScore("peche", niveau, points));
      return sonFin();
    }
    setRang(rang + 1);
    setPhase("pret");
    setSecondes(0);
    setTouches([]);
    setAvis({ texte: calme ? t.departCalme : t.depart });
  }

  if (fini) {
    const bons = peches.flatMap((p) => p.poissons).filter((p) => p.bon).length;
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={scoreMaximum(peches)} record={record} rejouer={rejouer}>
          {dechire && <>{t.dechire}{ponctuation.point}</>}
          {t.fin(prises, bons)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{t.recit} <strong>{t.reference}</strong>
        </Resultat>
      </PageJeu>
    );
  }

  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <h1 className="titre-jeu">{typo(filet.titre)}</h1>
        <div className="progression">
          <span>{t.rang(rang + 1, FILETS)}</span>
          <span className="peche-vies" role="img" aria-label={t.vies(vies, VIES)}>
            {Array.from({ length: VIES }, (_, i) => <IconeFilet key={i} troue={i >= vies} />)}
          </span>
        </div>
      </div>
      <div className="peche-lac" role="group" aria-label={t.lac}>
        <Eau />
        <Barque />
        {phase !== "pret" && poissons.map((poisson, i) => {
          const place = position(poisson, calme ? 0 : secondes, rang, niveau);
          const touche = touches.includes(i);
          return (
            <button
              key={i} type="button" className="peche-poisson" data-couleur={(i + Math.floor(i / 4)) % 4}
              data-etat={touche ? (poisson.bon ? "juste" : "faux") : undefined}
              disabled={touche || phase === "fin"} hidden={estSorti(place) || place > 100}
              style={{ left: `${place}%`, top: `${25 + poisson.ligne * 18.5}%`, "--taille": tailleTexte(poisson.texte) } as CSSProperties}
              onPointerDown={() => toucher(i)} onClick={() => toucher(i)}
            >
              <Poisson />
              <span>{poisson.texte}</span>
            </button>
          );
        })}
      </div>
      <div className="peche-bas">
        <p role="status" className="avis" data-etat={avis.etat}>{avis.texte}{phase === "fin" && !dechire && ` ${filet.reference}`}</p>
        {(phase !== "nage" || calme) && (
          <button type="button" className="bouton bouton-rouge" ref={suiteRef} onClick={continuer}>
            {phase === "pret" ? t.jeter : phase === "nage" ? t.remonter : dechire || dernier ? commun.resultat : t.suivant}
          </button>
        )}
      </div>
    </PageJeu>
  );
}
