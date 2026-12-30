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
  ru: { nom: "Русский", region: "ru_RU" },
  ar: { nom: "العربية", region: "ar_AR", deDroiteAGauche: true },
  he: { nom: "עברית", region: "he_IL", deDroiteAGauche: true },
} as const;

export type Langue = keyof typeof LANGUES;

export const CODES = Object.keys(LANGUES) as Langue[];
/** L'arabe et l'hébreu se lisent de droite à gauche : la page et les grilles de lettres sont inversées. */
export const deDroiteAGauche = (langue: Langue) => "deDroiteAGauche" in LANGUES[langue];

/** Cette langue garde des adresses sans préfixe : `/jeux`, et non `/fr/jeux`. */
export const LANGUE_PAR_DEFAUT: Langue = "fr";

export const estLangue = (code: string | undefined): code is Langue => code !== undefined && Object.hasOwn(LANGUES, code);

/** Dans l'application mobile, aucun serveur ne réécrit les adresses : le français prend aussi son préfixe. */
const SANS_PREFIXE = process.env.NEXT_PUBLIC_APPLI ? undefined : LANGUE_PAR_DEFAUT;

/** Adresse d'une page dans une langue : `/jeux` devient `/en/jeux` en anglais. */
export function adresse(langue: Langue, chemin: string) {
  if (langue === SANS_PREFIXE) return chemin;
  return chemin === "/" ? `/${langue}` : `/${langue}${chemin}`;
}

/** Langue d'une adresse, d'après son premier segment. */
export function langueDe(chemin: string): Langue {
  const code = chemin.split("/")[1];
  return estLangue(code) ? code : LANGUE_PAR_DEFAUT;
}
