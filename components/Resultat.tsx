import Link from "next/link";
import { etoiles } from "@/lib/quiz";

interface Props {
  titreRef: React.RefObject<HTMLHeadingElement | null>;
  points: number;
  maximum: number;
  /** Record à ce niveau avant cette partie. */
  record: number;
  rejouer: () => void;
  children: React.ReactNode;
}

/** Écran de fin commun à tous les jeux. */
export function Resultat({ titreRef, points, maximum, record, rejouer, children }: Props) {
  const n = etoiles(points, maximum);
  const battu = points > record;
  return (
    <section className="resultat">
      <svg width="264" height="88" viewBox="0 0 264 88" role="img" aria-label={`${n} ${n > 1 ? "étoiles" : "étoile"} sur 3`}>
        {[
          "M44 8l11 23 25 3-18 17 5 25-23-12-23 12 5-25L8 34l25-3z",
          "M132 4l12 25 27 3-20 19 5 27-24-13-24 13 5-27-20-19 27-3z",
          "M220 8l11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3z",
        ].map((d, i) => <path key={d} d={d} className={i < n ? "etoile pleine" : "etoile"} />)}
      </svg>
      <h1 ref={titreRef} tabIndex={-1}>{points} points sur {maximum}</h1>
      <p>{children}</p>
      {(battu || record > 0) && (
        <p><strong>{battu ? (record > 0 ? `Nouveau record\u00a0! L'ancien était de ${record} points.` : "C'est ton premier record à ce niveau.") : `Ton record à ce niveau\u00a0: ${record} points.`}</strong></p>
      )}
      <div className="actions">
        <button type="button" className="bouton bouton-rouge" onClick={rejouer}>Rejouer</button>
        <Link href="/jeux" className="bouton bouton-doux">Tous les jeux</Link>
      </div>
    </section>
  );
}
