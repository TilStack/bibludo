"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import {
  casesDe, type Chargement, completer, formeTournee, HAUTEUR, occupation, pointsArche, preparerArche, PRIX_AIDE, rentre, SCORE_MAXIMUM,
} from "@/lib/arche";
import type { Niveau } from "@/lib/quiz";
import { useMonte, useReglages } from "@/lib/reglages";
import { enregistrerScore } from "@/lib/scores";
import { sonFaux, sonFin, sonJuste, sonTic } from "@/lib/son";
import { Animal } from "./decors/Animal";
import { useTextes } from "./Langue";
import { PageJeu } from "./PageJeu";
import { Resultat } from "./Resultat";

const PAGE = {
  id: "arche",
  jeu: "arche",
  decor: ["M0 90Q240 20 560 80T1100 70T1440 40V170H0Z", "M0 130Q360 70 760 125T1440 105V170H0Z"],
} as const;

export function Arche() {
  const t = useTextes().arche;
  const monte = useMonte();
  const { niveau } = useReglages();
  const [numero, setNumero] = useState(0);

  // Les animaux sont tirés au hasard : ils ne sont connus que dans le navigateur.
  if (!monte) return <PageJeu {...PAGE}><h1 className="question">{t.attente}</h1></PageJeu>;
  return <Partie key={numero} niveau={niveau} rejouer={() => setNumero(numero + 1)} />;
}

