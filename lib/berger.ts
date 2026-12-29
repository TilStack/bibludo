import { melanger, type Niveau } from "./quiz.ts";

/**
 * « David, le petit berger » : trois zones, trois brebis à ramener dans chacune.
 * Règles seulement, sans dessin ni navigateur. Un mètre vaut une unité ; x va vers la droite, z vers le bas de la carte.
 */

export const ZONES = ["paturages", "eaux", "vallee"] as const;
export type IdZone = (typeof ZONES)[number];
export type GenreBete = "loup" | "ours" | "lion";
export interface Point { x: number; z: number }

/** Côté d'une case. */
export const CASE = 2;
/** Durée d'un pas de calcul. */
export const PAS = 1 / 60;
export const BREBIS = 3;
/** « Il choisit dans le torrent cinq pierres polies » (1 Samuel 17.40). */
export const PIERRES = 5;
export const VITESSE = 4.3;
const RAYON = 0.4;
/** Autour du centre de la bergerie : les brebis y entrent, les bêtes n'approchent pas. */
export const RAYON_BERGERIE = 2.3;
const REFUGE = 5;
export const PORTEE_FRONDE = 7;
const VITESSE_PIERRE = 17;
const RECHARGE = 0.6;
/** Secondes avant qu'un tas de pierres se remplisse. */
const RETOUR_TAS = 10;
const REPIT = 1.6;

/**
 * Les cartes. `#` obstacle, `F` muret de la bergerie, `~` eau (les pierres passent au-dessus), `=` pont, `.` libre,
 * `D` départ, `B` milieu de la bergerie, `s` cachette de brebis, `o` pierres, `b` bête.
 */
const CARTES: Record<IdZone, string[]> = {
  // Un grand pré ouvert, avec des bosquets à contourner. La bergerie est au milieu.
  paturages: [
    "########################",
    "#s....#..........#....s#",
    "#.....#...b.......#....#",
    "#..#.......##..........#",
    "#..##......##....#..b..#",
    "#.........FFFFF..##....#",
    "###..o....F.B.F.....o..#",
    "#.........F...F........#",
    "#....##.....D.....##...#",
    "#.b...#...........#...s#",
    "#..............##......#",
    "#s...##........#..b.#..#",
    "#....#...o........###..#",
    "#..........#...........#",
    "#...#...s..#.....s.....#",
    "########################",
  ],
  // Une rivière coupe la carte : il faut choisir son pont.
  eaux: [
    "##########################",
    "#FFFFF......~~...#......s#",
    "#F.B.F..#...~~.....b.....#",
    "#F...F.....~~~...##..#...#",
    "#..D.......~~....##..#...#",
    "#......o...==.........#..#",
    "#...#......==....o.......#",
    "#..##.....~~~............#",
    "#.........~~....#.....s..#",
    "#s....#...~~...~~~~......#",
    "#.....#..~~~..~~~~~~..#..#",
    "#..b.....~~...~~~~~~..#..#",
    "#........~~....~~~~......#",
    "#..#.....==......b.......#",
    "#..##....==..o.....##..o.#",
    "#......b.~~........##....#",
    "#s...#...~~..s..#.......s#",
    "##########################",
  ],
  // Une gorge sombre à traverser d'un bout à l'autre, avec des impasses.
  vallee: [
    "############################",
    "####s..####....s####...#####",
    "###.....###.##..###..b..s###",
    "###.##...#..###..#..##...###",
    "##..###.....####....###..###",
    "#...####.b..####...####...##",
    "#D..####...#####..#####...##",
    "#...###...#####...####...###",
    "#o..##...####..b..###..#####",
    "##......####..##....o..FFFFF",
    "###....####..####......F...F",
    "###.....##...#####........BF",
    "####..o.....######.....F...F",
    "####...##..#######..#..FFFFF",
    "###...####.b.####..###..####",
    "###s.######..o....#####..###",
    "#############....####..s.###",
    "############################",
  ],
};

