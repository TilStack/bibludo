import Link from "next/link";
import { Logo } from "./Icones";

export function EnTete({ titre = "Bibludo", children }: { titre?: string; children?: React.ReactNode }) {
  return (
    <header className="entete">
      <Link href="/" className="entete-lien" aria-label={`${titre}, revenir à l'accueil`}>
        <Logo />
        <span>{titre}</span>
      </Link>
      {children}
    </header>
  );
}
