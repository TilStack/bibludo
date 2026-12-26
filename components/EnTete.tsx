import Link from "next/link";
import { Logo } from "./Icones";
import { Retour } from "./Retour";

interface Props {
  titre?: string;
  /** Destination fixe du bouton Retour. Par défaut : la page précédente. */
  retour?: string;
  children?: React.ReactNode;
}

export function EnTete({ titre = "Bibludo", retour, children }: Props) {
  return (
    <header className="entete">
      <Retour vers={retour} />
      <Link href="/" className="entete-lien" aria-label={`${titre}, revenir à l'accueil`}>
        <Logo />
        <span>{titre}</span>
      </Link>
      {children}
    </header>
  );
}