export interface Regles {
  coeurs: number;
  /** Les bêtes de chaque zone, dans l'ordre : `eaux` a d'abord son ours, `vallee` son lion. */
  betes: Record<IdZone, GenreBete[]>;
  /** Multiplie la vitesse et la vue des bêtes. */
  allure: number;
  /** Secondes de repos d'une bête chassée. */
  repos: number;
  /** Une brebis bêle toutes les `silence` secondes, et on voit de quel côté pendant deux secondes. 0 : on le voit toujours. */
  silence: number;
}

export const REGLES: Record<Niveau, Regles> = {
  0: { coeurs: 5, allure: 0.82, repos: 24, silence: 0, betes: { paturages: ["loup"], eaux: ["ours", "loup"], vallee: ["lion", "loup"] } },
  1: { coeurs: 4, allure: 1, repos: 14, silence: 5, betes: { paturages: ["loup", "loup", "loup"], eaux: ["ours", "loup", "loup"], vallee: ["lion", "loup", "loup"] } },
  2: { coeurs: 3, allure: 1.12, repos: 9, silence: 9, betes: { paturages: ["loup", "loup", "loup", "loup"], eaux: ["ours", "loup", "ours", "loup"], vallee: ["lion", "loup", "lion", "loup"] } },
};
const BELEMENT = 2;

interface Nature {
  marche: number;
  vue: number;
  /** Pierres à recevoir pour s'enfuir. */
  force: number;
  /** L'élan : une pause qui le trahit, puis une ligne droite. Le loup n'en a pas, il court sans arrêt puis s'essouffle. */
  elan?: { de: number; annonce: number; vitesse: number; duree: number };
}
export const NATURES: Record<GenreBete, Nature> = {
  loup: { marche: 4, vue: 8, force: 1 },
  ours: { marche: 2.6, vue: 7.5, force: 3, elan: { de: 5.5, annonce: 0.75, vitesse: 7.5, duree: 0.85 } },
  lion: { marche: 3.3, vue: 9.5, force: 2, elan: { de: 6, annonce: 0.55, vitesse: 9.5, duree: 0.6 } },
};
const SOUFFLE = 1.4;
const COURSE_LOUP = 5;
const FUITE = 2.6;
const VITESSE_FUITE = 6.5;

export interface Zone {
  id: IdZone;
  numero: number;
  niveau: Niveau;
  carte: string[];
  depart: Point;
  bergerie: Point;
  tas: Point[];
  brebis: Point[];
  betes: { genre: GenreBete; x: number; z: number }[];
}

export interface Brebis extends Point {
  etat: "perdue" | "suit" | "rentree";
  dx: number;
  dz: number;
  /** Mètres parcourus, pour animer les pattes. */
  pas: number;
}
export type EtatBete = "rode" | "chasse" | "annonce" | "elan" | "souffle" | "fuit" | "dort";
export interface Bete extends Point {
  genre: GenreBete;
  etat: EtatBete;
  /** Secondes passées dans cet état. */
  depuis: number;
  dx: number;
  dz: number;
  force: number;
  pas: number;
  /** Déjà chassée une fois : elle ne rapporte plus de points. */
  comptee: boolean;
  chez: Point;
  touchee: number;
}
export interface Partie {
  david: Point & { dx: number; dz: number; pas: number; bouge: boolean; invincible: number; recharge: number };
  coeurs: number;
  pierres: number;
  tas: { reste: number }[];
  brebis: Brebis[];
  betes: Bete[];
  tirs: (Point & { dx: number; dz: number; reste: number })[];
  temps: number;
  chassees: number;
  etat: "jeu" | "gagne" | "perdu";
  /** Les derniers pas de David, du plus récent au plus ancien : les brebis marchent dedans. */
  trace: Point[];
  /** Distance de chaque case à David, à pied. */
  chemins: number[][];
  caseDavid: string;
}
export type Evenement =
  | { genre: "trouvee" | "rentree" | "apeuree"; brebis: number }
  | { genre: "touchee" | "chassee" | "gronde"; bete: number }
  | { genre: "tir" | "vide" | "pierres" | "blesse" | "gagne" | "perdu" };
