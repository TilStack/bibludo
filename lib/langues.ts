/**
 * Langues du site. Pour en ajouter une : une ligne ici, `textes/<code>.ts`, le dossier
 * `content/<code>/` et ses lettres dans `lib/mots-meles.ts`. Les tests signalent ce qui manque.
 */
export const LANGUES = {
  fr: { nom: "Français", region: "fr_FR" },
  en: { nom: "English", region: "en_GB" },
  de: { nom: "Deutsch", region: "de_DE" },
  es: { nom: "Español", region: "es_ES" },
  it: { nom: "Italiano", region: "it_IT" },
  zh: { nom: "简体中文", region: "zh_CN" },
} as const;

export type Langue = keyof typeof LANGUES;

export const CODES = Object.keys(LANGUES) as Langue[];
/** Cette langue garde des adresses sans préfixe : `/jeux`, et non `/fr/jeux`. */
export const LANGUE_PAR_DEFAUT: Langue = "fr";

export const estLangue = (code: string | undefined): code is Langue => code !== undefined && Object.hasOwn(LANGUES, code);

/** Adresse d'une page dans une langue : `/jeux` devient `/en/jeux` en anglais. */
export function adresse(langue: Langue, chemin: string) {
  if (langue === LANGUE_PAR_DEFAUT) return chemin;
  return chemin === "/" ? `/${langue}` : `/${langue}${chemin}`;
}

/** Langue d'une adresse, d'après son premier segment. */
export function langueDe(chemin: string): Langue {
  const code = chemin.split("/")[1];
  return estLangue(code) ? code : LANGUE_PAR_DEFAUT;
}