function Partie({ niveau, rejouer }: { niveau: Niveau; rejouer: () => void }) {
  const { arche: t, memory: { animaux }, partie: commun, auNiveau, ponctuation } = useTextes();
  const [plan] = useState(() => preparerArche(niveau));
  const [chargement, setChargement] = useState<Chargement>({});
  /** Quarts de tour de chaque pièce. */
  const [tours, setTours] = useState(() => plan.pieces.map(() => 0));
  const [choisie, setChoisie] = useState<number | null>(null);
  const [poses, setPoses] = useState(0);
  const [aides, setAides] = useState(0);
  const [alerte, setAlerte] = useState<{ texte: string; etat?: "juste" | "faux" } | null>(null);
  const [record, setRecord] = useState<number | null>(null);

  const titreRef = useRef<HTMLHeadingElement>(null);
  const suiteRef = useRef<HTMLButtonElement>(null);

  const { largeur, pieces } = plan;
  const nom = (numero: number) => animaux[pieces[numero].animal];
  const occupees = occupation(plan, chargement);
  const aBord = Object.keys(chargement).length;
  const complet = aBord === pieces.length;
  const points = complet ? pointsArche(pieces.length, poses, aides) : 0;
  const fini = record !== null;
  const possibles = occupees.map((_, c) => choisie !== null && rentre(plan, chargement, choisie, { case: c, tour: tours[choisie] }));

  // Le focus suit l'action, pour le clavier et les lecteurs d'écran.
  useEffect(() => {
    if (fini) {
      titreRef.current?.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    } else if (complet) suiteRef.current?.focus();
  }, [complet, fini]);

  const sans = (numero: number): Chargement => Object.fromEntries(Object.entries(chargement).filter(([n]) => +n !== numero));

  /** Sur le quai, un second toucher repose l'animal. */
  function choisir(numero: number) {
    if (complet) return;
    setChargement(sans(numero));
    setChoisie(choisie === numero ? null : numero);
    setAlerte(null);
  }

  function toucher(c: number) {
    if (complet) return;
    const dessus = occupees[c];
    if (choisie === null) return dessus === null ? setAlerte({ texte: t.dabord }) : choisir(dessus);
    if (!possibles[c]) {
      sonFaux();
      return setAlerte({ texte: t.bloque(nom(choisie)), etat: "faux" });
    }
    setChargement({ ...chargement, [choisie]: { case: c, tour: tours[choisie] } });
    setChoisie(null);
    setPoses(poses + 1);
    setAlerte(null);
    if (aBord + 1 === pieces.length) sonJuste();
    else sonTic();
  }

  function tourner() {
    if (choisie === null) return setAlerte({ texte: t.dabord });
    setTours(tours.map((tour, i) => (i === choisie ? (tour + 1) % 4 : tour)));
    setAlerte(null);
  }

  function aider() {
    const solution = completer(plan, chargement);
    if (!solution) return setAlerte({ texte: t.impasse, etat: "faux" });
    const numero = choisie ?? pieces.findIndex((_, i) => !(i in chargement));
    const pose = solution[numero];
    setChargement({ ...chargement, [numero]: pose });
    setTours(tours.map((tour, i) => (i === numero ? pose.tour : tour)));
    setChoisie(null);
    setPoses(poses + 1);
    setAides(aides + 1);
    setAlerte({ texte: t.aidePosee(nom(numero)), etat: "juste" });
    sonJuste();
  }

  function vider() {
    setChargement({});
    setChoisie(null);
    setAlerte(null);
  }

  if (fini) {
    return (
      <PageJeu {...PAGE} points={points}>
        <Resultat titreRef={titreRef} points={points} maximum={SCORE_MAXIMUM} record={record} rejouer={rejouer}>
          {t.fin(pieces.length, poses)}{ponctuation.virgule}{auNiveau(niveau)}{ponctuation.point}{t.recit} <strong>{t.reference}</strong>
        </Resultat>
      </PageJeu>
    );
  }

  const message = alerte ?? {
    texte: choisie !== null ? (possibles.includes(true) ? t.choisi : t.serre)(nom(choisie)) : aBord > 0 ? t.reste(pieces.length - aBord) : t.depart,
  };
  return (
    <PageJeu {...PAGE} points={points}>
      <div>
        <h1 className="titre-jeu">{t.titre}</h1>
        <div className="progression"><span>{t.aBord(aBord, pieces.length)}</span></div>
      </div>
      <div className="charge-duo">
        <div>
          <svg className="charge-toit" viewBox="0 0 640 96" preserveAspectRatio="none" aria-hidden="true">
            <path d="M40 96L120 16H520L600 96Z" fill="#c4452f" />
            <path d="M320 16H520L600 96H320Z" fill="#a83724" />
          </svg>
          <div className="charge-coque">
            <div className="charge-cale" role="group" aria-label={t.arche} style={{ "--largeur": largeur } as CSSProperties}>
              {occupees.map((numero, c) => {
                const piece = numero === null ? null : pieces[numero];
                const premiere = numero !== null && casesDe(pieces[numero], chargement[numero], largeur)?.[0] === c;
                return (
                  <button
                    key={c} type="button" onClick={() => toucher(c)} style={{ background: piece?.couleur }}
                    data-possible={possibles[c] || undefined}
                    aria-label={t.place(
                      HAUTEUR - Math.floor(c / largeur), (c % largeur) + 1, numero !== null ? nom(numero) : possibles[c] ? t.possible : t.vide,
                    )}
                  >
                    {piece && premiere && <Animal nom={piece.animal} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="charge-cote">
          {complet ? (
            <div role="status" className="verdict">
              <div>
                <h2>{t.complet}</h2>
                <p>{t.partir}</p>
              </div>
              <button
                type="button" className="bouton bouton-rouge" ref={suiteRef}
                onClick={() => { setRecord(enregistrerScore("arche", niveau, points)); sonFin(); }}
              >
                {commun.resultat}
              </button>
            </div>
          ) : (
            <>
              <p role="status" className="avis" data-etat={message.etat}>{message.texte}</p>
              <div className="charge-quai" role="group" aria-label={t.quai}>
                {pieces.map((piece, i) => {
                  const forme = formeTournee(piece, tours[i]);
                  return (
                    <button key={piece.animal} type="button" aria-pressed={i === choisie} data-abord={i in chargement || undefined} onClick={() => choisir(i)}>
                      <span className="charge-forme" style={{ "--colonnes": forme[0].length, "--couleur": piece.couleur } as CSSProperties}>
                        {[...forme.join("")].map((carre, n) => <span key={n} data-plein={carre === "#" || undefined} />)}
                      </span>
                      <span className="charge-nom"><Animal nom={piece.animal} />{nom(i)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="actions">
                <button type="button" className="bouton bouton-bleu" onClick={tourner}>
                  <svg width="24" height="24" viewBox="0 0 26 26" aria-hidden="true"><path d="M21 9A9 9 0 1 0 22 15M22 3v7h-7" /></svg>
                  {t.tourner}
                </button>
                <button type="button" className="bouton bouton-jaune" onClick={aider}>{t.aide(PRIX_AIDE)}</button>
                <button type="button" className="bouton bouton-clair" onClick={vider}>{t.vider}</button>
              </div>
            </>
          )}
        </div>
      </div>
    </PageJeu>
  );
}
