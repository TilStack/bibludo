"use client";

import { etoiles } from "@/lib/quiz";
import { Lien, useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";

interface Props {
  titreRef: React.RefObject<HTMLHeadingElement | null>;
  points: number;
  maximum: number;
  /** Record à ce niveau avant cette partie. Absent si la partie n'est pas enregistrée. */
  record?: number;
  /** Titre et nombre d'étoiles, si le score ne se compte pas sur un maximum. */
  titre?: string;
  gagnees?: number;
  rejouer: () => void;
  /** Texte du bouton, si « Rejouer » ne convient pas. */
  bouton?: string;
  /** Autres boutons, avant « Tous les jeux ». */
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const COULEURS = ["#e23b2e", "#ffc629", "#2fa866", "#3f86d4", "#f99b3d"];

/** Positions et rythmes variés, mais fixes. Invisibles si le joueur préfère moins d'animations. */
export function Confettis() {
  return (
    <div className="confettis" aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`, background: COULEURS[i % COULEURS.length],
            animationDelay: `${(i * 7) % 10 / 10}s`, animationDuration: `${2 + (i * 3) % 5 / 4}s`,
          }}
        />
      ))}
    </div>
  );
}

/** Écran de fin commun à tous les jeux. */
export function Resultat({ titreRef, points, maximum, record, titre, gagnees, rejouer, bouton, actions, children }: Props) {
  const { partie: t, site } = useTextes();
  const n = gagnees ?? etoiles(points, maximum);
  const battu = record !== undefined && points > record;
  return (
    <section className="resultat">
      {n > 0 && <Confettis />}
      <Mascotte pose={n > 1 ? "joie" : "encourager"} />
      <svg width="264" height="88" viewBox="0 0 264 88" role="img" aria-label={t.etoiles(n)}>
        {[
          "M44 8l11 23 25 3-18 17 5 25-23-12-23 12 5-25L8 34l25-3z",
          "M132 4l12 25 27 3-20 19 5 27-24-13-24 13 5-27-20-19 27-3z",
          "M220 8l11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3z",
        ].map((d, i) => <path key={d} d={d} className={i < n ? "etoile pleine" : "etoile"} />)}
      </svg>
      <h1 ref={titreRef} tabIndex={-1}>{titre ?? t.score(points, maximum)}</h1>
      <p>{children}</p>
      {record !== undefined && (battu || record > 0) && (
        <p><strong>{battu ? (record > 0 ? t.nouveauRecord(record) : t.premierRecord) : t.record(record)}</strong></p>
      )}
      <div className="actions">
        <button type="button" className="bouton bouton-rouge" onClick={rejouer}>{bouton ?? t.rejouer}</button>
        {actions}
        <Lien href="/jeux" className="bouton bouton-doux">{site.tousLesJeux}</Lien>
      </div>
    </section>
  );
}
