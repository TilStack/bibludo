import { EnTete } from "./EnTete";

interface Props {
  id: string;
  titre: string;
  /** Les deux tracés du décor de bas de page, dans une boîte de 1440 × 170. */
  decor: readonly [string, string];
  points?: number;
  children: React.ReactNode;
}

export function PageJeu({ id, titre, decor, points, children }: Props) {
  return (
    <div className={`page page-jeu page-${id}`}>
      <svg className="vagues" viewBox="0 0 1440 170" preserveAspectRatio="none" aria-hidden="true">
        <path d={decor[0]} />
        <path d={decor[1]} />
      </svg>
      <EnTete titre={titre} retour="/jeux">{points !== undefined && <div className="points">{points} pts</div>}</EnTete>
      <main className="contenu">{children}</main>
    </div>
  );
}
