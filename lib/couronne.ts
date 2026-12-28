import type { Niveau } from "./quiz.ts";

/**
 * Les règles de la course « Vers la couronne ».
 *
 * La `Course` (la route et ce qui s'y trouve) ne change jamais pendant la partie. Tout ce qui bouge est dans un `Coureur` :
 * ajouter un joueur, c'est en faire avancer un deuxième sur la même course.
 *
 * Sur la route, une position se mesure en mètres : `s` depuis le début de la route, `d` depuis le milieu, positif à droite.
 */

type Hasard = () => number;

/** Durée d'un pas de calcul, en secondes. */
export const PAS = 1 / 60;
/** Mètres entre deux points de la route. */
export const MAILLE = 2;
/** Le char part un peu après le début de la route, pour qu'on la voie aussi derrière lui. */
export const DEPART = 26;
/** La route continue derrière la porte de la ville. */
export const APRES_ARRIVEE = 80;
/** Largeur d'herbe où le char peut encore rouler, de chaque côté. */
export const BAS_COTE = 4.5;
export const FARDEAUX_MAXIMUM = 4;

export const POINTS = { lumiere: 3, porte: 10, leger: 18, seconde: 3 };
/** Les secondes d'avance rapportent jusqu'à ce total. */
const POINTS_TEMPS = 30;

export const REGLES: Record<Niveau, {
  /** Du milieu de la route au bord. */
  demiLargeur: number;
  /** Mètres par seconde, sans fardeau. */
  vitesse: number;
  /** Secondes avant que la porte se ferme. */
  temps: number;
  /** Part de la courbe que le char suit sans qu'on le dirige. */
  aide: number;
  /** Obstacles par rangée. */
  obstacles: number;
}> = {
  0: { demiLargeur: 6.5, vitesse: 25, temps: 72, aide: 0.55, obstacles: 1 },
  1: { demiLargeur: 6, vitesse: 28, temps: 63, aide: 0.3, obstacles: 2 },
  2: { demiLargeur: 5.6, vitesse: 31, temps: 60, aide: 0.1, obstacles: 2 },
};

/** Longueur, virage (degrés, positif à droite) et montée (mètres) de chaque morceau de route. */
type Morceau = readonly [longueur: number, virage: number, montee: number];
const ROUTES: Record<Niveau, readonly Morceau[]> = {
  0: [
    [110, 0, 0], [90, 45, 3], [80, 0, -2], [110, -70, 2], [90, 0, 4], [100, 55, -3], [90, -40, 4], [110, 0, 3],
    [120, 75, 5], [80, 0, -3], [110, -60, 6], [100, -30, 6], [90, 50, 5], [130, 0, 8],
  ],
  1: [
    [100, 0, 0], [90, -60, 4], [60, 0, -3], [100, 85, 2], [80, -50, 5], [90, 0, -4], [110, -80, 5], [100, 70, 3],
    [70, 0, -4], [90, 60, 6], [100, -90, 4], [80, 0, 6], [100, 65, -3], [90, -60, 8], [90, 40, 6], [130, 0, 8],
  ],
  2: [
    [90, 0, 0], [80, 70, 4], [80, -80, -4], [60, 0, 4], [110, 100, 4], [90, -75, -5], [90, -45, 7], [70, 0, -5],
    [100, 95, 5], [80, -85, 4], [80, 60, -5], [100, -95, 7], [70, 0, 4], [90, 80, 6], [90, -80, -4], [90, 65, 8], [80, -35, 8], [130, 0, 8],
  ],
};

export interface Point { x: number; y: number; z: number; /** Direction, en radians. */ cap: number; /** Radians par mètre. */ courbure: number }

export type Objet =
  | { genre: "lumiere" | "fardeau" | "pierre"; s: number; d: number }
  /** `d` : le milieu du passage étroit. Tout le reste de la route passe sous la porte large. */
  | { genre: "porte"; s: number; d: number }
  /** `d` : la lumière de la croix, sur la route. */
  | { genre: "croix"; s: number; d: number };

export interface Course {
  niveau: Niveau;
  /** Du début de la route à la porte de la ville. */
  longueur: number;
  route: readonly Point[];
  /** Du départ à l'arrivée. */
  objets: readonly Objet[];
}

/** À quelle distance le char touche chaque objet. */
export const PORTEE: Record<Objet["genre"], number> = { lumiere: 1.8, fardeau: 1.5, pierre: 1.6, porte: 1.5, croix: 2.6 };

export interface Coureur {
  s: number;
  d: number;
  /** Direction par rapport à la route, en radians, positive à droite. */
  angle: number;
  vitesse: number;
  temps: number;
  fardeaux: number;
  lumieres: number;
  portes: number;
  /** Secondes d'élan qui restent. */
  elan: number;
  /** Secondes pendant lesquelles le char est encore secoué. */
  choc: number;
  /** Les objets déjà dépassés, dans l'ordre de la course. */
  passes: number;
  pris: Set<number>;
  etat: "course" | "arrive" | "ferme";
}

