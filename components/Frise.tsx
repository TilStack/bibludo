"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import evenementsJson from "@/content/frise.json";
import { type Evenement, partieFinie, placer, POINTS_EVENEMENT, preparerFrise, SCORE_MAXIMUM, VIES } from "@/lib/frise";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { IconeFrise } from "./decors/IconeFrise";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const EVENEMENTS = evenementsJson as Evenement[];
const PAGE = {
  id: "frise",
  titre: "La frise de la Bible",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export function Frise() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="frise-attente">On remonte le temps…</h1></PageJeu>;
  return <Partie key={`${numero}-${niveau}`} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [etat, setEtat] = useState(() => preparerFrise(EVENEMENTS, niveau, dejaVus("frise")));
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
    marquerVu("frise", EVENEMENTS[pile[0]].id);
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
          {vies === 0 ? "Plus de vies." : "Frise terminée\u00a0:"} {places} {places > 1 ? "événements bien placés" : "événement bien placé"},
          niveau {NIVEAUX[niveau].toLowerCase()}.
        </Resultat>
      </PageJeu>
    );
  }

  const nom = (position: number) => EVENEMENTS[frise[position]]?.nom;
  /** « avant X », « après Y » ou « entre Y et X », autour d'une position libre. */
  const situer = (avant?: string, apres?: string) =>
    avant && apres ? `entre «\u00a0${avant}\u00a0» et «\u00a0${apres}\u00a0»` : avant ? `après «\u00a0${avant}\u00a0»` : `avant «\u00a0${apres}\u00a0»`;

  let verdict = "Touche un bouton + sur la frise pour placer l'événement.";
  if (dernier) {
    const place = frise.indexOf(dernier.evenement);
    const { nom: titre } = EVENEMENTS[dernier.evenement];
    verdict = dernier.juste
      ? `Bien placé\u00a0: «\u00a0${titre}\u00a0». +\u00a0${POINTS_EVENEMENT} points.`
      : `Pas tout à fait. «\u00a0${titre}\u00a0» se place ${situer(nom(place - 1), nom(place + 1))}.`;
  }
  const carte = EVENEMENTS[pile[0]];

  return (
    <PageJeu {...PAGE} points={points}>
      <div className="frise-tete">
        <span>{pile.length === 0 ? "Tout est placé" : `Il reste ${pile.length} ${pile.length > 1 ? "événements" : "événement"}`}</span>
        <span role="img" aria-label={`${vies} ${vies > 1 ? "vies" : "vie"} sur ${VIES}`} className="vies">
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
            <p>Où placer cet événement{"\u00a0"}?</p>
            <h1 ref={titreRef} tabIndex={-1}>{carte.nom}</h1>
          </div>
        </div>
      )}
      <div role="status" className="frise-message" data-etat={dernier ? (dernier.juste ? "juste" : "faux") : undefined}>{verdict}</div>
      {complet && (
        <div className="verdict">
          <div>
            <h2>{vies === 0 ? "Plus de vies" : "La frise est complète"}</h2>
            <p>Regarde-la une dernière fois avant de voir ton résultat.</p>
          </div>
          <button type="button" className="bouton bouton-rouge" ref={resultatRef} onClick={terminer}>Mon résultat</button>
        </div>
      )}
      <div className="frise-zone">
        <div className="frise-sens" aria-hidden="true"><span>Le plus ancien</span><span>Le plus récent</span></div>
        <div className="frise-ligne">
          <div className="frise-rail" />
          {[...frise, null].map((e, i) => (
            <Fragment key={e ?? "fin"}>
              {!complet && (
                <button type="button" className="frise-place" aria-label={`Placer ${situer(nom(i - 1), nom(i))}`} onClick={() => poser(i)}>
                  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" /></svg>
                </button>
              )}
              {e !== null && (
                <div className="frise-evenement" data-etat={dernier?.evenement === e ? (dernier.juste ? "juste" : "faux") : undefined}>
                  <IconeFrise nom={EVENEMENTS[e].icone} taille={50} />
                  <div><strong>{EVENEMENTS[e].nom}</strong><span>{EVENEMENTS[e].reference}</span></div>
                </div>
              )}
            </Fragment>
          ))}
        </div>
      </div>
    </PageJeu>
  );
}
