import { projeter } from "./carte.ts";
import { melanger, type Niveau } from "./quiz.ts";

export interface Ville {
  id: string;
  nom: string;
  /** Longitude et latitude. */
  position: number[];
}

export interface Etape {
  ville: string;
  /** Deux indices pour la même scène : l'un très connu, l'autre moins. */
  facile: string;
  difficile: string;
  reference: string;
  /** Points de passage depuis l'étape précédente, pour que la route suive la mer. */
  par?: number[][];
  /** Villes qu'on ne propose pas, car l'indice leur irait aussi. */
  ambigues?: string[];
}

export interface Voyage {
  id: string;
  titre: string;
  depart: string;
  etapes: Etape[];
}

export interface EtapeTiree extends Etape {
  indice: string;
  /** Identifiants des villes proposées. */
  choix: string[];
}

type Hasard = () => number;

export const ETAPES_PAR_VOYAGE = 8;
export const POINTS_ETAPE = 20;
export const SCORE_MAXIMUM = ETAPES_PAR_VOYAGE * POINTS_ETAPE;

/**
 * `proches` : les mauvaises réponses sont tirées parmi autant de villes, les plus voisines de la bonne.
 * Plus elles sont proches, plus on hésite.
 */
export const REGLES_VOYAGES: Record<Niveau, { choix: number; proches: number }> = {
  0: { choix: 3, proches: Infinity },
  1: { choix: 4, proches: 8 },
  2: { choix: 5, proches: 5 },
};

/** Le voyage joué il y a le plus longtemps, ou jamais. `vus` va du plus ancien au plus récent. */
export function choisirVoyage(voyages: readonly Voyage[], vus: readonly string[], hasard: Hasard = Math.random) {
  return melanger(voyages, hasard).sort((a, b) => vus.lastIndexOf(a.id) - vus.lastIndexOf(b.id))[0];
}

export function preparerVoyage(voyage: Voyage, villes: readonly Ville[], niveau: Niveau, hasard: Hasard = Math.random): EtapeTiree[] {
  const { choix, proches } = REGLES_VOYAGES[niveau];
  const point = (id: string) => projeter(villes.find((v) => v.id === id)!.position);
  return voyage.etapes.map((etape, i) => {
    const [x, y] = point(etape.ville);
    const distance = (id: string) => Math.hypot(point(id)[0] - x, point(id)[1] - y);
    // Paul n'est plus dans les villes déjà traversées : les proposer aiderait à deviner.
    const exclues = [voyage.depart, ...voyage.etapes.slice(0, i + 1).map((e) => e.ville), ...(etape.ambigues ?? [])];
    const autres = villes.map((v) => v.id).filter((id) => !exclues.includes(id)).sort((a, b) => distance(a) - distance(b));
    const facile = niveau === 0 || (niveau === 1 && hasard() < 0.5);
    return {
      ...etape,
      indice: facile ? etape.facile : etape.difficile,
      choix: melanger([etape.ville, ...melanger(autres.slice(0, proches), hasard).slice(0, choix - 1)], hasard),
    };
  });
}

const MARGE = 90;
const PROPORTION = 1.4;

/** Partie de la carte à montrer : tout le voyage, avec une marge et des proportions stables. */
export function cadrer(voyage: Voyage, villes: readonly Ville[]) {
  const lieux = [voyage.depart, ...voyage.etapes.map((e) => e.ville)].map((id) => villes.find((v) => v.id === id)!.position);
  const points = [...lieux, ...voyage.etapes.flatMap((e) => e.par ?? [])].map(projeter);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const largeurUtile = Math.max(...xs) - Math.min(...xs) + 2 * MARGE;
  const hauteurUtile = Math.max(...ys) - Math.min(...ys) + 2 * MARGE;
  const largeur = Math.round(Math.max(largeurUtile, hauteurUtile * PROPORTION));
  const hauteur = Math.round(Math.max(hauteurUtile, largeurUtile / PROPORTION));
  return {
    x: Math.round((Math.max(...xs) + Math.min(...xs) - largeur) / 2),
    y: Math.round((Math.max(...ys) + Math.min(...ys) - hauteur) / 2),
    largeur, hauteur,
  };
}
