"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { COTES, projeter } from "@/lib/carte";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { dejaVus, enregistrerScore, marquerVu } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste } from "@/lib/son";
import { typo } from "@/lib/texte";
import { cadrer, choisirVoyage, POINTS_ETAPE, preparerVoyage, SCORE_MAXIMUM, type Ville, type Voyage } from "@/lib/voyages";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "voyages",
  jeu: "voyages-paul",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export interface Contenu {
  villes: Ville[];
  voyages: Voyage[];
}

const trouverVille = (villes: Ville[], id: string) => villes.find((v) => v.id === id)!;

export function VoyagesPaul({ contenu }: { contenu: Contenu }) {
  const t = useTextes().voyages;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Le tirage est aléatoire : il n'a lieu que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} contenu={contenu} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

/** La route déjà faite. Les villes à venir sont des points sans nom. */
function Carte({ villes, voyage, arret }: { villes: Ville[]; voyage: Voyage; arret: number }) {
  const t = useTextes().voyages;
  const ville = (id: string) => trouverVille(villes, id);
  const { x, y, largeur, hauteur } = cadrer(voyage, villes);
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
      aria-label={t.carte(ici.nom)} style={{ "--echelle": largeur / 912 } as CSSProperties}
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

function Partie({ contenu, niveau, rejouer }: { contenu: Contenu; niveau: Niveau; rejouer: () => void }) {
  const { voyages: t, partie: commun, auNiveau } = useTextes();
  const [{ voyage, etapes }] = useState(() => {
    const choisi = choisirVoyage(contenu.voyages, dejaVus("voyages-paul"));
    return { voyage: choisi, etapes: preparerVoyage(choisi, contenu.villes, niveau) };
  });
  const [index, setIndex] = useState(0);
  const [reponse, setReponse] = useState<string | null>(null);
  const [resultats, setResultats] = useState<boolean[]>([]);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suivantRef = useRef<HTMLButtonElement>(null);
  const premierAffichage = useRef(true);

  const nomVille = (id: string) => trouverVille(contenu.villes, id).nom;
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
          {t.fin(voyage.titre, reussies, etapes.length)}, {auNiveau(niveau)}. {t.conseil}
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
          <strong>{t.rang(index + 1, etapes.length)}</strong>
        </div>
      </div>
      <div className="voyages-duo">
        <Carte villes={contenu.villes} voyage={voyage} arret={repondu ? index + 1 : index} />
        <div className="voyages-cote">
          <div>
            <h1 key={index} ref={titreRef} tabIndex={-1}>{typo(etape.indice)}</h1>
            <p>{t.question}</p>
          </div>
          <div className="voyages-choix">
            {etape.choix.map((id) => (
              <button
                key={id} type="button" disabled={repondu} onClick={() => repondre(id)}
                data-etat={repondu ? (id === etape.ville ? "juste" : id === reponse ? "faux" : "autre") : undefined}
              >
                {nomVille(id)}
              </button>
            ))}
          </div>
          {repondu && (
            <div role="status" className="verdict">
              <div>
                <h2>{juste ? t.exact(POINTS_ETAPE) : t.rate(nomVille(etape.ville))}</h2>
                <p>{t.relire(etape.reference)}</p>
              </div>
              <button type="button" className="bouton bouton-rouge" ref={suivantRef} onClick={continuer}>
                {derniere ? commun.resultat : t.continuer}
              </button>
            </div>
          )}
        </div>
      </div>
    </PageJeu>
  );
}