export interface Commande {
  /** Direction voulue ; sa longueur, de 0 à 1, donne l'allure. */
  x: number;
  z: number;
  tir: boolean;
}

const milieu = (colonne: number, rang: number): Point => ({ x: (colonne + 0.5) * CASE, z: (rang + 0.5) * CASE });
const ecart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const caseDe = ({ x, z }: Point) => [Math.floor(x / CASE), Math.floor(z / CASE)] as const;

export const lireCase = (carte: string[], colonne: number, rang: number) => carte[rang]?.[colonne] ?? "#";
const MURS = "#F~";

function reperer(carte: string[], signe: string) {
  return carte.flatMap((ligne, rang) => [...ligne].flatMap((c, colonne) => (c === signe ? [milieu(colonne, rang)] : [])));
}

/** Prépare une zone : le terrain est fixe, les brebis se cachent ailleurs à chaque partie, loin les unes des autres. */
export function preparer(numero: number, niveau: Niveau, hasard: () => number = Math.random): Zone {
  const id = ZONES[numero];
  const carte = CARTES[id];
  const [depart] = reperer(carte, "D");
  const [bergerie] = reperer(carte, "B");
  const cachettes = melanger(reperer(carte, "s"), hasard);
  const brebis: Point[] = [];
  for (const recul of [16, 8, 0]) {
    for (const c of cachettes) if (brebis.length < BREBIS && brebis.every((b) => ecart(b, c) > recul)) brebis.push(c);
  }
  const tanieres = melanger(reperer(carte, "b").filter((b) => ecart(b, depart) > 8), hasard);
  return {
    id, numero, niveau, carte, depart, bergerie, tas: reperer(carte, "o"), brebis,
    betes: REGLES[niveau].betes[id].map((genre, i) => ({ genre, ...tanieres[i % tanieres.length] })),
  };
}

/** Le cercle touche-t-il un obstacle ? `murs` liste les cases qui arrêtent. */
export function bloque(carte: string[], { x, z }: Point, rayon: number, murs = MURS) {
  for (let rang = Math.floor((z - rayon) / CASE); rang <= Math.floor((z + rayon) / CASE); rang++) {
    for (let colonne = Math.floor((x - rayon) / CASE); colonne <= Math.floor((x + rayon) / CASE); colonne++) {
      if (!murs.includes(lireCase(carte, colonne, rang))) continue;
      const px = Math.max(colonne * CASE, Math.min(x, (colonne + 1) * CASE));
      const pz = Math.max(rang * CASE, Math.min(z, (rang + 1) * CASE));
      if (Math.hypot(x - px, z - pz) < rayon) return true;
    }
  }
  return false;
}

/** Avance en glissant le long des obstacles. Renvoie la distance parcourue. */
function deplacer(zone: Zone, o: Point, dx: number, dz: number, rayon: number, bete = false) {
  const avant = { x: o.x, z: o.z };
  const libre = (p: Point) => !bloque(zone.carte, p, rayon) && !(bete && ecart(p, zone.bergerie) < REFUGE && ecart(p, zone.bergerie) < ecart(o, zone.bergerie));
  if (libre({ x: o.x + dx, z: o.z })) o.x += dx;
  if (libre({ x: o.x, z: o.z + dz })) o.z += dz;
  return ecart(o, avant);
}

