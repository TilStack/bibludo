/** Garde la ponctuation double sur la même ligne que le mot voisin. */
export const typo = (texte: string) => texte.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

export const sansAccents = (texte: string) => texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** Reconnaît un texte en chinois, qui s'écrit sans espaces entre les mots. */
export const CHINOIS = /\p{Script=Han}/u;

/** Retire les coupures facultatives, qui n'aident que les mots longs affichés dans un petit espace. */
export const sansCesures = (texte: string) => texte.replaceAll("\u00ad", "");
