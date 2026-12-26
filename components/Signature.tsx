import { SITE } from "@/lib/site";

/** Signature du créateur : ouvre son portfolio dans un nouvel onglet. */
export function Signature() {
  return (
    <a className="createur" href={SITE.createur.portfolio} target="_blank" rel="noopener">
      <strong>Created by {SITE.createur.nom}</strong>
      <span>{SITE.createur.mention}</span>
    </a>
  );
}