/** Rien n'arrête un marcheur, ou une pierre, entre ces deux points ? */
export function ligneLibre(carte: string[], a: Point, b: Point, rayon: number, murs = MURS) {
  const pas = Math.ceil(ecart(a, b) / 0.4);
  for (let i = 1; i <= pas; i++) if (bloque(carte, { x: a.x + ((b.x - a.x) * i) / pas, z: a.z + ((b.z - a.z) * i) / pas }, rayon, murs)) return false;
  return true;
}

const VOISINS = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Le nombre de cases à marcher depuis `but`. Infini où l'on ne peut pas aller. */
export function calculerChemins(carte: string[], but: Point) {
  const distances = carte.map((ligne) => Array.from(ligne, () => Infinity));
  const [c0, r0] = caseDe(but);
  distances[r0][c0] = 0;
  const file: [number, number][] = [[c0, r0]];
  for (const [c, r] of file) {
    for (const [a, b] of VOISINS) {
      if (MURS.includes(lireCase(carte, c + a, r + b)) || distances[r + b][c + a] !== Infinity) continue;
      distances[r + b][c + a] = distances[r][c] + 1;
      file.push([c + a, r + b]);
    }
  }
  return distances;
}

/** Le milieu de la case voisine qui rapproche le plus (`sens` 1) ou éloigne le plus (`sens` -1). */
export function suivre(chemins: number[][], de: Point, sens: 1 | -1 = 1): Point {
  const [c, r] = caseDe(de);
  let mieux: readonly [number, number] = [c, r];
  let distance = chemins[r]?.[c] ?? Infinity;
  for (const [a, b] of VOISINS) {
    const d = chemins[r + b]?.[c + a] ?? Infinity;
    if (d !== Infinity && (distance === Infinity || d * sens < distance * sens)) [mieux, distance] = [[c + a, r + b], d];
  }
  return milieu(...mieux);
}

export function commencer(zone: Zone): Partie {
  return {
    david: { ...zone.depart, dx: 0, dz: 1, pas: 0, bouge: false, invincible: 0, recharge: 0 },
    coeurs: REGLES[zone.niveau].coeurs,
    pierres: PIERRES,
    tas: zone.tas.map(() => ({ reste: 0 })),
    brebis: zone.brebis.map((b) => ({ ...b, etat: "perdue", dx: 0, dz: 1, pas: 0 })),
    betes: zone.betes.map(({ genre, x, z }, i) => ({
      genre, x, z, chez: { x, z }, etat: "rode", depuis: i * 1.7, dx: 0, dz: 1, force: NATURES[genre].force, pas: 0, comptee: false, touchee: 0,
    })),
    tirs: [], temps: 0, chassees: 0, etat: "jeu", trace: [{ ...zone.depart }],
    chemins: calculerChemins(zone.carte, zone.depart), caseDavid: caseDe(zone.depart).join(),
  };
}

export const compter = (p: Partie, etat: Brebis["etat"]) => p.brebis.filter((b) => b.etat === etat).length;

/** Vers quoi guider le joueur : la brebis perdue la plus proche quand elle bêle, puis la bergerie. */
export function guide(p: Partie, zone: Zone): (Point & { genre: "brebis" | "bergerie" }) | null {
  const perdues = p.brebis.filter((b) => b.etat === "perdue").sort((a, b) => ecart(a, p.david) - ecart(b, p.david));
  if (perdues.length === 0) return p.etat === "jeu" ? { ...zone.bergerie, genre: "bergerie" } : null;
  const { silence } = REGLES[zone.niveau];
  return silence === 0 || p.temps % silence < BELEMENT ? { x: perdues[0].x, z: perdues[0].z, genre: "brebis" } : null;
}

/** David vise devant lui : il faut se tourner vers la bête, à peu près. Tout près, il la voit de toute façon. */
const CHAMP = Math.cos((60 * Math.PI) / 180);

