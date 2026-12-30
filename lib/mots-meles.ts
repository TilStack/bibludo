import type { Langue } from "./langues.ts";
import { melanger, type Niveau } from "./quiz.ts";
import { enLettres } from "./texte.ts";

export { enLettres };

export interface MotCache {
  mot: string;
  indice: string;
  reference: string;
}

/** Les mots d'un thème vont du plus facile au plus difficile à deviner. */
export interface Theme {
  id: string;
  titre: string;
  mots: MotCache[];
}

export interface Grille {
  /** Lettres de la grille, ligne par ligne. */
  lettres: string[];
  mots: (MotCache & { cases: number[] })[];
}

type Hasard = () => number;

export const COLONNES = 9;
export const POINTS_MOT = 20;
export const PENALITE = 2;

const DROITES = [[1, 0], [0, 1]];
const DIAGONALES = [[1, 1], [1, -1]];
const A_LENVERS = [[-1, 0], [0, -1], [-1, -1], [-1, 1]];

/** `parmi` : le tirage se limite aux premiers mots du thème, les plus faciles. */
export const REGLES: Record<Niveau, { lignes: number; mots: number; parmi: number; directions: number[][] }> = {
  0: { lignes: 9, mots: 6, parmi: 8, directions: DROITES },
  1: { lignes: 10, mots: 8, parmi: 10, directions: [...DROITES, ...DIAGONALES] },
  2: { lignes: 11, mots: 10, parmi: 10, directions: [...DROITES, ...DIAGONALES, ...A_LENVERS] },
};

/** Les lettres de chaque langue, telles que les grilles les écrivent. Le chinois n'a pas d'alphabet. */
const LATIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const ALPHABETS: Record<Langue, string> = {
  fr: LATIN, en: LATIN, de: LATIN, es: LATIN, it: LATIN, zh: "",
  ru: "АБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ",
  ar: "ءؤئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي",
  he: "אבגדהוזחטיכלמנסעפצקרשת",
};

/** La lettre d'une touche du clavier, ou `null` si ce n'en est pas une dans cette langue. */
export function lettreTapee(touche: string, langue: Langue) {
  const lettre = enLettres(touche);
  return lettre.length === 1 && ALPHABETS[langue].includes(lettre) ? lettre : null;
}

/** Lettres de remplissage, à peu près dans les proportions de chaque langue. */
const REMPLISSAGE: Record<Langue, string> = {
  fr: "EEEEEEAAAAIIIISSSNNNRRRTTTOOOLLLUUUDDCCMMPPGBVHFQJXYZ",
  en: "EEEEEEAAAAOOOOIIITTTTNNNSSSRRRHHHLLLDDUUCCMMWWFFGGYYPPBBVKJXQZ",
  de: "EEEEEEEENNNNNIIIISSSRRRAAATTTDDHHUULLCCGGMOOBWFKZPV",
  es: "EEEEEEAAAAAAOOOOSSSNNNRRRIIILLLDDDUUTTTCCMMPPBGVYQHFZJ",
  it: "EEEEEEAAAAAAIIIIIOOOOONNNLLLRRRTTTSSSCCDDUUPPMMVGHFBQZ",
  zh: "山水光天地月星云风雨花草树木石火田路门城海河江泉果麦羊牛马鱼鸟船灯书言心手目耳",
  ru: "ОООООООЕЕЕЕЕЕААААААИИИИИННННТТТТССССРРРВВВЛЛЛККММДДППУУЯЫЬГЗБЧЙХЖШЮЦЩЭФ",
  ar: "اااااااالللللييييممممنننررروووتتتببعععددهههسسفففقققككححجخصشضطةذثغزظىءئ",
  he: "יייייייווווווהההההלללללאאאאמממממררררתתתתבבבשששננכככעעחחדדפקצגסטז",
};

/** Mots que le remplissage ne doit pas former par accident sur un site familial, toutes langues réunies. */
const MOTS_EXCLUS = [
  "BITE", "CHIER", "COCU", "CONNE", "CUL", "ENCULE", "MERDE", "NAZI", "NEGRE", "NIQUE",
  "PENIS", "PUTE", "SALOPE", "SATAN", "SEIN", "SEX", "VIOL",
  "ANUS", "ARSE", "ASS", "BITCH", "COCK", "CRAP", "CUNT", "DICK", "DYKE", "FAG", "FUCK", "HELL", "NIGG", "PISS",
  "PORN", "PUSSY", "RAPE", "SHIT", "SLUT", "TITS", "WANK", "WHORE",
  "ARSCH", "FICK", "FOTZE", "HURE", "KACK", "NUTTE", "SCHEIS", "TITTE",
  "CABRON", "CACA", "COJON", "CONO", "MIERDA", "PEDO", "POLLA", "PUTA", "PUTO", "TETA", "VERGA",
  "CAZZO", "FIGA", "MERDA", "STRONZ", "TETTE", "TROIA",
  "БЛЯ", "ГЕЙ", "ГОВНО", "ЖИД", "ЖОПА", "ЕБАТ", "МУДАК", "ПИЗД", "СЕКС", "СУКА", "ХУЙ", "ХУЕ", "ХУЯ", "ШЛЮХ",
  "خرا", "زب", "شرموط", "طيز", "عاهر", "قحب", "كس", "نيك", "عرص",
  "זונה", "חרא", "כוס", "זינ", "שרמוט", "מניאק", "סקס",
];

const DIRECTIONS = [...DROITES, ...DIAGONALES, ...A_LENVERS];

