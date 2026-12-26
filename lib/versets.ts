import { melanger, type Niveau, type Palier } from "./quiz.ts";
import { CHINOIS, typo } from "./texte.ts";

export interface Verset {
  id: string;
  niveau: Palier;
  /** Le verset, avec les mots à trouver entre crochets. */
  texte: string;
  /** Mots en trop, mélangés aux bons. */
  intrus: string[];
  reference: string;
}

export interface VersetTire extends Verset {
  /** Les mots proposés : les bons et les intrus. */
  mots: string[];
}

/** Un mot du verset, ou un bout de phrase en chinois. `trou` est le rang du trou, entouré de ce qui doit rester collé à lui. */
export interface Morceau {
  avant: string;
  trou?: number;
  apres: string;
}

export const VERSETS_PAR_PARTIE = 5;
export const POINTS_VERSET = 30;
const POINTS_PERDUS = 10;
export const SCORE_MAXIMUM = VERSETS_PAR_PARTIE * POINTS_VERSET;
/** Après deux essais ratés, le joueur peut voir la réponse. */
export const ESSAIS_AVANT_REPONSE = 2;

/** Nombre de versets faciles, moyens et difficiles selon le niveau choisi. */
export const DOSAGE_VERSETS: Record<Niveau, [number, number, number]> = {
  0: [3, 2, 0],
  1: [1, 3, 1],
  2: [0, 2, 3],
};

/** Points d'un verset complété après `erreurs` essais ratés. */
export const pointsVerset = (erreurs: number) => Math.max(POINTS_PERDUS, POINTS_VERSET - POINTS_PERDUS * erreurs);

/** Les mots à trouver, dans l'ordre du verset. */
export const solution = (texte: string) => [...texte.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);

/** Ce qui sépare deux morceaux du verset à l'écran. */
export const separateur = (texte: string) => (CHINOIS.test(texte) ? "" : " ");

/** Découpe le verset en lignes, puis en mots. Le chinois n'a pas d'espaces : il se coupe autour des trous. */
export function decouper(texte: string): Morceau[][] {
  let trou = 0;
  return texte.split("\n").map((ligne) =>
    (CHINOIS.test(ligne) ? ligne.match(/\[[^\]]+\][^\p{Script=Han}[]*|[^[]+/gu)! : typo(ligne).split(" ")).map((mot) => {
      const m = mot.match(/^(.*)\[[^\]]+\](.*)$/);
      return m ? { avant: m[1], trou: trou++, apres: m[2] } : { avant: mot, apres: "" };
    }),
  );
}

/** Rangs des trous mal remplis. */
export const malPlaces = (texte: string, reponses: readonly (string | null)[]) =>
  solution(texte).flatMap((mot, i) => (reponses[i] === mot ? [] : [i]));

/** Tire cinq versets, d'abord ceux que le joueur n'a pas vus ou a vus il y a longtemps. */
export function tirerVersets(
  versets: readonly Verset[],
  niveau: Niveau,
  vus: readonly string[] = [],
  hasard: () => number = Math.random,
): VersetTire[] {
  const paliers: Palier[] = [1, 2, 3];
  return paliers.flatMap((palier, i) =>
    melanger(versets.filter((v) => v.niveau === palier), hasard)
      .sort((a, b) => vus.lastIndexOf(a.id) - vus.lastIndexOf(b.id))
      .slice(0, DOSAGE_VERSETS[niveau][i])
      .map((v) => ({ ...v, mots: melanger([...solution(v.texte), ...v.intrus], hasard) })),
  );
}
