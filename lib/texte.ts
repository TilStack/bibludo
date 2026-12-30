/** Garde la ponctuation double sur la même ligne que le mot voisin. */
export const typo = (texte: string) => texte.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

export const sansAccents = (texte: string) => texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const FINALES: Record<string, string> = { ך: "כ", ם: "מ", ן: "נ", ף: "פ", ץ: "צ" };

/**
 * Un mot en lettres de grille : majuscules sans accents. Le « Й » russe est une lettre à part entière.
 * L'arabe perd ses voyelles et les formes de l'alif ; l'hébreu, ses points et ses lettres finales.
 */
export const enLettres = (mot: string) =>
  mot.normalize("NFC").toUpperCase().split("Й").map(sansAccents).join("Й")
    .replace(/[\u0591-\u05bd\u05bf\u05c1-\u05c7\u0640\u064b-\u0652\u0670]/g, "").normalize("NFC")
    .replace(/[أإآٱ]/g, "ا").replace(/[ךםןףץ]/g, (lettre) => FINALES[lettre]);

/** Reconnaît un texte en chinois, qui s'écrit sans espaces entre les mots. */
export const CHINOIS = /\p{Script=Han}/u;

const SEMITIQUE = /[\u0590-\u06ff]/;
/** « et », « le », « dans »… s'écrivent collés au mot, en arabe comme en hébreu. */
const PREFIXES = /^(?:[והבלמכש]{1,2}|[وف]?(?:[بلك]?ال|لل|[بلك])|[وف])(?=\p{L}{2})/u;

/** Dit si un texte, écrit en lettres de grille, cite un mot, même décliné ou précédé d'une particule. */
export function motsCites(texte: string) {
  const mots = new Set(texte.split(/[^\p{L}]+/u));
  if (SEMITIQUE.test(texte)) for (const mot of [...mots]) mots.add(mot.replace(PREFIXES, "")).add(mot.slice(1));
  const entiers = [...mots];
  return (mot: string) => {
    if (mots.has(mot)) return true;
    if (CHINOIS.test(mot)) return texte.includes(mot);
    if (!/\p{Script=Cyrillic}/u.test(mot)) return false;
    const radical = mot.replace(/[АЕИЙОУЫЬЭЮЯ]$/u, "");
    return radical.length > 2 && entiers.some((m) => m.startsWith(radical) && m.length <= mot.length + 3);
  };
}

/** Retire les coupures facultatives, qui n'aident que les mots longs affichés dans un petit espace. */
export const sansCesures = (texte: string) => texte.replaceAll("\u00ad", "");
