"use client";

import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from "react";
import {
  type Ballon as UnBallon, estEnvole, hauteur, MANCHES, POINTS_COEUR, preparerBallons, REGLES, scoreMaximum, tailleTexte, type Theme, VIES,
} from "@/lib/ballons";
import { pointsPrise } from "@/lib/peche";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonEclat, sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { Ballon, Collines, Eclat, IconeCoeur, Nuages } from "./decors/Ciel";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Confettis, Resultat } from "./Resultat";

const PAGE = {
  id: "ballons",
  jeu: "ballons",
  decor: ["M0 96Q300 20 640 84T1440 50V170H0Z", "M0 134Q400 84 820 128T1440 108V170H0Z"],
} as const;

/** Un doigt encore en train d'éclater des ballons ne doit pas passer le bilan. */
const PAUSE_BILAN = 700;

/** Un onglet mis de côté puis repris ne doit pas faire sauter les ballons. */
const PAUSE_MAXIMUM = 0.05;

const COULEURS = 5;

type Phase = "pret" | "vol" | "fin";

const styleTexte = (texte: string) => ({ "--taille": tailleTexte(texte) }) as CSSProperties;

export function Ballons({ themes }: { themes: Theme[] }) {
  const t = useTextes().ballons;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} themes={themes} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ themes, niveau, rejouer }: { themes: Theme[]; niveau: Niveau; rejouer: () => void }) {
  const { ballons: t, partie: commun, auNiveau, ponctuation } = useTextes();
  const [calme] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [manches] = useState(() => preparerBallons(themes, niveau, calme, dejaVus("ballons")));
  const [rang, setRang] = useState(0);
  const [phase, setPhase] = useState<Phase>("pret");
  const [secondes, setSecondes] = useState(0);
  /** Numéros des ballons éclatés dans cette manche. */
  const [eclates, setEclates] = useState<number[]>([]);
  const [vies, setVies] = useState(VIES);
  const [serie, setSerie] = useState(0);
  const [reussis, setReussis] = useState(0);
  const [points, setPoints] = useState(0);
  const [avis, setAvis] = useState<{ texte: string; etat?: "juste" | "faux" }>({ texte: "" });
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suiteRef = useRef<HTMLButtonElement>(null);
  const bilanDepuis = useRef(0);

  const regles = REGLES[niveau];
  const { theme, ballons } = manches[rang];
  const perdu = vies === 0;
  const dernier = rang === manches.length - 1;
  const fini = record !== null;
  const textes = (genre: UnBallon["genre"], eclate: boolean) =>
    ballons.filter((b, i) => b.genre === genre && eclates.includes(i) === eclate).map((b) => b.texte);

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
    marquerVu("ballons", theme.id);
  }

  const avancer = useEffectEvent((duree: number) => {
    const suite = secondes + duree;
    const envole = (ballon: UnBallon, quand: number) => estEnvole(hauteur(ballon, quand, rang, niveau));
    setSecondes(suite);
    const echappe = ballons.find((b, i) => b.genre === "cible" && !eclates.includes(i) && envole(b, suite) && !envole(b, secondes));
    if (echappe && regles.echappe !== "rien") {
      setSerie(0);
      setAvis({ texte: t.echappe(echappe.texte), etat: "faux" });
      if (regles.echappe === "vie") {
        sonFaux();
        setVies(vies - 1);
        if (vies === 1) return terminer();
      }
    }
    if (ballons.every((b, i) => eclates.includes(i) || envole(b, suite))) terminer();
  });

  useEffect(() => {
    if (phase !== "vol" || calme) return;
    let avant: number | null = null;
    let image = requestAnimationFrame(function monter(maintenant) {
      avancer(Math.min(PAUSE_MAXIMUM, (maintenant - (avant ?? maintenant)) / 1000));
      avant = maintenant;
      image = requestAnimationFrame(monter);
    });
    return () => cancelAnimationFrame(image);
  }, [phase, calme]);

  function toucher(i: number) {
    if (phase !== "vol" || eclates.includes(i)) return;
    const { texte, genre } = ballons[i];
    const suite = [...eclates, i];
    setEclates(suite);
    if (genre === "coeur") {
      sonJuste();
      setPoints(points + POINTS_COEUR);
      setVies(Math.min(VIES, vies + 1));
      return setAvis({ texte: t.coeurPris(vies < VIES, POINTS_COEUR), etat: "juste" });
    }
    if (genre === "autre") {
      sonFaux();
      setSerie(0);
      setVies(vies - 1);
      if (vies === 1) return terminer();
      return setAvis({ texte: t.rate(texte), etat: "faux" });
    }
    setPoints(points + pointsPrise(serie));
    setSerie(serie + 1);
    setReussis(reussis + 1);
    if (ballons.every((b, n) => b.genre !== "cible" || suite.includes(n))) {
      sonFin();
      return terminer();
    }
    sonEclat(serie);
    setAvis({ texte: serie > 0 ? t.serie(texte, serie + 1) : t.eclate(texte), etat: "juste" });
  }

  function continuer() {
    if (phase === "pret") {
      setPhase("vol");
      return setAvis({ texte: theme.garde });
    }
    if (phase === "vol") return terminer();
    if (performance.now() - bilanDepuis.current < PAUSE_BILAN) return;
    if (perdu || dernier) {
      setRecord(enregistrerScore("ballons", niveau, points));
      return sonFin();
    }
    setRang(rang + 1);
    setPhase("pret");
    setSecondes(0);
    setEclates([]);
    setAvis({ texte: "" });
  }

  if (fini) {
    const cibles = manches.flatMap((m) => m.ballons).filter((b) => b.genre === "cible").length;
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={scoreMaximum(manches)} record={record} rejouer={rejouer}>
          {perdu && <>{t.plusDeVies}{ponctuation.point}</>}
          {t.fin(reussis, cibles)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{t.recit} <strong>{t.reference}</strong>
        </Resultat>
      </PageJeu>
    );
  }

  const cibles = ballons.filter((b) => b.genre === "cible").length;
  const manques = textes("cible", false);
  const accidents = textes("autre", true);

  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <h1 className="titre-jeu">{typo(theme.titre)}</h1>
        <div className="progression">
          <span>{t.rang(rang + 1, MANCHES)}</span>
          <span className="ballons-vies" role="img" aria-label={t.vies(vies, VIES)}>
            {Array.from({ length: VIES }, (_, i) => <IconeCoeur key={i} perdu={i >= vies} />)}
          </span>
        </div>
      </div>
      {phase === "fin" ? (
        <>
          <div className="ballons-ciel" data-bilan>
            <Collines />
            {manques.length + accidents.length === 0 && <Confettis />}
            <ul aria-label={theme.garde}>
              {textes("autre", false).map((texte, i) => (
                <li key={texte} className="ballon" data-couleur={i % COULEURS} style={{ ...styleTexte(texte), "--rang": i } as CSSProperties}>
                  <Ballon />
                  <span>{texte}</span>
                </li>
              ))}
            </ul>
          </div>
          <section className="peche-bilan" role="status">
            <h2>{perdu ? t.plusDeVies : manques.length + accidents.length === 0 ? t.parfait : t.fin(cibles - manques.length, cibles)}</h2>
            {(manques.length > 0 || accidents.length > 0) && (
              <ul>
                {manques.length > 0 && <li><h3>{t.manques}</h3><p>{manques.join(ponctuation.virgule)}</p></li>}
                {accidents.length > 0 && <li><h3>{t.accidents}</h3><p>{accidents.join(ponctuation.virgule)}</p></li>}
              </ul>
            )}
            <p>{typo(theme.verset)} <cite>{theme.reference}</cite></p>
          </section>
        </>
      ) : (
        <div className="ballons-ciel" role="group" aria-label={t.ciel}>
          <Collines />
          {phase === "pret" ? (
            <div className="ballons-consigne">
              <strong>{typo(theme.garde)}</strong>
              <p>{calme ? t.departCalme : t.depart[niveau]}</p>
              {!calme && <p className="ballons-dore"><Ballon coeur />{t.aideCoeur}</p>}
            </div>
          ) : (
            <div className="ballons-vol" style={{ translate: regles.vent && !calme ? `${(Math.sin(secondes * 1.3) * 14).toFixed(1)}px 0` : undefined }}>
              {ballons.map((ballon, i) => {
                const haut = hauteur(ballon, calme ? 0 : secondes, rang, niveau);
                const eclate = eclates.includes(i);
                return (
                  <button
                    key={i} type="button" className="ballon" data-couleur={ballon.genre === "coeur" ? "or" : (i * 3) % COULEURS}
                    data-etat={eclate ? (ballon.genre === "autre" ? "faux" : "juste") : undefined}
                    disabled={eclate} hidden={estEnvole(haut) || haut > 100} aria-label={ballon.genre === "coeur" ? t.ballonCoeur : undefined}
                    style={{ "--place": ballon.place, top: `${haut}%`, ...styleTexte(ballon.texte) } as CSSProperties}
                    onPointerDown={() => toucher(i)} onClick={() => toucher(i)}
                  >
                    {eclate ? <Eclat /> : <Ballon coeur={ballon.genre === "coeur"} />}
                    <span>{ballon.texte}</span>
                  </button>
                );
              })}
            </div>
          )}
          {regles.nuages && !calme && phase === "vol" && <Nuages />}
        </div>
      )}
      <div className="peche-bas">
        {phase === "vol" && <p role="status" className="avis" data-etat={avis.etat}>{avis.texte}</p>}
        {(phase !== "vol" || calme) && (
          <button type="button" className="bouton bouton-rouge" ref={suiteRef} onClick={continuer}>
            {phase === "pret" ? t.lancer : phase === "vol" ? t.terminer : perdu || dernier ? commun.resultat : t.suivante}
          </button>
        )}
      </div>
    </PageJeu>
  );
}
