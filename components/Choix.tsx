interface Props<T> {
  nom: string;
  options: readonly { valeur: T; texte: string }[];
  valeur: T | undefined;
  onChange: (valeur: T) => void;
}

/** Groupe de boutons dont un seul est actif. */
export function Choix<T extends string | number>({ nom, options, valeur, onChange }: Props<T>) {
  return (
    <div role="group" aria-label={nom} className="choix">
      {options.map((option) => (
        <button
          key={option.valeur} type="button" aria-pressed={option.valeur === valeur}
          onClick={() => onChange(option.valeur)}
        >
          {option.texte}
        </button>
      ))}
    </div>
  );
}
