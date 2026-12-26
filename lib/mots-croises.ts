import { enLettres } from "./mots-meles.ts";
import { melanger, type Niveau, type Palier } from "./quiz.ts";
import { CHINOIS } from "./texte.ts";

export interface MotACroiser {
  mot: string;
  niveau: Palier;
  indice: string;
  reference: string;
}

export interface MotCroise extends MotACroiser {
  /** Numéro affiché dans la première case. */
  numero: number;
  vertical: boolean;
  cases: number[];
}

export interface GrilleCroisee {
  largeur: number;
  hauteur: number;
  /** Lettres ligne par ligne, vides hors des mots. */
  lettres: string[];
  /** Les mots horizontaux, puis les verticaux, dans l'ordre des numéros. */
  mots: MotCroise[];
}

type Hasard = () => number;

export const COTE_MAXIMUM = 9;
export const MOTS_PAR_GRILLE = 9;
export const POINTS_MOT = 20;
export const PRIX_LETTRE = 5;
export const SCORE_MAXIMUM = MOTS_PAR_GRILLE * POINTS_MOT;

/** Nombre de mots faciles, moyens et difficiles selon le niveau choisi. */
export const DOSAGE_CROISES: Record<Niveau, [number, number, number]> = {
  0: [6, 3, 0],
  1: [3, 4, 2],
  2: [0, 4, 5],
};
/** Au niveau facile, la première lettre de chaque mot est offerte. */
export const premieresLettresOffertes = (niveau: Niveau) => niveau === 0;

interface Place {
  mot: MotACroiser;
  lettres: string;
  x: number;
  y: number;
  vertical: boolean;
}

/** Plan de travail : le premier mot est au milieu, et la grille finale est découpée autour des mots. */
const PLAN = 3 * COTE_MAXIMUM;

class Chantier {
  places: Place[] = [];
  /** Lettres du plan, et sens des mots qui y passent : 1 horizontal, 2 vertical, 3 les deux. */
  private lettres = Array<string>(PLAN * PLAN).fill("");
  private sens = new Uint8Array(PLAN * PLAN);
  gauche = PLAN;
  droite = 0;
  haut = PLAN;
  bas = 0;

  poser(place: Place) {
    const { lettres, x, y, vertical } = place;
    for (let i = 0; i < lettres.length; i++) {
      const c = vertical ? (y + i) * PLAN + x : y * PLAN + x + i;
      this.lettres[c] = lettres[i];
      this.sens[c] |= vertical ? 2 : 1;
    }
    this.gauche = Math.min(this.gauche, x);
    this.haut = Math.min(this.haut, y);
    this.droite = Math.max(this.droite, vertical ? x : x + lettres.length - 1);
    this.bas = Math.max(this.bas, vertical ? y + lettres.length - 1 : y);
    this.places.push(place);
  }

  /** Vrai si le mot tient dans la grille et croise les autres sans en toucher un par le côté ou par le bout. */
  private convient(lettres: string, x: number, y: number, vertical: boolean) {
    const n = lettres.length;
    const finX = vertical ? x : x + n - 1;
    const finY = vertical ? y + n - 1 : y;
    if (Math.max(this.droite, finX) - Math.min(this.gauche, x) >= COTE_MAXIMUM) return false;
    if (Math.max(this.bas, finY) - Math.min(this.haut, y) >= COTE_MAXIMUM) return false;
    const pas = vertical ? PLAN : 1;
    const cote = vertical ? 1 : PLAN;
    const debut = y * PLAN + x;
    if (this.lettres[debut - pas] || this.lettres[debut + n * pas]) return false;
    for (let i = 0; i < n; i++) {
      const c = debut + i * pas;
      if (this.lettres[c]) {
        if (this.lettres[c] !== lettres[i] || this.sens[c] & (vertical ? 2 : 1)) return false;
      } else if (this.lettres[c - cote] || this.lettres[c + cote]) return false;
    }
    return true;
  }

  /** Toutes les façons de croiser ce mot avec les mots déjà posés. */
  croisements(mot: MotACroiser, lettres: string): Place[] {
    const possibles: Place[] = [];
    for (const place of this.places) {
      const vertical = !place.vertical;
      for (let j = 0; j < place.lettres.length; j++) {
        for (let i = 0; i < lettres.length; i++) {
          if (lettres[i] !== place.lettres[j]) continue;
          const x = place.x + (vertical ? j : -i);
          const y = place.y + (vertical ? -i : j);
          if (this.convient(lettres, x, y, vertical)) possibles.push({ mot, lettres, x, y, vertical });
        }
      }
    }
    return possibles;
  }
}

/** Un mot avec ce qu'il faut pour le placer vite : ses lettres et de quoi savoir si son indice cite un autre mot. */
interface Candidat {
  mot: MotACroiser;
  lettres: string;
  cite: (lettres: string) => boolean;
}

