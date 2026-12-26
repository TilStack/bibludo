import Link from "next/link";
import { Icone, Logo } from "./Icones";
import { Retour } from "./Retour";

interface Props {
  titre?: string;
  /** Destination fixe du bouton Retour. Par défaut : la page précédente. */
  retour?: string;
  /** Bouton « Offrir un café », inutile sur la page de don elle-même. */
  cafe?: boolean;
  children?: React.ReactNode;
}

export function EnTete({ titre = "Bibludo", retour, cafe = true, children }: Props) {
  return (
    <header className="entete">
      <Retour vers={retour} />
      <Link href="/" className="entete-lien" aria-label={`${titre}, revenir à l'accueil`}>
        <Logo />
        <span>{titre}</span>
      </Link>
      {children}
      {cafe && (
        <Link href="/don" className={children ? "cafe cafe-court" : "cafe"} aria-label="Offrir un café">
          <Icone nom="tasse" taille={22} />
          <span>Offrir un café</span>
        </Link>
      )}
    </header>
  );
}
