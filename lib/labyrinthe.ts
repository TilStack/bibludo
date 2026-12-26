import { melanger, type Niveau } from "./quiz.ts";

export interface Labyrinthe {
  taille: number;
  /** Une case sur deux est un rocher ou un passage, ligne par ligne. */
  murs: boolean[];
  depart: number;
  sortie: number;
  cruches: number[];
}

export interface EtatLabyrinthe {
  position: number;
  pas: number;
  /** Cruches ramassées, dans l'ordre. */
  prises: readonly number[];
}

export type Direction = "haut" | "bas" | "gauche" | "droite";
type Hasard = () => number;

export const CRUCHES = 3;
export const POINTS_CRUCHE = 20;
export const POINTS_CHEMIN = 60;
export const SCORE_MAXIMUM = CRUCHES * POINTS_CRUCHE + POINTS_CHEMIN;

/** `passages` : rochers retirés après coup. Plusieurs routes deviennent possibles, il faut choisir la plus courte. */
export const REGLES_LABYRINTHE: Record<Niveau, { taille: number; passages: number }> = {
  0: { taille: 11, passages: 0 },
  1: { taille: 13, passages: 4 },
  2: { taille: 15, passages: 8 },
};

export const pasDe = (taille: number): Record<Direction, number> => ({ haut: -taille, bas: taille, gauche: -1, droite: 1 });

/** Le tour du plan est fait de rochers : aucune case ouverte n'a de voisine hors du plan. */
export const ouvertures = ({ taille, murs }: Pick<Labyrinthe, "taille" | "murs">, position: number) =>
  (Object.entries(pasDe(taille)) as [Direction, number][]).filter(([, pas]) => !murs[position + pas]).map(([direction]) => direction);

export const partieFinie = (labyrinthe: Labyrinthe, etat: EtatLabyrinthe) =>
  etat.position === labyrinthe.sortie && etat.prises.length === labyrinthe.cruches.length;

/** Nombre de pas depuis `depart` jusqu'à chaque case, `Infinity` pour les rochers. */
export function distances(labyrinthe: Pick<Labyrinthe, "taille" | "murs">, depart: number) {
  const pas = Array<number>(labyrinthe.murs.length).fill(Infinity);
  pas[depart] = 0;
  const file = [depart];
  for (const position of file) {
    for (const direction of ouvertures(labyrinthe, position)) {
      const voisine = position + pasDe(labyrinthe.taille)[direction];
      if (pas[voisine] !== Infinity) continue;
      pas[voisine] = pas[position] + 1;
      file.push(voisine);
    }
  }
  return pas;
}

/** Longueur du trajet le plus court qui passe par toutes les cruches, puis par l'oasis. */
export function plusCourt(labyrinthe: Labyrinthe) {
  const { cruches, depart, sortie } = labyrinthe;
  const depuis = new Map([depart, ...cruches].map((c) => [c, distances(labyrinthe, c)]));
  const parcourir = (position: number, reste: number[]): number =>
    reste.length === 0
      ? depuis.get(position)![sortie]
      : Math.min(...reste.map((c) => depuis.get(position)![c] + parcourir(c, reste.filter((r) => r !== c))));
  return parcourir(depart, cruches);
}

function creuser(taille: number, hasard: Hasard) {
  const murs = Array<boolean>(taille * taille).fill(true);
  const depart = taille + 1;
  murs[depart] = false;
  const pile = [depart];
  while (pile.length > 0) {
    const position = pile[pile.length - 1];
    const x = position % taille;
    const y = Math.floor(position / taille);
    const suites = [[0, -1], [1, 0], [0, 1], [-1, 0]].filter(([dx, dy]) => {
      const [vx, vy] = [x + 2 * dx, y + 2 * dy];
      return vx > 0 && vx < taille && vy > 0 && vy < taille && murs[vy * taille + vx];
    });
    if (suites.length === 0) {
      pile.pop();
      continue;
    }
    const [dx, dy] = suites[Math.floor(hasard() * suites.length)];
    const pas = dy * taille + dx;
    murs[position + pas] = false;
    murs[position + 2 * pas] = false;
    pile.push(position + 2 * pas);
  }
  return murs;
}

/** Retire des rochers qui séparent deux couloirs. */
function ouvrir(murs: boolean[], taille: number, nombre: number, hasard: Hasard) {
  const separations = murs.flatMap((mur, c) => {
    const x = c % taille;
    const y = Math.floor(c / taille);
    const interieur = x > 0 && x < taille - 1 && y > 0 && y < taille - 1;
    return mur && interieur && x % 2 !== y % 2 ? [c] : [];
  });
  for (const c of melanger(separations, hasard).slice(0, nombre)) murs[c] = false;
}

export function creerLabyrinthe(niveau: Niveau, hasard: Hasard = Math.random): Labyrinthe {
  const { taille, passages } = REGLES_LABYRINTHE[niveau];
  const depart = taille + 1;
  const sortie = taille * (taille - 1) - 2;
  for (let essai = 0; essai < 500; essai++) {
    const murs = creuser(taille, hasard);
    ouvrir(murs, taille, passages, hasard);
    const pas = distances({ taille, murs }, depart);
    // Les cruches sont au fond des impasses, plutôt loin du départ.
    const impasses = murs
      .flatMap((mur, c) => (!mur && c !== depart && c !== sortie && ouvertures({ taille, murs }, c).length === 1 ? [c] : []))
      .sort((a, b) => pas[b] - pas[a])
      .slice(0, 2 * CRUCHES);
    if (impasses.length < CRUCHES) continue;
    return { taille, murs, depart, sortie, cruches: melanger(impasses, hasard).slice(0, CRUCHES) };
  }
  throw new Error(`Labyrinthe impossible, niveau ${niveau}`);
}

/** Avance tout droit jusqu'au prochain virage, croisement, cruche ou à l'oasis. `null` si un rocher bloque. */
export function avancer(labyrinthe: Labyrinthe, etat: EtatLabyrinthe, direction: Direction): EtatLabyrinthe | null {
  const pas = pasDe(labyrinthe.taille)[direction];
  const { murs, cruches, sortie } = labyrinthe;
  if (murs[etat.position + pas]) return null;
  let { position, pas: total } = etat;
  do {
    position += pas;
    total++;
    if (cruches.includes(position) && !etat.prises.includes(position)) {
      return { position, pas: total, prises: [...etat.prises, position] };
    }
  } while (position !== sortie && !murs[position + pas] && ouvertures(labyrinthe, position).length === 2);
  return { ...etat, position, pas: total };
}

/** Les cruches, plus un bonus à l'arrivée : entier sur le trajet le plus court, nul s'il est deux fois plus long. */
export function pointsLabyrinthe(prises: number, pas: number, optimal: number, arrive: boolean) {
  const bonus = arrive ? Math.round(POINTS_CHEMIN * Math.max(0, 2 - pas / optimal)) : 0;
  return prises * POINTS_CRUCHE + bonus;
}