function preparer(mot: MotACroiser): Candidat {
  const indice = enLettres(mot.indice);
  const cites = new Set(indice.split(/[^A-Z]+/));
  // Le chinois n'a pas d'espaces entre les mots.
  return { mot, lettres: enLettres(mot.mot), cite: (lettres) => cites.has(lettres) || (CHINOIS.test(lettres) && indice.includes(lettres)) };
}

function essayer(candidats: Candidat[], dosage: readonly number[], hasard: Hasard) {
  const reste = [...dosage];
  const chantier = new Chantier();
  const choisis: Candidat[] = [];
  const poser = (candidat: Candidat, place: Place) => {
    chantier.poser(place);
    choisis.push(candidat);
    reste[candidat.mot.niveau - 1]--;
  };
  const [premier] = candidats;
  poser(premier, { mot: premier.mot, lettres: premier.lettres, x: COTE_MAXIMUM, y: COTE_MAXIMUM, vertical: false });
  // Un mot refusé peut trouver sa place une fois les autres posés, d'où les tours successifs.
  for (let avant = 0; avant !== choisis.length;) {
    avant = choisis.length;
    for (const candidat of candidats) {
      if (reste[candidat.mot.niveau - 1] === 0 || choisis.includes(candidat)) continue;
      // Un indice ne doit pas contenir la réponse d'un autre mot de la grille.
      if (choisis.some((c) => c.cite(candidat.lettres) || candidat.cite(c.lettres))) continue;
      const possibles = chantier.croisements(candidat.mot, candidat.lettres);
      if (possibles.length > 0) poser(candidat, possibles[Math.floor(hasard() * possibles.length)]);
    }
  }
  return reste.every((n) => n === 0) ? chantier : null;
}

function numeroter({ places, gauche, droite, haut, bas }: Chantier): GrilleCroisee {
  const largeur = droite - gauche + 1;
  const hauteur = bas - haut + 1;
  const lettres = Array<string>(largeur * hauteur).fill("");
  const mots = places.map((place) => {
    const debut = (place.y - haut) * largeur + place.x - gauche;
    const cases = [...place.lettres].map((lettre, i) => {
      const c = debut + i * (place.vertical ? largeur : 1);
      lettres[c] = lettre;
      return c;
    });
    return { ...place.mot, vertical: place.vertical, cases };
  });
  const departs = [...new Set(mots.map((m) => m.cases[0]))].sort((a, b) => a - b);
  return {
    largeur, hauteur, lettres,
    mots: mots
      .map((m) => ({ ...m, numero: departs.indexOf(m.cases[0]) + 1 }))
      .sort((a, b) => Number(a.vertical) - Number(b.vertical) || a.numero - b.numero),
  };
}

/**
 * Compose une grille. Les mots jamais vus passent d'abord, puis les plus anciens ;
 * le choix s'élargit si ces mots ne se croisent pas.
 */
export function creerCroises(
  mots: readonly MotACroiser[],
  niveau: Niveau,
  vus: readonly string[] = [],
  hasard: Hasard = Math.random,
): GrilleCroisee {
  const dosage = DOSAGE_CROISES[niveau];
  const parPalier = dosage.map((_, i) =>
    melanger(mots.filter((m) => m.niveau === i + 1), hasard).sort((a, b) => vus.lastIndexOf(a.mot) - vus.lastIndexOf(b.mot)).map(preparer),
  );
  for (let essai = 0; essai < 5000; essai++) {
    const marge = 4 + Math.floor(essai / 50);
    const candidats = parPalier.flatMap((liste, i) => (dosage[i] > 0 ? liste.slice(0, dosage[i] + marge) : []));
    const chantier = essayer(melanger(candidats, hasard), dosage, hasard);
    if (chantier) return numeroter(chantier);
  }
  throw new Error(`Grille de mots croisés impossible, niveau ${niveau}`);
}

/** Trois rangées de dix touches, moins la place du bouton « Effacer ». */
const TOUCHES = 26;

/** Clavier d'une langue sans alphabet : les caractères de la grille, mélangés à d'autres tirés des mots du jeu. */
export function clavierDe(grille: GrilleCroisee, mots: readonly MotACroiser[], hasard: Hasard = Math.random) {
  const utiles = new Set(grille.lettres.filter(Boolean));
  const autres = new Set(mots.flatMap((m) => [...enLettres(m.mot)]).filter((c) => !utiles.has(c)));
  return melanger([...utiles, ...melanger([...autres], hasard).slice(0, Math.max(0, TOUCHES - utiles.size))], hasard);
}

export const motTrouve = (grille: GrilleCroisee, mot: MotCroise, reponses: readonly string[]) =>
  mot.cases.every((c) => reponses[c] === grille.lettres[c]);

export const pointsCroises = (trouves: number, lettresDevoilees: number) =>
  Math.max(0, trouves * POINTS_MOT - lettresDevoilees * PRIX_LETTRE);
