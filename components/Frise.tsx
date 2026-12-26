"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { type Evenement, partieFinie, placer, POINTS_EVENEMENT, preparerFrise, SCORE_MAXIMUM, VIES } from "@/lib/frise";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { IconeFrise } from "./decors/IconeFrise";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "frise",
  jeu: "frise",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export function Frise({ evenements }: { evenements: Evenement[] }) {
  const t = useTextes().frise;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="frise-attente">{t.attente}</h1></PageJeu>;
  return <Partie key={`${numero}-${niveau}`} evenements={evenements} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ evenements, niveau, rejouer }: { evenements: Evenement[]; niveau: Niveau; rejouer: () => void }) {
  const { frise: t, partie: commun, auNiveau } = useTextes();
  const [etat, setEtat] = useState(() => preparerFrise(evenements, niveau, dejaVus("frise")));
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const resultatRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  const { frise, pile, vies, points, dernier } = etat;
  const complet = partieFinie(etat);
  const fini = record !== null;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    if (complet && !fini) resultatRef.current?.focus();
    else titreRef.current?.focus({ preventScroll: true });
    if (fini || !complet) scrollTo({ top: 0 });
  }, [frise, complet, fini]);

  function poser(position: number) {
    const suite = placer(etat, position);
    if (suite === etat) return;
    setEtat(suite);
    marquerVu("frise", evenements[pile[0]].id);
    if (suite.dernier?.juste) sonJuste();
    else sonFaux();
  }

  function terminer() {
    setRecord(enregistrerScore("frise", niveau, points));
    sonFin();
  }

  if (fini) {
    const places = points / POINTS_EVENEMENT;
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {t.fin(places, vies === 0, auNiveau(niveau))}
        </Resultat>
      </PageJeu>
    );
  }

  const nom = (position: number) => evenements[frise[position]]?.nom;
  /** « avant X », « après Y » ou « entre Y et X », autour d'une position libre. */
  const situer = (avant?: string, apres?: string) =>
    avant && apres ? t.entre(avant, apres) : avant ? t.apres(avant) : t.avant(apres ?? "");

  let verdict = t.depart;
  if (dernier) {
    const place = frise.indexOf(dernier.evenement);
    const { nom: titre } = evenements[dernier.evenement];
    verdict = dernier.juste
      ? t.juste(titre, POINTS_EVENEMENT)
      : t.rate(titre, situer(nom(place - 1), nom(place + 1)));
  }
  const carte = evenements[pile[0]];

  return (
    <PageJeu {...PAGE} points={points}>
      <div className="frise-tete">
        <span>{pile.length === 0 ? t.toutPlace : t.reste(pile.length)}</span>
        <span role="img" aria-label={t.vies(vies, VIES)} className="vies">
          {Array.from({ length: VIES }, (_, i) => (
            <svg key={i} width="28" height="28" viewBox="0 0 24 24" className={i < vies ? "vie" : "vie perdue"}>
              <path d="M12 21Q2 13 3 7.5Q4.5 3 8.5 3.5Q11 4 12 7Q13 4 15.5 3.5Q19.5 3 21 7.5Q22 13 12 21Z" />
            </svg>
          ))}
        </span>
      </div>
      {!complet && (
        <div className="frise-carte">
          <IconeFrise nom={carte.icone} taille={76} />
          <div>
            <p>{t.question}</p>
            <h1 ref={titreRef} tabIndex={-1}>{carte.nom}</h1>
          </div>
        </div>
      )}
      <div role="status" className="frise-message" data-etat={dernier ? (dernier.juste ? "juste" : "faux") : undefined}>{verdict}</div>
      {complet && (
        <div className="verdict">
          <div>
            <h2>{vies === 0 ? t.plusDeVies : t.complete}</h2>
            <p>{t.regarde}</p>
          </div>
          <button type="button" className="bouton bouton-rouge" ref={resultatRef} onClick={terminer}>{commun.resultat}</button>
        </div>
      )}
      <div className="frise-zone">
        <div className="frise-sens" aria-hidden="true"><span>{t.ancien}</span><span>{t.recent}</span></div>
        <div className="frise-ligne">
          <div className="frise-rail" />
          {[...frise, null].map((e, i) => (
            <Fragment key={e ?? "fin"}>
              {!complet && (
                <button type="button" className="frise-place" aria-label={t.placer(situer(nom(i - 1), nom(i)))} onClick={() => poser(i)}>
                  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" /></svg>
                </button>
              )}
              {e !== null && (
                <div className="frise-evenement" data-etat={dernier?.evenement === e ? (dernier.juste ? "juste" : "faux") : undefined}>
                  <IconeFrise nom={evenements[e].icone} taille={50} />
                  <div><strong>{evenements[e].nom}</strong><span>{evenements[e].reference}</span></div>
                </div>
              )}
            </Fragment>
          ))}
        </div>
      </div>
    </PageJeu>
  );
}
