"use client";

import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from "react";
import { estSorti, type Filet, FILETS, pointsPrise, position, preparerPeche, scoreMaximum, tailleTexte, versetsManques, VIES } from "@/lib/peche";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { Barque, Eau, IconeFilet, Poisson } from "./decors/Lac";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Confettis, Resultat } from "./Resultat";

const PAGE = {
  id: "peche",
  jeu: "peche",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

/** Le temps que le filet remonte. Un doigt encore en train de pêcher ne doit pas passer le bilan. */
const REMONTEE = 700;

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
  const bilanDepuis = useRef(0);

  const { filet, poissons } = peches[rang];
  const dechire = vies === 0;
  const dernier = rang === peches.length - 1;
  const fini = record !== null;
  const attrapes = poissons.filter((p, i) => p.bon && touches.includes(i));
  const manques = poissons.filter((p, i) => p.bon && !touches.includes(i)).map((p) => p.texte);
  const intrusPris = poissons.filter((p, i) => !p.bon && touches.includes(i)).map((p) => p.texte);

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (phase === "fin") {
      suiteRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    }
  }, [phase, fini]);

  function terminer() {
    bilanDepuis.current = performance.now();
    setPhase("fin");
    marquerVu("peche", filet.id);
  }

  const avancer = useEffectEvent((duree: number) => {
    const suite = secondes + duree;
    setSecondes(suite);
    if (poissons.every((p, i) => touches.includes(i) || estSorti(position(p, suite, rang, niveau)))) terminer();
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
      if (vies === 1) return terminer();
      return setAvis({ texte: t.intrus(texte), etat: "faux" });
    }
    setPoints(points + pointsPrise(serie));
    setSerie(serie + 1);
    setPrises(prises + 1);
    if (poissons.every((p, n) => !p.bon || pris.includes(n))) {
      sonFin();
      return terminer();
    }
    sonJuste();
    setAvis({ texte: t.prise(texte), etat: "juste" });
  }

  function continuer() {
    if (phase === "pret") {
      setPhase("nage");
      return setAvis({ texte: t.nage });
    }
    if (phase === "nage") return terminer();
    if (performance.now() - bilanDepuis.current < REMONTEE) return;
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
      {phase === "fin" ? (
        <>
          <div className="peche-lac" data-bilan={manques.length > 0 ? "manque" : "plein"}>
            <Eau />
            <Barque />
            {manques.length === 0 && <Confettis />}
            <ul className="peche-prises" aria-label={t.fin(attrapes.length, attrapes.length + manques.length)}>
              {attrapes.map(({ texte }, i) => (
                <li key={texte} className="peche-poisson" data-etat="juste" style={{ "--taille": tailleTexte(texte), "--rang": i } as CSSProperties}>
                  <Poisson />
                  <span>{texte}</span>
                </li>
              ))}
            </ul>
          </div>
          <section className="peche-bilan" role="status">
            <h2>{dechire ? t.dechire : manques.length === 0 ? t.plein : attrapes.length === 0 ? t.vide : t.fin(attrapes.length, attrapes.length + manques.length)}</h2>
            {intrusPris.length > 0 && <p>{t.intrusPris(intrusPris.join(ponctuation.virgule))}</p>}
            {manques.length > 0 ? (
              <>
                <h3>{t.echappes(manques.length)}</h3>
                <ul>
                  {versetsManques(filet, manques).map(({ reference, texte, bons }, i) => (
                    <li key={reference} style={{ "--rang": i } as CSSProperties}>
                      <strong>{bons.join(ponctuation.virgule)}</strong>
                      <p>{typo(texte)} <cite>{reference}</cite></p>
                    </li>
                  ))}
                </ul>
              </>
            ) : <p>{filet.reference}</p>}
          </section>
        </>
      ) : (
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
                disabled={touche} hidden={estSorti(place) || place > 100}
                style={{ left: `${place}%`, top: `${25 + poisson.ligne * 18.5}%`, "--taille": tailleTexte(poisson.texte) } as CSSProperties}
                onPointerDown={() => toucher(i)} onClick={() => toucher(i)}
              >
                <Poisson />
                <span>{poisson.texte}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="peche-bas">
        {phase !== "fin" && <p role="status" className="avis" data-etat={avis.etat}>{avis.texte}</p>}
        {(phase !== "nage" || calme) && (
          <button type="button" className="bouton bouton-rouge" ref={suiteRef} onClick={continuer}>
            {phase === "pret" ? t.jeter : phase === "nage" ? t.remonter : dechire || dernier ? commun.resultat : t.suivant}
          </button>
        )}
      </div>
    </PageJeu>
  );
}