/** La bête que la fronde vise : la plus proche à portée et devant David, sans rocher entre eux. */
export function cible(p: Partie, zone: Zone) {
  const { david } = p;
  const devant = (b: Point) => ecart(b, david) < 1.6 || ((b.x - david.x) * david.dx + (b.z - david.z) * david.dz) / ecart(b, david) > CHAMP;
  return p.betes
    .filter((b) => b.etat !== "fuit" && b.etat !== "dort" && ecart(b, p.david) < PORTEE_FRONDE && devant(b) && ligneLibre(zone.carte, p.david, b, 0.1, "#"))
    .sort((a, b) => ecart(a, p.david) - ecart(b, p.david))[0];
}

/** Fait avancer la partie d'un pas de temps. */
export function avancer(p: Partie, zone: Zone, commande: Commande, dt = PAS): Evenement[] {
  if (p.etat !== "jeu") return [];
  const evenements: Evenement[] = [];
  p.temps += dt;
  marcher(p, zone, commande, dt);
  ramasser(p, zone, dt, evenements);
  if (commande.tir) tirer(p, zone, evenements);
  voler(p, zone, dt, evenements);
  p.brebis.forEach((_, i) => mener(p, zone, i, dt, evenements));
  p.betes.forEach((_, i) => vivre(p, zone, i, dt, evenements));
  if (p.coeurs <= 0) {
    p.etat = "perdu";
    evenements.push({ genre: "perdu" });
  } else if (compter(p, "rentree") === p.brebis.length) {
    p.etat = "gagne";
    evenements.push({ genre: "gagne" });
  }
  return evenements;
}

function marcher(p: Partie, zone: Zone, { x, z }: Commande, dt: number) {
  const { david } = p;
  david.invincible = Math.max(0, david.invincible - dt);
  david.recharge = Math.max(0, david.recharge - dt);
  const allure = Math.min(1, Math.hypot(x, z));
  david.bouge = allure > 0.05;
  if (!david.bouge) return;
  const n = Math.hypot(x, z);
  [david.dx, david.dz] = [x / n, z / n];
  david.pas += deplacer(zone, david, david.dx * VITESSE * allure * dt, david.dz * VITESSE * allure * dt, RAYON);
  if (ecart(david, p.trace[0]) > 0.15) {
    p.trace.unshift({ x: david.x, z: david.z });
    p.trace.length = Math.min(p.trace.length, 40);
  }
  const ici = caseDe(david).join();
  if (ici !== p.caseDavid) {
    p.caseDavid = ici;
    p.chemins = calculerChemins(zone.carte, david);
  }
}

function ramasser(p: Partie, zone: Zone, dt: number, evenements: Evenement[]) {
  p.tas.forEach((tas, i) => {
    tas.reste = Math.max(0, tas.reste - dt);
    if (tas.reste > 0 || p.pierres >= PIERRES || ecart(p.david, zone.tas[i]) > 1.2) return;
    p.pierres = PIERRES;
    tas.reste = RETOUR_TAS;
    evenements.push({ genre: "pierres" });
  });
}

function tirer(p: Partie, zone: Zone, evenements: Evenement[]) {
  const { david } = p;
  if (david.recharge > 0) return;
  david.recharge = RECHARGE;
  if (p.pierres === 0) return void evenements.push({ genre: "vide" });
  const vise = cible(p, zone);
  if (vise) {
    const n = ecart(vise, david) || 1;
    [david.dx, david.dz] = [(vise.x - david.x) / n, (vise.z - david.z) / n];
  }
  p.pierres--;
  p.tirs.push({ x: david.x, z: david.z, dx: david.dx, dz: david.dz, reste: PORTEE_FRONDE + 1 });
  evenements.push({ genre: "tir" });
}