/** Cases traversées depuis `depart`, ou `null` si la ligne sort de la grille. */
function tracer(depart: number, [dx, dy]: number[], longueur: number, lignes: number) {
  const x = depart % COLONNES;
  const y = Math.floor(depart / COLONNES);
  const finX = x + dx * (longueur - 1);
  const finY = y + dy * (longueur - 1);
  if (finX < 0 || finX >= COLONNES || finY < 0 || finY >= lignes) return null;
  return Array.from({ length: longueur }, (_, i) => (y + dy * i) * COLONNES + x + dx * i);
}

/** Cases où se lit chaque présence du mot, dans toutes les directions. */
export function trouver(lettres: readonly string[], mot: string) {
  const lignes = lettres.length / COLONNES;
  return lettres.flatMap((_, depart) =>
    lettres[depart] !== mot[0] ? [] : DIRECTIONS.flatMap((direction) => {
      const cases = tracer(depart, direction, mot.length, lignes);
      return cases?.every((c, i) => lettres[c] === mot[i]) ? [cases] : [];
    }),
  );
}

function placer(mots: MotCache[], niveau: Niveau, hasard: Hasard) {
  const { lignes, directions } = REGLES[niveau];
  const lettres = Array<string>(COLONNES * lignes).fill("");
  const places: Grille["mots"] = [];
  for (const mot of [...mots].sort((a, b) => b.mot.length - a.mot.length)) {
    const texte = enLettres(mot.mot);
    const possibles = lettres.flatMap((_, depart) =>
      directions.flatMap((direction) => {
        const cases = tracer(depart, direction, texte.length, lignes);
        return cases?.every((c, i) => lettres[c] === "" || lettres[c] === texte[i]) ? [cases] : [];
      }),
    );
    if (possibles.length === 0) return null;
    const cases = possibles[Math.floor(hasard() * possibles.length)];
    cases.forEach((c, i) => { lettres[c] = texte[i]; });
    places.push({ ...mot, cases });
  }
  return { lettres, places };
}

/** Vrai si un mot exclu se lit dans la grille, sauf à l'intérieur d'un mot caché : « Tarse » reste permis. */
export function contientMotExclu(lettres: readonly string[], mots: readonly { cases: number[] }[]) {
  return MOTS_EXCLUS.some((exclu) =>
    trouver(lettres, exclu).some((cases) => !mots.some((m) => cases.every((c) => m.cases.includes(c)))),
  );
}

/** Tire les mots du thème, les cache et complète la grille. */
export function creerGrille(theme: Theme, niveau: Niveau, langue: Langue, hasard: Hasard = Math.random): Grille {
  const regle = REGLES[niveau];
  const remplissage = REMPLISSAGE[langue];
  const mots = melanger(theme.mots.slice(0, regle.parmi), hasard).slice(0, regle.mots);
  for (let essai = 0; essai < 500; essai++) {
    const base = placer(mots, niveau, hasard);
    if (!base) continue;
    const lettres = base.lettres.map((l) => l || remplissage[Math.floor(hasard() * remplissage.length)]);
    const uniques = mots.every((m) => trouver(lettres, enLettres(m.mot)).length === 1);
    if (!uniques || contientMotExclu(lettres, base.places)) continue;
    return { lettres, mots: mots.map((m) => base.places.find((p) => p.mot === m.mot)!) };
  }
  throw new Error(`Grille impossible : ${theme.id}, niveau ${niveau}`);
}

/** Le thème joué il y a le plus longtemps, ou jamais. `vus` va du plus ancien au plus récent. */
export function choisirTheme(themes: readonly Theme[], vus: readonly string[], hasard: Hasard = Math.random) {
  return melanger(themes, hasard).sort((a, b) => vus.lastIndexOf(a.id) - vus.lastIndexOf(b.id))[0];
}

/**
 * Cases entre deux lettres, extrémités comprises, ou `null` si elles ne sont pas alignées.
 * Avec `aimanter`, la ligne suit la direction la plus proche : utile quand le doigt dévie.
 */
export function ligneEntre(debut: number, fin: number, lignes: number, aimanter = false) {
  let dx = (fin % COLONNES) - (debut % COLONNES);
  let dy = Math.floor(fin / COLONNES) - Math.floor(debut / COLONNES);
  let longueur = Math.max(Math.abs(dx), Math.abs(dy)) + 1;
  if (dx !== 0 && dy !== 0 && Math.abs(dx) !== Math.abs(dy)) {
    if (!aimanter) return null;
    if (Math.abs(dx) > 2 * Math.abs(dy)) dy = 0;
    else if (Math.abs(dy) > 2 * Math.abs(dx)) dx = 0;
  }
  for (; longueur > 0; longueur--) {
    const cases = tracer(debut, [Math.sign(dx), Math.sign(dy)], longueur, lignes);
    if (cases) return cases;
  }
  return null;
}

/** Indice du mot sélectionné, lu dans un sens ou dans l'autre, ou -1. */
export function motSelectionne(grille: Grille, cases: readonly number[]) {
  const cle = [...cases].sort((a, b) => a - b).join();
  return grille.mots.findIndex((m) => [...m.cases].sort((a, b) => a - b).join() === cle);
}

export function pointsMots(trouves: readonly number[], aides: readonly number[], rates: number) {
  const gagnes = trouves.reduce((total, i) => total + (aides.includes(i) ? POINTS_MOT / 2 : POINTS_MOT), 0);
  return Math.max(0, gagnes - rates * PENALITE);
}