export type Evenement = { genre: Objet["genre"] | "large"; objet: number } | { genre: "arrive" | "ferme" };

const borner = (valeur: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, valeur));

function tracer(niveau: Niveau): Point[] {
  const morceaux: readonly Morceau[] = [...ROUTES[niveau], [APRES_ARRIVEE, 0, 0]];
  const brut = morceaux.flatMap(([longueur, virage, montee]) => {
    const n = Math.round(longueur / MAILLE);
    return Array.from({ length: n }, () => ({ courbure: (virage * Math.PI) / 180 / longueur, pente: montee / longueur }));
  });
  // On entre dans un virage peu à peu.
  const adoucir = (cle: "courbure" | "pente", i: number, rayon: number) => {
    let somme = 0;
    for (let j = i - rayon; j <= i + rayon; j++) somme += brut[borner(j, 0, brut.length - 1)][cle];
    return somme / (2 * rayon + 1);
  };
  let [x, y, z, cap] = [0, 0, 0, 0];
  return brut.map((_, i) => {
    const courbure = adoucir("courbure", i, 7);
    const point = { x, y, z, cap, courbure };
    x += Math.sin(cap) * MAILLE;
    z -= Math.cos(cap) * MAILLE;
    y += adoucir("pente", i, 12) * MAILLE;
    cap += courbure * MAILLE;
    return point;
  });
}

/** Le point de la route à `s` mètres de son début. */
export function surRoute({ route }: Pick<Course, "route">, s: number): Point {
  const place = borner(s / MAILLE, 0, route.length - 1);
  const i = Math.min(Math.floor(place), route.length - 2);
  const [a, b, part] = [route[i], route[i + 1], place - i];
  const entre = (cle: keyof Point) => a[cle] + (b[cle] - a[cle]) * part;
  return { x: entre("x"), y: entre("y"), z: entre("z"), cap: entre("cap"), courbure: entre("courbure") };
}

const PORTES = [0.27, 0.53, 0.8];
const CROIX = [0.4, 0.67, 0.92];
const RANGEES = 26;
/** Place laissée pour choisir son passage avant une porte, et pour repartir après. */
const LIBRE = { avant: 40, apres: 16 };

/** Une course toujours nouvelle, sur la route de ce niveau. */
export function preparer(niveau: Niveau, hasard: Hasard = Math.random): Course {
  const route = tracer(niveau);
  const longueur = (route.length - 1) * MAILLE - APRES_ARRIVEE;
  const { demiLargeur, obstacles } = REGLES[niveau];
  const cote = () => (hasard() < 0.5 ? -1 : 1);
  const objets: Objet[] = [
    ...PORTES.map((part) => ({ genre: "porte" as const, s: part * longueur, d: cote() * (demiLargeur - 2.4) })),
    ...CROIX.map((part) => ({ genre: "croix" as const, s: part * longueur, d: cote() * (demiLargeur - 2) })),
  ];
  const reserves = [...objets];
  const occupe = (s: number) => reserves.some((o) => (o.genre === "porte" ? s > o.s - LIBRE.avant && s < o.s + LIBRE.apres : Math.abs(s - o.s) < 12));

  // Une rangée d'obstacles, puis trois lumières, et ainsi de suite.
  const [debut, fin] = [75, longueur - 35];
  let passage = 0;
  for (let s = debut, tour = 0; s < fin; s += (fin - debut) / RANGEES, tour++) {
    if (occupe(s)) continue;
    if (tour % 2 === 1) {
      // Les lumières montrent un chemin : elles partent du passage laissé par les obstacles.
      const vers = borner(passage + (hasard() - 0.5) * 6, 1.5 - demiLargeur, demiLargeur - 1.5);
      for (let i = 0; i < 3; i++) {
        const place = s + (i - 1) * 7;
        if (!occupe(place)) objets.push({ genre: "lumiere", s: place, d: passage + ((vers - passage) * (i + 1)) / 3 });
      }
      continue;
    }
    passage = (hasard() * 2 - 1) * (demiLargeur - 2);
    // Ni un obstacle dans le passage, ni deux l'un sur l'autre.
    const poses: number[] = [];
    for (let essai = 0; essai < 40 && poses.length < obstacles; essai++) {
      const d = (hasard() * 2 - 1) * (demiLargeur - 1);
      if (Math.abs(d - passage) > 3.2 && poses.every((autre) => Math.abs(autre - d) > 2.4)) poses.push(d);
    }
    for (const d of poses) objets.push({ genre: hasard() < 0.6 ? "fardeau" : "pierre", s: s + hasard() * 4, d });
  }
  return { niveau, longueur, route, objets: objets.sort((a, b) => a.s - b.s) };
}