function voler(p: Partie, zone: Zone, dt: number, evenements: Evenement[]) {
  p.tirs = p.tirs.filter((tir) => {
    tir.x += tir.dx * VITESSE_PIERRE * dt;
    tir.z += tir.dz * VITESSE_PIERRE * dt;
    tir.reste -= VITESSE_PIERRE * dt;
    const i = p.betes.findIndex((b) => b.etat !== "fuit" && b.etat !== "dort" && ecart(b, tir) < 0.9);
    if (i < 0) return tir.reste > 0 && !bloque(zone.carte, tir, 0.1, "#");
    const bete = p.betes[i];
    bete.force--;
    bete.touchee = 0.25;
    if (bete.force > 0) {
      // Une pierre coupe l'élan.
      changer(bete, "souffle", SOUFFLE - 0.5);
      evenements.push({ genre: "touchee", bete: i });
    } else {
      changer(bete, "fuit");
      if (!bete.comptee) p.chassees++;
      bete.comptee = true;
      evenements.push({ genre: "chassee", bete: i });
    }
    return false;
  });
}

/** Où se range chaque brebis rentrée. */
export const place = (zone: Zone, i: number): Point => ({ x: zone.bergerie.x + (i - 1) * 1.15, z: zone.bergerie.z - 0.35 });

function mener(p: Partie, zone: Zone, i: number, dt: number, evenements: Evenement[]) {
  const brebis = p.brebis[i];
  if (brebis.etat === "perdue") {
    if (ecart(brebis, p.david) > 1.5) return;
    brebis.etat = "suit";
    evenements.push({ genre: "trouvee", brebis: i });
  }
  if (brebis.etat === "suit" && ecart(brebis, zone.bergerie) < RAYON_BERGERIE) {
    brebis.etat = "rentree";
    evenements.push({ genre: "rentree", brebis: i });
  }
  // Une brebis qui suit marche dans les pas de David, chacune à son rang.
  const rang = p.brebis.slice(0, i).filter((b) => b.etat === "suit").length;
  const but = brebis.etat === "rentree" ? place(zone, i) : p.trace[Math.min(p.trace.length - 1, 5 + rang * 5)];
  const distance = ecart(but, brebis);
  if (distance < 0.12) return;
  const pas = Math.min(distance, (brebis.etat === "suit" ? Math.max(VITESSE * 1.25, distance * 3.2) : 2.4) * dt);
  [brebis.dx, brebis.dz] = [(but.x - brebis.x) / distance, (but.z - brebis.z) / distance];
  brebis.x += brebis.dx * pas;
  brebis.z += brebis.dz * pas;
  brebis.pas += pas;
}

function changer(bete: Bete, etat: EtatBete, depuis = 0) {
  bete.etat = etat;
  bete.depuis = depuis;
}

