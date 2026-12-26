"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import voyagesJson from "@/content/voyages.json";
import { COTES, projeter } from "@/lib/carte";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { cadrer, choisirVoyage, POINTS_ETAPE, preparerVoyage, SCORE_MAXIMUM, type Ville, type Voyage } from "@/lib/voyages";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const VILLES: Ville[] = voyagesJson.villes;
const VOYAGES: Voyage[] = voyagesJson.voyages;
const PAGE = {
  id: "voyages",
  titre: "Les voyages de Paul",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

const ville = (id: string) => VILLES.find((v) => v.id === id)!;

export function VoyagesPaul() {
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">On hisse les voiles…</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

/** La route déjà faite. Les villes à venir sont des points sans nom. */
function Carte({ voyage, arret }: { voyage: Voyage; arret: number }) {
  const { x, y, largeur, hauteur } = cadrer(voyage, VILLES);
  const lieux = [voyage.depart, ...voyage.etapes.map((e) => e.ville)];
  const ici = ville(lieux[arret]);
  const [ix, iy] = projeter(ici.position);
  const trajets = voyage.etapes.slice(0, arret).map((etape, i) =>
    `M${[ville(lieux[i]).position, ...(etape.par ?? []), ville(etape.ville).position].map((p) => projeter(p).join(" ")).join("L")}`,
  );
  const part = (ix - x) / largeur;
  const enHaut = (iy - y) / hauteur < 0.15;
  return (
    <svg
      className="voyages-carte" viewBox={`${x} ${y} ${largeur} ${hauteur}`} role="img"
      aria-label={`Carte\u00a0: Paul est à ${ici.nom}`} style={{ "--echelle": largeur / 912 } as CSSProperties}
    >
      <path className="voyages-terre" d={COTES} />
      {trajets.map((d, i) => <path key={i} className="voyages-route" d={d} />)}
      {lieux.map((id, i) => {
        const [cx, cy] = projeter(ville(id).position);
        return <circle key={i} cx={cx} cy={cy} data-etat={i < arret ? "passee" : undefined} />;
      })}
      <circle key={arret} cx={ix} cy={iy} data-etat="ici" />
      <text
        x={ix} y={iy} dy={enHaut ? "1.75em" : "-.8em"}
        textAnchor={part < 0.25 ? "start" : part > 0.75 ? "end" : "middle"}
      >
        {ici.nom}
      </text>
    </svg>
  );
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const [{ voyage, etapes }] = useState(() => {
    const choisi = choisirVoyage(VOYAGES, dejaVus("voyages-paul"));
    return { voyage: choisi, etapes: preparerVoyage(choisi, VILLES, niveau) };
  });
  const [index, setIndex] = useState(0);
  const [reponse, setReponse] = useState<string | null>(null);
  const [resultats, setResultats] = useState<boolean[]>([]);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suivantRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  const etape = etapes[index];
  const repondu = reponse !== null;
  const juste = reponse === etape.ville;
  const derniere = index === etapes.length - 1;
  const reussies = resultats.filter(Boolean).length;
  const points = reussies * POINTS_ETAPE;
  const fini = record !== null;

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    if (repondu && !fini) suivantRef.current?.focus();
    else {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    }
  }, [index, repondu, fini]);

  function repondre(id: string) {
    if (repondu) return;
    setReponse(id);
    setResultats([...resultats, id === etape.ville]);
    if (id === etape.ville) sonJuste();
    else sonFaux();
  }

  function continuer() {
    if (derniere) {
      marquerVu("voyages-paul", voyage.id);
      setRecord(enregistrerScore("voyages-paul", niveau, points));
      return sonFin();
    }
    setIndex(index + 1);
    setReponse(null);
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {voyage.titre} est terminé&nbsp;: {reussies} {reussies > 1 ? "étapes trouvées" : "étape trouvée"} sur {etapes.length}, niveau {NIVEAUX[niveau].toLowerCase()}.{" "}
          Rejoue pour partir sur un autre voyage.
        </Resultat>
      </PageJeu>
    );
  }

  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <div className="barres" aria-hidden="true">
          {etapes.map((e, i) => (
            <div key={e.ville} data-etat={i < resultats.length ? (resultats[i] ? "juste" : "faux") : i === index ? "encours" : "avenir"} />
          ))}
        </div>
        <div className="progression">
          <strong>{voyage.titre}</strong>
          <strong>Étape {index + 1} sur {etapes.length}</strong>
        </div>
      </div>
      <div className="voyages-duo">
        <Carte voyage={voyage} arret={repondu ? index + 1 : index} />
        <div className="voyages-cote">
          <div>
            <h1 key={index} ref={titreRef} tabIndex={-1}>{typo(etape.indice)}</h1>
            <p>Où se passe la scène&nbsp;?</p>
          </div>
          <div className="voyages-choix">
            {etape.choix.map((id) => (
              <button
                key={id} type="button" disabled={repondu} onClick={() => repondre(id)}
                data-etat={repondu ? (id === etape.ville ? "juste" : id === reponse ? "faux" : "autre") : undefined}
              >
                {ville(id).nom}
              </button>
            ))}
          </div>
          {repondu && (
            <div role="status" className="verdict">
              <div>
                <h2>{juste ? `Bonne route, +\u00a0${POINTS_ETAPE} points` : `C'était ${ville(etape.ville).nom}`}</h2>
                <p>À relire dans {etape.reference}.</p>
              </div>
              <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
                {derniere ? "Mon résultat" : "Continuer"}
              </button>
            </div>
          )}
        </div>
      </div>
    </PageJeu>
  );
}
