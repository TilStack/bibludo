import Link from "next/link";
import { EnTete } from "@/components/EnTete";

export default function PageIntrouvable() {
  return (
    <div className="page page-contact">
      <EnTete />
      <main className="contenu">
        <h1 className="titre">Cette page est introuvable</h1>
        <p className="intro">L&apos;adresse est peut-être incomplète, ou la page a changé de place.</p>
        <p><Link className="bouton bouton-rouge" href="/">Revenir à l&apos;accueil</Link></p>
      </main>
    </div>
  );
}