function vivre(p: Partie, zone: Zone, i: number, dt: number, evenements: Evenement[]) {
  const bete = p.betes[i];
  const { marche, vue, force, elan } = NATURES[bete.genre];
  const { allure, repos } = REGLES[zone.niveau];
  bete.depuis += dt;
  bete.touchee = Math.max(0, bete.touchee - dt);

  const aller = (but: Point, vitesse: number) => {
    const distance = ecart(but, bete);
    if (distance < 0.05) return;
    [bete.dx, bete.dz] = [(but.x - bete.x) / distance, (but.z - bete.z) / distance];
    const pas = Math.min(distance, vitesse * dt);
    bete.pas += deplacer(zone, bete, bete.dx * pas, bete.dz * pas, 0.45, true);
  };

  // Ce qu'elle voit de plus proche : David, ou une brebis derrière lui. Dans la bergerie, on est à l'abri.
  const proies: (Point & { rang: number })[] = [{ x: p.david.x, z: p.david.z, rang: -1 }, ...p.brebis.flatMap((b, rang) => (b.etat === "suit" ? [{ x: b.x, z: b.z, rang }] : []))];
  const proie = proies.filter((une) => ecart(une, zone.bergerie) > REFUGE - 1).sort((a, b) => ecart(a, bete) - ecart(b, bete))[0];
  const [c, r] = caseDe(bete);
  const aPied = (p.chemins[r]?.[c] ?? Infinity) * CASE;
  const voit = proie !== undefined && ecart(proie, bete) < vue * allure && aPied < vue * 1.7;

  switch (bete.etat) {
    case "dort":
      if (bete.depuis > repos) {
        bete.force = force;
        bete.chez = { x: bete.x, z: bete.z };
        changer(bete, "rode");
      }
      return;
    case "fuit":
      aller(suivre(p.chemins, bete, -1), VITESSE_FUITE);
      if (bete.depuis > FUITE) changer(bete, "dort");
      return;
    case "souffle":
      if (bete.depuis > SOUFFLE) changer(bete, "rode");
      return;
    case "rode": {
      if (voit) {
        changer(bete, "chasse");
        evenements.push({ genre: "gronde", bete: i });
        return;
      }
      const tour = bete.depuis * 0.5 + i * 2;
      return aller({ x: bete.chez.x + Math.sin(tour) * 2.2, z: bete.chez.z + Math.cos(tour * 0.8) * 1.6 }, marche * 0.4);
    }
    case "annonce":
      if (bete.depuis > elan!.annonce / allure) changer(bete, "elan");
      return;
    case "elan":
      bete.pas += deplacer(zone, bete, bete.dx * elan!.vitesse * allure * dt, bete.dz * elan!.vitesse * allure * dt, 0.45, true);
      if (bete.depuis > elan!.duree) changer(bete, "souffle");
      break;
    case "chasse": {
      if (!voit && (proie === undefined || ecart(proie, bete) > vue * 1.35 || aPied > vue * 2)) return changer(bete, "rode");
      if (!elan && bete.depuis > COURSE_LOUP) return changer(bete, "souffle");
      const directe = ligneLibre(zone.carte, bete, proie, 0.45);
      if (elan && directe && bete.depuis > 0.6 && ecart(proie, bete) < elan.de) {
        const n = ecart(proie, bete) || 1;
        [bete.dx, bete.dz] = [(proie.x - bete.x) / n, (proie.z - bete.z) / n];
        return changer(bete, "annonce");
      }
      aller(directe ? proie : suivre(p.chemins, bete), marche * allure);
    }
  }

  if (!proie || ecart(proie, bete) > 0.95) return;
  if (proie.rang >= 0) {
    // La brebis s'arrête là, apeurée : il faut revenir la chercher.
    p.brebis[proie.rang].etat = "perdue";
    evenements.push({ genre: "apeuree", brebis: proie.rang });
    changer(bete, "souffle", -1);
  } else if (p.david.invincible === 0) {
    p.coeurs--;
    p.david.invincible = REPIT;
    evenements.push({ genre: "blesse" });
    changer(bete, "souffle", -0.6);
  }
}

/* --- Les points --- */

const POINTS = { brebis: 30, bete: 10, coeur: 5, temps: 30 };
/** Secondes pour garder tous les points de temps, puis un point perdu toutes les deux secondes. */
const TEMPS: Record<IdZone, number> = { paturages: 60, eaux: 85, vallee: 70 };

/** `releve` : la zone a été recommencée, ses cœurs ne rapportent plus rien. */
export function pointsZone(p: Partie, zone: Zone, releve: boolean) {
  const acquis = compter(p, "rentree") * POINTS.brebis + p.chassees * POINTS.bete;
  if (p.etat !== "gagne") return acquis;
  const rapide = Math.round(Math.min(POINTS.temps, Math.max(0, POINTS.temps - (p.temps - TEMPS[zone.id]) / 2)));
  return acquis + rapide + (releve ? 0 : p.coeurs * POINTS.coeur);
}

export function scoreMaximum(niveau: Niveau) {
  const { betes, coeurs } = REGLES[niveau];
  return ZONES.reduce((total, id) => total + BREBIS * POINTS.brebis + betes[id].length * POINTS.bete + coeurs * POINTS.coeur + POINTS.temps, 0);
}