export const partir = (d = 0): Coureur => ({
  s: DEPART, d, angle: 0, vitesse: 0, temps: 0, fardeaux: 0, lumieres: 0, portes: 0, elan: 0, choc: 0, passes: 0, pris: new Set(), etat: "course",
});

export const horsRoute = (coureur: Coureur, niveau: Niveau) => Math.abs(coureur.d) > REGLES[niveau].demiLargeur;

/** Avance d'un pas. `direction` : -1 à gauche, 0 tout droit, 1 à droite. Le char avance toujours. */
export function avancer(c: Coureur, course: Course, direction: number): Evenement[] {
  const regles = REGLES[course.niveau];
  const evenements: Evenement[] = [];
  const { courbure } = surRoute(course, c.s);

  const plein = regles.vitesse * (1 - 0.13 * c.fardeaux) * (c.elan > 0 ? 1.3 : 1) * (horsRoute(c, course.niveau) ? 0.6 : 1);
  c.vitesse += (plein - c.vitesse) * (1 - Math.exp(-PAS * (plein > c.vitesse ? 1.7 : 3)));

  // La route tourne sous le char : s'il ne tourne pas avec elle, il glisse vers l'extérieur.
  const adresse = Math.min(1, c.vitesse / 10);
  c.angle += (direction * 1.9 * adresse - courbure * c.vitesse * (1 - regles.aide) - c.angle * (direction === 0 ? 3.2 : 1.6)) * PAS;
  c.angle = borner(c.angle, -0.6, 0.6);
  c.d += c.vitesse * Math.sin(c.angle) * PAS;
  const bord = regles.demiLargeur + BAS_COTE;
  if (Math.abs(c.d) > bord) {
    c.d = borner(c.d, -bord, bord);
    c.angle = 0;
  }
  c.s += (c.vitesse * Math.cos(c.angle) * PAS) / Math.max(0.5, 1 - courbure * c.d);
  c.elan = Math.max(0, c.elan - PAS);
  c.choc = Math.max(0, c.choc - PAS);
  // Une fois la porte passée, ou fermée, le char finit sa route au milieu, sans plus rien gagner ni perdre.
  if (c.etat === "arrive") c.d *= 1 - 1.5 * PAS;
  if (c.etat !== "course") return evenements;
  c.temps += PAS;

  for (; c.passes < course.objets.length && course.objets[c.passes].s <= c.s; c.passes++) {
    const objet = course.objets[c.passes];
    const touche = Math.abs(objet.d - c.d) < PORTEE[objet.genre];
    if (!touche && objet.genre !== "porte") continue;
    if (touche) c.pris.add(c.passes);
    evenements.push({ genre: touche ? objet.genre : "large", objet: c.passes });
    switch (objet.genre) {
      case "lumiere": c.lumieres++; break;
      case "fardeau": c.fardeaux = Math.min(FARDEAUX_MAXIMUM, c.fardeaux + 1); break;
      case "pierre":
        c.vitesse *= 0.3;
        c.choc = 0.7;
        break;
      case "croix":
        c.fardeaux = 0;
        c.elan = 1.2;
        break;
      case "porte":
        if (touche) {
          c.portes++;
          c.elan = 2;
        } else c.fardeaux = Math.min(FARDEAUX_MAXIMUM, c.fardeaux + 1);
    }
  }

  if (c.s >= course.longueur) {
    c.etat = "arrive";
    evenements.push({ genre: "arrive" });
  } else if (c.temps >= regles.temps) {
    c.etat = "ferme";
    evenements.push({ genre: "ferme" });
  }
  return evenements;
}

/** De 0 au départ à 1 devant la porte de la ville. */
export const partFaite = (c: Coureur, course: Course) => Math.min(1, (c.s - DEPART) / (course.longueur - DEPART));
export const resteAvantFermeture = (c: Coureur, niveau: Niveau) => Math.max(0, REGLES[niveau].temps - c.temps);

export function calculerPoints(c: Coureur, niveau: Niveau) {
  const chemin = c.lumieres * POINTS.lumiere + c.portes * POINTS.porte;
  if (c.etat !== "arrive") return chemin;
  return chemin + (c.fardeaux === 0 ? POINTS.leger : 0) + Math.min(POINTS_TEMPS, Math.floor(resteAvantFermeture(c, niveau)) * POINTS.seconde);
}

const compter = (course: Course, genre: Objet["genre"]) => course.objets.filter((o) => o.genre === genre).length;
export const nombreLumieres = (course: Course) => compter(course, "lumiere");
export const scoreMaximum = (course: Course) =>
  nombreLumieres(course) * POINTS.lumiere + compter(course, "porte") * POINTS.porte + POINTS.leger + POINTS_TEMPS;
