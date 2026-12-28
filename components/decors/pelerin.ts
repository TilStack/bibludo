import {
  BOUE, DELIVRANCE, type EtapeJouable, HAUTEUR_MONDE, NOYADE, type Parcours, type Partie, placeAppui, placeDoute, placeLion, placeRochers, present, REGLES, type Sol, TAILLE,
} from "@/lib/pelerin";
import type { Niveau } from "@/lib/quiz";

/**
 * Dessins du « Voyage du pèlerin », sur un canevas : tout change à chaque image, un SVG serait trop lent sur un petit téléphone.
 * Les mesures sont celles de `lib/pelerin.ts`.
 */

type Contexte = CanvasRenderingContext2D;

/** Une lumière prise, un doute dissipé ou de la boue qui gicle. */
export interface Effet { genre: "eclat" | "fumee" | "boue"; x: number; y: number; depuis: number }
const DUREE_EFFET = 0.6;
export const effetFini = (effet: Effet, temps: number) => temps - effet.depuis > DUREE_EFFET;

export interface Vue {
  parcours: Parcours;
  partie: Partie;
  niveau: Niveau;
  /** Place du pèlerin, bord haut de l'image et instant, lissés entre deux pas de calcul. */
  x: number;
  y: number;
  vue: number;
  temps: number;
  /** Largeur visible, en unités du monde. */
  largeur: number;
  effets: readonly Effet[];
  agneau: HTMLImageElement | null;
  /** Le joueur préfère moins d'animations : le décor ne bouge plus tout seul. */
  calme: boolean;
}

type Couleur = readonly [number, number, number];
const melange = (a: Couleur, b: Couleur, part: number) =>
  `rgb(${a.map((valeur, i) => Math.round(valeur + (b[i] - valeur) * part)).join()})`;

/** Haut du ciel, bas du ciel, collines lointaines, collines proches, selon l'avancée dans l'étape. */
type Heures = readonly { a: number; couleurs: readonly [Couleur, Couleur, Couleur, Couleur] }[];
const HEURES: Record<EtapeJouable, Heures> = {
  // La ville en feu, le bourbier, puis la lumière
  bourbier: [
    { a: 0, couleurs: [[74, 44, 82], [240, 132, 92], [122, 66, 92], [92, 54, 74]] },
    { a: 0.14, couleurs: [[96, 128, 170], [248, 214, 170], [126, 152, 158], [98, 134, 118]] },
    { a: 0.25, couleurs: [[92, 118, 128], [196, 206, 168], [112, 136, 126], [82, 108, 92]] },
    { a: 0.88, couleurs: [[78, 98, 122], [190, 196, 176], [104, 124, 130], [76, 100, 96]] },
    { a: 1, couleurs: [[92, 172, 226], [255, 236, 172], [146, 196, 178], [104, 170, 124]] },
  ],
  // Le matin, l'effort de la montée, l'or de la Croix, puis le grand jour
  croix: [
    { a: 0, couleurs: [[104, 150, 202], [240, 228, 200], [150, 178, 176], [116, 158, 130]] },
    { a: 0.4, couleurs: [[82, 102, 150], [212, 192, 186], [124, 140, 156], [92, 122, 116]] },
    { a: 0.51, couleurs: [[238, 170, 92], [255, 240, 188], [218, 186, 140], [156, 170, 108]] },
    { a: 0.55, couleurs: [[238, 170, 92], [255, 240, 188], [218, 186, 140], [156, 170, 108]] },
    { a: 0.64, couleurs: [[76, 164, 234], [214, 242, 255], [150, 208, 200], [112, 186, 134]] },
    { a: 1, couleurs: [[70, 156, 232], [255, 244, 206], [146, 206, 184], [104, 178, 124]] },
  ],
  // Le grand jour, la sieste de l'après-midi, le soleil qui se couche, puis la nuit devant les lions
  colline: [
    { a: 0, couleurs: [[76, 164, 234], [214, 242, 255], [150, 208, 200], [112, 186, 134]] },
    { a: 0.4, couleurs: [[92, 160, 220], [255, 240, 204], [160, 200, 176], [120, 178, 124]] },
    { a: 0.6, couleurs: [[96, 104, 176], [255, 186, 122], [170, 132, 150], [112, 104, 122]] },
    { a: 0.78, couleurs: [[44, 48, 104], [184, 112, 128], [92, 76, 116], [64, 62, 98]] },
    { a: 0.86, couleurs: [[18, 26, 66], [62, 72, 128], [46, 54, 100], [34, 46, 84]] },
    { a: 1, couleurs: [[22, 32, 78], [98, 92, 146], [54, 62, 110], [40, 54, 92]] },
  ],
};

function couleursDuJour(heures: Heures, part: number) {
  const suivante = Math.max(1, heures.findIndex((h) => h.a >= part));
  const [avant, apres] = [heures[suivante - 1], heures[suivante]];
  const t = Math.min(1, Math.max(0, (part - avant.a) / (apres.a - avant.a)));
  return avant.couleurs.map((couleur, i) => melange(couleur, apres.couleurs[i], t));
}

/** Toujours le même hasard pour un même rang : le décor ne change pas d'une image à l'autre. */
const hasard = (rang: number) => {
  const n = Math.sin(rang * 127.1 + 11.7) * 43758.5453;
  return n - Math.floor(n);
};

function rond(c: Contexte, x: number, y: number, rayon: number, couleur: string) {
  c.fillStyle = couleur;
  c.beginPath();
  c.arc(x, y, rayon, 0, 2 * Math.PI);
  c.fill();
}

function boite(c: Contexte, x: number, y: number, largeur: number, hauteur: number, rayon: number | number[], couleur: string) {
  c.fillStyle = couleur;
  c.beginPath();
  c.roundRect(x, y, largeur, hauteur, rayon);
  c.fill();
}

function trait(c: Contexte, points: readonly number[], epaisseur: number, couleur: string) {
  c.strokeStyle = couleur;
  c.lineWidth = epaisseur;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.stroke();
}

function halo(c: Contexte, x: number, y: number, rayon: number, couleur: string, force: number) {
  const lueur = c.createRadialGradient(x, y, 0, x, y, rayon);
  lueur.addColorStop(0, `rgba(${couleur},${force})`);
  lueur.addColorStop(1, `rgba(${couleur},0)`);
  c.fillStyle = lueur;
  c.fillRect(x - rayon, y - rayon, 2 * rayon, 2 * rayon);
}

function collines(c: Contexte, camera: number, largeur: number, base: number, ampleur: number, periode: number, couleur: string) {
  c.fillStyle = couleur;
  c.beginPath();
  c.moveTo(0, HAUTEUR_MONDE);
  for (let x = 0; x <= largeur + 20; x += 20) {
    const t = (x + camera) / periode;
    c.lineTo(x, base - ampleur * (Math.sin(t) + 0.5 * Math.sin(2.3 * t + 1)));
  }
  c.lineTo(largeur + 20, HAUTEUR_MONDE);
  c.fill();
}

/** La ville de la Destruction, derrière le départ. */
function ville(c: Contexte, temps: number) {
  for (let i = 0; i < 9; i++) {
    const x = -190 + i * 82;
    const haut = 92 + 74 * hasard(i);
    boite(c, x, 300 - haut, 70, haut, [4, 4, 0, 0], i % 2 ? "#4a2f4c" : "#5a3850");
    c.fillStyle = i % 2 ? "#3a2440" : "#472c44";
    c.beginPath();
    c.moveTo(x - 8, 300 - haut);
    c.lineTo(x + 35, 266 - haut);
    c.lineTo(x + 78, 300 - haut);
    c.fill();
    for (let f = 0; f < 4; f++) {
      if (hasard(i * 7 + f) < 0.35) continue;
      boite(c, x + 14 + (f % 2) * 28, 318 - haut + Math.floor(f / 2) * 36, 14, 20, [7, 7, 0, 0], hasard(Math.floor(temps * 4) + i * 5 + f) > 0.15 ? "#ffb04a" : "#f08436");
    }
  }
}

function arbreMort(c: Contexte, x: number, taille: number) {
  c.save();
  c.translate(x, BOUE + 4);
  c.scale(taille, taille);
  trait(c, [0, 0, -4, -56, 6, -112], 9, "#4c4a44");
  trait(c, [-4, -52, -34, -86], 5, "#4c4a44");
  trait(c, [0, -74, 30, -102], 5, "#4c4a44");
  trait(c, [-24, -76, -26, -96], 3, "#4c4a44");
  c.restore();
}

function roseaux(c: Contexte, x: number, balance: number) {
  for (let i = 0; i < 4; i++) {
    const [pied, haut] = [x + i * 9, 46 + 22 * hasard(x + i)];
    trait(c, [pied, BOUE + 6, pied + balance * 3, BOUE - haut], 3, "#5d6f45");
    boite(c, pied + balance * 3 - 3, BOUE - haut - 14, 6, 18, 3, "#6b4527");
  }
}

function porteEtroite(c: Contexte, x: number, sol: number, temps: number) {
  halo(c, x, sol - 60, 230, "255,238,170", 0.75 + 0.08 * Math.sin(temps * 2));
  boite(c, x - 44, sol - 128, 88, 128, [44, 44, 0, 0], "#c9ccd6");
  boite(c, x - 38, sol - 122, 76, 122, [38, 38, 0, 0], "#aeb3c2");
  boite(c, x - 26, sol - 106, 52, 106, [26, 26, 0, 0], "#fff6cf");
  c.fillStyle = "#8d5a2c";
  c.beginPath();
  c.moveTo(x + 26, sol);
  c.lineTo(x + 26, sol - 82);
  c.quadraticCurveTo(x + 44, sol - 104, x + 54, sol - 96);
  c.lineTo(x + 54, sol + 6);
  c.fill();
  rond(c, x + 47, sol - 44, 3, "#ffd04a");
  trait(c, [x, sol - 150, x, sol - 130], 5, "#8a90a3");
  trait(c, [x - 8, sol - 143, x + 8, sol - 143], 5, "#8a90a3");
}

/** `bas` : le bord bas de l'image, jusqu'où descendent la terre et la roche. */
function dessinerSol(c: Contexte, { x, y, largeur }: Sol, bas: number, ville: boolean) {
  if (y > bas) return;
  boite(c, x, y, largeur, bas - y, [10, 10, 0, 0], ville ? "#6e4a4c" : "#8a5f3a");
  boite(c, x, y, largeur, 16, [10, 10, 6, 6], ville ? "#9b6a60" : "#5cae74");
  if (ville) return;
  for (let i = x + 16; i < x + largeur - 10; i += 38) {
    trait(c, [i, y + 1, i - 4, y - 6], 2.5, "#479a61");
    trait(c, [i + 3, y + 1, i + 6, y - 8], 2.5, "#479a61");
    for (let fond = y; fond < bas; fond += 74) rond(c, i + 12 - 20 * hasard(fond), fond + 34 + 22 * hasard(i + fond), 4, "#77502f");
  }
}

function pierre(c: Contexte, x: number, y: number, largeur: number, bas: number) {
  if (y > bas) return;
  boite(c, x + 5, y + 6, largeur - 10, bas - y, 10, "#8a90a3");
  for (let fond = y + 44; fond < bas; fond += 46) trait(c, [x + 12 + 14 * hasard(fond), fond, x + largeur - 14 - 14 * hasard(fond + 1), fond + 5], 3, "#7a8094");
  boite(c, x, y, largeur, 26, [12, 12, 10, 10], "#d9dde6");
  boite(c, x + 4, y + 16, largeur - 8, 10, [0, 0, 8, 8], "#b4bac8");
}

function touffe(c: Contexte, x: number, y: number, largeur: number) {
  boite(c, x, y, largeur, 34, [18, 18, 14, 14], "#7f7a3d");
  boite(c, x + 2, y, largeur - 4, 13, [14, 14, 8, 8], "#a9b457");
  for (let i = 0; i < 6; i++) {
    const pied = x + 7 + (i * (largeur - 14)) / 5;
    trait(c, [pied, y + 4, pied + (i - 2.5) * 2, y - 8 - 5 * (i % 2)], 3, i % 2 ? "#a9b457" : "#8c993f");
  }
}

/** Une planche posée sur deux pieux trop courts. */
function planche(c: Contexte, x: number, y: number, largeur: number) {
  for (const pieu of [x + 10, x + largeur - 18]) {
    c.fillStyle = "#6b4527";
    c.beginPath();
    c.moveTo(pieu, y + 6);
    c.lineTo(pieu + 8, y + 6);
    c.lineTo(pieu + 5, y + 52);
    c.lineTo(pieu + 1, y + 44);
    c.fill();
  }
  boite(c, x, y, largeur, 13, 4, "#b98250");
  boite(c, x, y + 9, largeur, 4, [0, 0, 4, 4], "#8a5a33");
  trait(c, [x + 16, y + 4.5, x + largeur * 0.55, y + 4.5], 2, "#d3a26c");
  for (const clou of [x + 14, x + largeur - 14]) rond(c, clou, y + 5, 1.8, "#5b3a22");
}

function nuage(c: Contexte, x: number, y: number, largeur: number) {
  halo(c, x + largeur / 2, y + 12, largeur * 0.8, "255,255,255", 0.5);
  for (const [place, bas, rayon] of [[0.16, 15, 13], [0.38, 20, 17], [0.64, 19, 18], [0.86, 14, 12]]) rond(c, x + largeur * place, y + bas, rayon, "#dcebf7");
  boite(c, x, y, largeur, 22, 11, "#ffffff");
}

function tronc(c: Contexte, x: number, y: number, largeur: number) {
  boite(c, x, y, largeur, 24, 12, "#93623a");
  boite(c, x + 6, y + 4, largeur - 22, 4, 2, "#b27c4d");
  boite(c, x + 14, y + 14, largeur - 34, 3, 1.5, "#74492a");
  rond(c, x + largeur - 11, y + 12, 11, "#dcb07c");
  rond(c, x + largeur - 11, y + 12, 6, "#c08e5a");
}

function lumiere(c: Contexte, x: number, y: number, temps: number) {
  const haut = y + 2.5 * Math.sin(temps * 3 + x / 40);
  rond(c, x, haut, 13, "rgba(255,226,120,.32)");
  c.fillStyle = "#ffc629";
  c.beginPath();
  c.moveTo(x, haut - 11);
  c.quadraticCurveTo(x + 9, haut, x, haut + 9);
  c.quadraticCurveTo(x - 9, haut, x, haut - 11);
  c.fill();
  rond(c, x, haut + 2, 3, "#fff6cf");
}

function rouleau(c: Contexte, x: number, y: number, temps: number) {
  const haut = y + 3 * Math.sin(temps * 2.4);
  halo(c, x, haut, 44, "255,232,150", 0.85);
  boite(c, x - 11, haut - 12, 22, 24, 2, "#fff3d6");
  for (const ligne of [-6, 0, 6]) trait(c, [x - 6, haut + ligne, x + 6, haut + ligne], 2, "#c79a5b");
  for (const bord of [-15, 11]) boite(c, x - 15, haut + bord, 30, 5, 2.5, "#d23a22");
}

function doute(c: Contexte, x: number, sol: number, sens: number, temps: number) {
  const souffle = 2 * Math.sin(temps * 5 + x / 30);
  c.save();
  c.translate(x, sol);
  c.scale(sens, 1);
  c.fillStyle = "#4b3a6b";
  c.beginPath();
  c.moveTo(-17, 0);
  c.quadraticCurveTo(-21, -31 - souffle, 0, -33 - souffle);
  c.quadraticCurveTo(21, -31 - souffle, 17, 0);
  c.quadraticCurveTo(11, -7, 6, 0);
  c.quadraticCurveTo(0, -7, -6, 0);
  c.quadraticCurveTo(-11, -7, -17, 0);
  c.fill();
  for (const oeil of [-3, 9]) {
    rond(c, oeil, -19 - souffle, 4.6, "#fff");
    rond(c, oeil + 1.6, -18 - souffle, 2.2, "#22163a");
  }
  trait(c, [-8, -27 - souffle, 0, -25 - souffle], 2.4, "#22163a");
  trait(c, [6, -25 - souffle, 13, -28 - souffle], 2.4, "#22163a");
  trait(c, [-1, -9 - souffle / 2, 3, -11 - souffle / 2, 7, -9 - souffle / 2], 2.2, "#22163a");
  c.restore();
}

function ronces(c: Contexte, { x, y, largeur }: Sol) {
  for (let i = 0; i * 11 < largeur; i++) {
    const [pied, haut] = [x + i * 11 + 4, 14 + 8 * hasard(x + i)];
    c.strokeStyle = i % 2 ? "#3d5a34" : "#54703a";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(pied - 9, y + 3);
    c.quadraticCurveTo(pied - 4, y - haut * 1.5, pied + 9, y + 3);
    c.stroke();
    for (const cote of [-1, 1]) trait(c, [pied + cote * 4, y - haut * 0.55, pied + cote * 10, y - haut * 0.55 - 6], 2.2, "#2f4629");
    rond(c, pied, y - haut * 0.7, 2.6, "#c0392b");
  }
}

/** Un arbre rond, planté derrière la muraille. */
function arbre(c: Contexte, x: number, sol: number, taille: number) {
  boite(c, x - 4, sol - 60 * taille, 8, 60 * taille, 3, "#7a5130");
  rond(c, x - 13 * taille, sol - 62 * taille, 19 * taille, "#3f8f5f");
  rond(c, x + 14 * taille, sol - 66 * taille, 20 * taille, "#479a61");
  rond(c, x, sol - 82 * taille, 23 * taille, "#5cae74");
}

/** La muraille nommée Salut, qui borde la montée jusqu'à la Croix. */
function muraille(c: Contexte, x: number, y: number, largeur: number) {
  boite(c, x + 4, y - 24, largeur - 8, 40, 0, "#cfc3ab");
  for (let i = x + 4; i < x + largeur - 18; i += 26) {
    boite(c, i, y - 33, 16, 12, [3, 3, 0, 0], "#e2d8c2");
    trait(c, [i + 6, y - 14, i + 20, y - 14], 2, "#b3a68c");
  }
  boite(c, x + 4, y - 24, largeur - 8, 4, 0, "#e2d8c2");
}

function maisonInterprete(c: Contexte, x: number, sol: number, temps: number) {
  boite(c, x, sol - 104, 150, 104, [6, 6, 0, 0], "#f3e2c0");
  boite(c, x + 8, sol - 140, 20, 44, 3, "#a8674a");
  c.fillStyle = "#b5533a";
  c.beginPath();
  c.moveTo(x - 16, sol - 100);
  c.lineTo(x + 34, sol - 152);
  c.lineTo(x + 116, sol - 152);
  c.lineTo(x + 166, sol - 100);
  c.fill();
  boite(c, x + 84, sol - 66, 38, 66, [19, 19, 0, 0], "#8d5a2c");
  rond(c, x + 114, sol - 32, 3, "#ffd04a");
  boite(c, x + 22, sol - 76, 40, 34, [10, 10, 0, 0], "#ffcf6b");
  halo(c, x + 42, sol - 58, 52, "255,214,120", 0.6 + 0.08 * Math.sin(temps * 3));
  trait(c, [x + 42, sol - 74, x + 42, sol - 44], 3, "#c79a5b");
}

function croixVide(c: Contexte, x: number, sol: number, temps: number) {
  halo(c, x, sol - 96, 210, "255,244,196", 0.85 + 0.06 * Math.sin(temps * 1.8));
  c.fillStyle = "#6bb981";
  c.beginPath();
  c.ellipse(x, sol + 2, 62, 16, 0, Math.PI, 2 * Math.PI);
  c.fill();
  boite(c, x - 8, sol - 154, 16, 146, 3, "#7a4d29");
  boite(c, x - 42, sol - 120, 84, 15, 3, "#7a4d29");
  boite(c, x - 8, sol - 154, 5, 146, 2, "#96643a");
  boite(c, x - 42, sol - 120, 84, 5, 2, "#96643a");
}

/** Le tombeau ouvert, au pied de la Croix. */
function tombeau(c: Contexte, x: number, sol: number) {
  c.fillStyle = "#a49f94";
  c.beginPath();
  c.moveTo(x - 62, sol + 2);
  c.quadraticCurveTo(x - 58, sol - 66, x, sol - 70);
  c.quadraticCurveTo(x + 50, sol - 64, x + 50, sol + 2);
  c.fill();
  boite(c, x - 22, sol - 46, 44, 48, [22, 22, 0, 0], "#2c2630");
  rond(c, x - 42, sol - 21, 22, "#c2bdb1");
  rond(c, x - 42, sol - 21, 15, "#b1ab9e");
}

/** La colline Difficulté, qui attend à l'étape suivante. */
function piedDeLaColline(c: Contexte, x: number, sol: number) {
  c.fillStyle = "#6f9f7b";
  c.beginPath();
  c.moveTo(x + 20, sol + 4);
  c.lineTo(x + 170, sol - 190);
  c.lineTo(x + 230, sol - 230);
  c.lineTo(x + 420, sol - 420);
  c.lineTo(x + 420, sol + 4);
  c.fill();
  trait(c, [x + 120, sol - 60, x + 190, sol - 96, x + 160, sol - 142, x + 230, sol - 178], 7, "#e2cfa0");
}

function source(c: Contexte, x: number, sol: number, temps: number) {
  halo(c, x + 50, sol - 24, 90, "214,244,255", 0.8);
  boite(c, x + 26, sol - 48, 48, 50, [22, 18, 4, 4], "#9aa1b3");
  boite(c, x + 34, sol - 40, 20, 12, 6, "#c3c9d6");
  trait(c, [x + 40, sol - 28, x + 34, sol - 16, x + 34, sol - 2], 6, "#7fd0f2");
  c.fillStyle = "#4fb3e6";
  c.beginPath();
  c.ellipse(x + 26, sol, 46, 9, 0, 0, 2 * Math.PI);
  c.fill();
  for (let i = 0; i < 3; i++) trait(c, [x + i * 18, sol - 2 + (i % 2) * 3, x + 9 + i * 18 + 2 * Math.sin(temps * 2 + i), sol - 2 + (i % 2) * 3], 2, "#d6f4ff");
}

/** Évangéliste montre la lumière, Secourable tend la main. */
function guide(c: Contexte, x: number, sol: number, sens: number, robe: string, ombre: string, cheveux: string, bras: number, barbu = true) {
  c.save();
  c.translate(x, sol);
  c.scale(sens, 1);
  c.fillStyle = robe;
  c.beginPath();
  c.moveTo(-14, 0);
  c.lineTo(-9, -36);
  c.quadraticCurveTo(0, -42, 9, -36);
  c.lineTo(14, 0);
  c.fill();
  boite(c, -10, -22, 20, 4, 2, ombre);
  rond(c, 0, -46, 9, "#c98f62");
  c.fillStyle = cheveux;
  c.beginPath();
  c.arc(-1, -48, 10, Math.PI * 0.95, Math.PI * 1.85);
  c.quadraticCurveTo(-2, -52, -4, -44);
  c.fill();
  if (barbu) {
    c.beginPath();
    c.moveTo(-3, -43);
    c.quadraticCurveTo(3, -30, 9, -43);
    c.fill();
  }
  rond(c, 4, -48, 1.4, "#22163a");
  trait(c, [4, -32, 22, -32 + bras], 6, ombre);
  rond(c, 25, -32 + bras, 3.6, "#c98f62");
  c.restore();
}

function fardeau(c: Contexte) {
  boite(c, -14, -17, 25, 31, [13, 10, 10, 12], "#8c8272");
  boite(c, -11, -14, 9, 20, 5, "#a2988a");
  boite(c, -6, -22, 9, 8, 3, "#6f6658");
  trait(c, [-14, -3, 11, -5], 2.4, "#574f43");
  trait(c, [-3, -16, -2, 13], 2.4, "#574f43");
}

/** Le tombeau est juste derrière la Croix, en contrebas : le fardeau y roule tout seul. */
const TOMBEAU = -180;
/** Les temps forts au pied de la Croix, en secondes depuis l'arrivée. */
const CHUTE = { debut: 0.7, sol: 1.05, tombeau: 2.9 };
const HABIT_NEUF = 3.7;
const doux = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

function fardeauQuiRoule(c: Contexte, parcours: Parcours, x: number, y: number, depuis: number) {
  if (depuis < CHUTE.debut || depuis > CHUTE.tombeau + 0.3) return;
  const tombe = Math.min(1, (depuis - CHUTE.debut) / (CHUTE.sol - CHUTE.debut));
  const roule = Math.max(0, depuis - CHUTE.sol) / (CHUTE.tombeau - CHUTE.sol);
  const place = x - 14 + (parcours.croix!.x + TOMBEAU - x + 14) * Math.min(1, roule ** 1.6);
  const sol = parcours.sols.find((s) => place >= s.x && place < s.x + s.largeur)!.y;
  const bord = parcours.croix!.y === sol ? 0 : doux((parcours.croix!.x - 120 - place) / 26);
  c.save();
  c.translate(place, bord > 0 ? y - 15 + (sol - y) * bord : y - 27 + 12 * tombe * tombe);
  c.rotate((place - x) / 15);
  // Il disparaît dans l'ombre du tombeau.
  const taille = 1 - doux((depuis - CHUTE.tombeau + 0.15) / 0.4);
  c.scale(taille, taille);
  fardeau(c);
  c.restore();
}

function chretien(c: Contexte, { partie: p, x, y, temps }: Vue) {
  // Il clignote après un choc.
  if (p.invincible > 0 && p.secours === 0 && Math.floor(p.invincible * 9) % 2 === 1) c.globalAlpha = 0.35;
  const marche = p.auSol && Math.abs(p.vx) > 20;
  const pas = marche ? Math.sin(x / 9) : p.auSol ? 0 : 0.8;
  const rebond = marche ? Math.abs(Math.cos(x / 9)) * 2 : p.auSol ? Math.sin(temps * 2.4) * 0.6 : 0;
  c.save();
  c.translate(x, y);
  // Jambes
  trait(c, [-2, -13, -2 - pas * 7, -2], 6, "#5b3a22");
  trait(c, [3, -13, 3 + pas * 7, -2], 6, "#74492a");
  c.translate(0, -rebond);
  const depuis = p.libre ? DELIVRANCE - p.delivrance : 0;
  if (!p.libre || depuis < CHUTE.debut) {
    c.save();
    c.translate(-13, -27);
    c.rotate(-0.1 + pas * 0.05);
    fardeau(c);
    c.restore();
  }
  // Tunique rapiécée, puis l'habit neuf
  const neuf = p.libre && depuis > HABIT_NEUF;
  c.fillStyle = neuf ? "#fff6df" : "#c4683a";
  c.beginPath();
  c.moveTo(-9, -10);
  c.lineTo(-7, -29);
  c.quadraticCurveTo(1, -34, 8, -29);
  c.lineTo(10, -10);
  c.fill();
  if (neuf) boite(c, -8.5, -19, 18, 4, 1.5, "#e8ab27");
  else {
    boite(c, -1, -20, 7, 6, 1, "#e0955c");
    if (!p.libre) trait(c, [-5, -29, 5, -18], 2.6, "#574f43");
  }
  // Tête
  rond(c, 3, -36, 8.6, "#a86f45");
  c.fillStyle = "#2e1c14";
  c.beginPath();
  c.arc(2, -38, 9.2, Math.PI * 0.92, Math.PI * 1.98);
  c.quadraticCurveTo(4, -42, -2, -35);
  c.fill();
  if (p.sommeil > 0) trait(c, [5.5, -35.5, 9, -35.5], 1.6, "#22163a");
  else rond(c, 7.5, -36, 1.5, "#22163a");
  trait(c, [6, -32, 9, -32.5], 1.4, "#6b3f24");
  // Le livre dans la main
  trait(c, [3, -26, 11, -20 + pas * 2], 5, neuf ? "#eadcb8" : "#a9552c");
  boite(c, 9, -27 + pas * 2, 8, 11, 1.5, "#d23a22");
  boite(c, 15, -26 + pas * 2, 2.4, 9, 1, "#fff3d6");
  c.restore();
  c.globalAlpha = 1;
}

function dessinerEffet(c: Contexte, effet: Effet, temps: number) {
  const t = Math.min(1, (temps - effet.depuis) / DUREE_EFFET);
  if (t < 0) return;
  c.globalAlpha = 1 - t;
  const [nombre, couleur, portee] = { eclat: [6, "#ffd75e", 24], fumee: [8, "#8574ab", 34], boue: [7, "#6b5538", 26] }[effet.genre] as [number, string, number];
  for (let i = 0; i < nombre; i++) {
    const angle = effet.genre === "boue" ? Math.PI * (1.15 + (0.7 * i) / (nombre - 1)) : (2 * Math.PI * i) / nombre;
    const tombe = effet.genre === "boue" ? 40 * t * t : 0;
    rond(c, effet.x + Math.cos(angle) * portee * t, effet.y + Math.sin(angle) * portee * t + tombe, 4 * (1 - t / 2), couleur);
  }
  c.globalAlpha = 1;
}

/** Bord gauche de l'image : le pèlerin est à gauche, pour voir venir. À la Croix, l'image recule pour suivre le fardeau. */
function cadrer({ parcours, partie, x, largeur }: Vue) {
  const depuis = DELIVRANCE - partie.delivrance;
  const recul = partie.delivrance > 0 ? doux((depuis - 0.1) / 0.7) - doux((depuis - 3.1) / 0.9) : 0;
  return Math.max(0, Math.min(parcours.fin - largeur, x - largeur * (0.27 + 0.42 * recul)));
}

/** Ce qui borde le chemin du bourbier. */
function decorBourbier(c: Contexte, { parcours, largeur }: Vue, camera: number, temps: number) {
  if (camera < 620) ville(c, temps);
  const dansLeSol = (place: number) => parcours.sols.some((sol) => place > sol.x - 30 && place < sol.x + sol.largeur + 10);
  for (let i = Math.floor((camera - 60) / 150); i * 150 < camera + largeur + 60; i++) {
    const place = i * 150 + 90 * hasard(i);
    if (place < 1500 || dansLeSol(place)) continue;
    if (hasard(i + 50) > 0.45) arbreMort(c, place, 0.8 + 0.5 * hasard(i + 9));
    else roseaux(c, place, Math.sin(temps * 1.4 + i));
  }
  if (parcours.arrivee < camera + largeur + 280) porteEtroite(c, parcours.arrivee + 14, parcours.sols[parcours.sols.length - 1].y, temps);
}

/** Ce qui borde la montée : la muraille et ses arbres, la maison de l'Interprète, le tombeau, la Croix, la source. */
function decorCroix(c: Contexte, { parcours, partie }: Vue, visible: (gauche: number, large: number) => boolean, temps: number) {
  const { croix, sols, arrivee } = parcours;
  for (const sol of sols) {
    if (!visible(sol.x, sol.largeur)) continue;
    for (let i = 0; i * 130 < sol.largeur - 60; i++) {
      const place = sol.x + 40 + i * 130 + 50 * hasard(sol.x + i);
      if (place > 20 && place < 270) continue;
      if ((croix && Math.abs(place - croix.x) < 290) || place > arrivee - 60) continue;
      arbre(c, place, sol.y, 0.8 + 0.5 * hasard(place));
    }
    if (croix && sol.x + sol.largeur < croix.x - 120) muraille(c, sol.x, sol.y, sol.largeur);
  }
  if (visible(40, 200)) maisonInterprete(c, 60, 300, temps);
  if (croix && visible(croix.x - 260, 480)) {
    tombeau(c, croix.x + TOMBEAU, sols.find((s) => croix.x + TOMBEAU < s.x + s.largeur)!.y);
    croixVide(c, croix.x + 52, croix.y, temps);
    const venus = partie.libre ? doux((DELIVRANCE - partie.delivrance - 2.6) / 0.9) : 0;
    for (let i = 0; venus > 0 && i < 3; i++) {
      const place = croix.x + 96 + i * 32;
      c.globalAlpha = venus;
      halo(c, place, croix.y - 28, 44, "255,250,220", 0.7);
      guide(c, place, croix.y - 4 - 12 * (1 - venus) + 1.5 * Math.sin(temps * 2 + i), -1, "#fffdf4", "#ffe7a3", ["#8a5a33", "#3b2417", "#c79a5b"][i], -4, false);
    }
    c.globalAlpha = 1;
  }
  if (visible(arrivee - 60, 500)) {
    piedDeLaColline(c, arrivee + 20, sols[sols.length - 1].y);
    source(c, arrivee + 20, sols[sols.length - 1].y, temps);
  }
}

function sapin(c: Contexte, x: number, sol: number, taille: number) {
  boite(c, x - 4, sol - 20 * taille, 8, 20 * taille, 2, "#6b4527");
  for (let i = 0; i < 3; i++) {
    const [bas, demi] = [sol - (14 + 24 * i) * taille, (27 - 6 * i) * taille];
    c.fillStyle = ["#2f7a58", "#37896a", "#43997a"][i];
    c.beginPath();
    c.moveTo(x - demi, bas);
    c.lineTo(x, bas - 38 * taille);
    c.lineTo(x + demi, bas);
    c.fill();
  }
}

/** Au pied de la colline, deux chemins faciles contournent la montée. */
function panneau(c: Contexte, x: number, sol: number) {
  boite(c, x - 4, sol - 78, 8, 78, 3, "#7a4d29");
  for (const [y, sens] of [[-72, 1], [-50, -1]]) {
    c.fillStyle = sens > 0 ? "#e8ab27" : "#b98250";
    c.beginPath();
    c.moveTo(x - 24 * sens, sol + y);
    c.lineTo(x + 20 * sens, sol + y);
    c.lineTo(x + 32 * sens, sol + y + 8);
    c.lineTo(x + 20 * sens, sol + y + 16);
    c.lineTo(x - 24 * sens, sol + y + 16);
    c.fill();
  }
}

/** La tonnelle fraîche, à mi-pente. `x` : là où Chrétien s'endort. */
function tonnelle(c: Contexte, x: number, sol: number) {
  boite(c, x - 34, sol - 20, 68, 7, 3, "#b98250");
  for (const pied of [-28, 22]) boite(c, x + pied, sol - 14, 6, 14, 1, "#8a5a33");
  for (const poteau of [-58, 50]) {
    boite(c, x + poteau, sol - 98, 8, 98, 2, "#8a5a33");
    for (let i = 0; i < 5; i++) rond(c, x + poteau + 4 + (i % 2 ? 6 : -6), sol - 20 - i * 17, 7, i % 2 ? "#5cae74" : "#479a61");
  }
  boite(c, x - 68, sol - 104, 136, 9, 3, "#a86f42");
  for (let i = 0; i < 9; i++) rond(c, x - 66 + i * 16.5, sol - 108 - 7 * hasard(i), 13 + 4 * hasard(i + 2), i % 2 ? "#5cae74" : "#479a61");
  for (let i = 0; i < 6; i++) {
    const [place, haut] = [x - 52 + i * 21, sol - 88 + 8 * hasard(i + 6)];
    for (const [dx, dy] of [[-3, 0], [3, 0], [0, 5]]) rond(c, place + dx, haut + dy, 3.4, "#8d5bb5");
  }
}

/** Le palais Plein-de-Beauté, dont les fenêtres brillent dans la nuit. */
function palais(c: Contexte, x: number, sol: number, temps: number) {
  halo(c, x + 80, sol - 110, 300, "255,222,140", 0.6 + 0.05 * Math.sin(temps * 1.6));
  const tour = (gauche: number, large: number, haut: number) => {
    boite(c, x + gauche, sol - haut, large, haut, [4, 4, 0, 0], "#efe2c6");
    boite(c, x + gauche + large - 12, sol - haut, 12, haut, [0, 4, 0, 0], "#d9c8a4");
    c.fillStyle = "#3f86d4";
    c.beginPath();
    c.moveTo(x + gauche - 8, sol - haut);
    c.lineTo(x + gauche + large / 2, sol - haut - 58);
    c.lineTo(x + gauche + large + 8, sol - haut);
    c.fill();
    trait(c, [x + gauche + large / 2, sol - haut - 56, x + gauche + large / 2, sol - haut - 76], 2.5, "#7a4d29");
    boite(c, x + gauche + large / 2, sol - haut - 76, 18 + 2 * Math.sin(temps * 3), 10, 2, "#d23a22");
  };
  boite(c, x - 6, sol - 124, 210, 124, 0, "#f6ecd6");
  for (let i = 0; i < 8; i++) boite(c, x - 6 + i * 27, sol - 136, 17, 14, [3, 3, 0, 0], "#f6ecd6");
  tour(-34, 56, 170);
  tour(176, 56, 190);
  boite(c, x + 58, sol - 86, 62, 86, [31, 31, 0, 0], "#8d5a2c");
  boite(c, x + 65, sol - 78, 48, 78, [24, 24, 0, 0], "#ffd878");
  for (const [dx, dy] of [[-14, 130], [-14, 84], [196, 150], [196, 100], [30, 100], [134, 100]]) boite(c, x + dx, sol - dy, 16, 26, [8, 8, 0, 0], "#ffcf6b");
}

function lion(c: Contexte, x: number, sol: number, sens: number, attache: number, temps: number) {
  // La chaîne pend entre le piquet et le collier.
  boite(c, attache - 4, sol - 26, 8, 26, 2, "#5b3a22");
  c.strokeStyle = "#aeb3c2";
  c.lineWidth = 3;
  c.setLineDash([5, 3]);
  c.beginPath();
  c.moveTo(attache, sol - 20);
  c.quadraticCurveTo((attache + x) / 2, sol + 4, x + sens * 8, sol - 20);
  c.stroke();
  c.setLineDash([]);
  const pas = Math.sin(temps * 7);
  c.save();
  c.translate(x, sol);
  c.scale(sens, 1);
  trait(c, [-20, -20, -32, -26, -34, -36 + 2 * pas], 4, "#c98a35");
  rond(c, -34, -37 + 2 * pas, 4.5, "#8a4f1d");
  for (const [patte, decalage] of [[-15, 1], [-8, -1], [7, 1], [13, -1]]) trait(c, [patte, -12, patte + pas * decalage * 4, -2], 6, decalage > 0 ? "#d99a42" : "#c98a35");
  boite(c, -22, -27, 40, 18, 9, "#e0a44c");
  for (let i = 0; i < 9; i++) rond(c, 18 + 12 * Math.cos((i * 2 * Math.PI) / 9), -27 + 12 * Math.sin((i * 2 * Math.PI) / 9), 7, i % 2 ? "#8a4f1d" : "#9c5c24");
  rond(c, 20, -27, 11, "#eeb85f");
  rond(c, 17, -30, 1.8, "#22163a");
  rond(c, 25, -30, 1.8, "#22163a");
  boite(c, 19, -26, 6, 4, 2, "#5b3a22");
  boite(c, 17, -21, 10, 4 + 1.5 * pas, 2, "#7d1f1f");
  for (const dent of [18.5, 23.5]) boite(c, dent, -21, 2, 3, 0, "#fff");
  c.restore();
}

function rocher(c: Contexte, x: number, sol: number, reste: number) {
  // Au bout du palier, il se brise.
  const taille = Math.min(1, reste / 26);
  c.save();
  c.translate(x, sol - 14 * taille);
  c.scale(taille, taille);
  c.rotate(x / 14);
  c.fillStyle = "#7d8292";
  c.beginPath();
  for (const [i, rayon] of [15, 13, 15, 12.5, 14.5, 13.5, 15, 13].entries()) c.lineTo(rayon * Math.cos((i * Math.PI) / 4), rayon * Math.sin((i * Math.PI) / 4));
  c.fill();
  boite(c, -8, -9, 10, 7, 3, "#a3a8b7");
  trait(c, [2, 4, 7, 0, 9, 5], 2, "#5f6474");
  c.restore();
}

/** Ce qui borde la colline : sapins, panneau, tonnelle, palais. */
function decorColline(c: Contexte, { parcours }: Vue, visible: (gauche: number, large: number) => boolean, temps: number) {
  const { sols, arrivee, tonnelle: abri } = parcours;
  for (const sol of sols) {
    if (!visible(sol.x, sol.largeur)) continue;
    for (let i = 0; i * 120 < sol.largeur - 50; i++) {
      const place = sol.x + 34 + i * 120 + 50 * hasard(sol.x + i);
      if ((place > -40 && place < 340) || (abri && Math.abs(place - abri.x) < 110) || place > arrivee - 90) continue;
      sapin(c, place, sol.y, 0.8 + 0.5 * hasard(place));
    }
  }
  if (visible(-60, 200)) source(c, -50, 300, temps);
  if (visible(160, 80)) panneau(c, 200, 300);
  if (abri && visible(abri.x - 80, 160)) tonnelle(c, abri.x, abri.y);
  if (visible(arrivee - 60, 420)) palais(c, arrivee + 12, sols[sols.length - 1].y, temps);
}

/** Les étoiles se lèvent avec la nuit. */
function etoiles(c: Contexte, largeur: number, temps: number, force: number) {
  for (let i = 0; i * 26 < largeur; i++) {
    c.globalAlpha = force * (0.55 + 0.45 * Math.sin(temps * 2 + i * 1.7));
    rond(c, i * 26 + 20 * hasard(i), 14 + 190 * hasard(i + 60), 0.9 + 1.1 * hasard(i + 30), "#fff6cf");
  }
  c.globalAlpha = 1;
}

/** La boue passe devant : ce qui s'enfonce disparaît. */
function boue(c: Contexte, camera: number, largeur: number, temps: number) {
  c.fillStyle = "#5e4b31";
  c.beginPath();
  c.moveTo(camera, HAUTEUR_MONDE);
  for (let place = Math.floor(camera / 24) * 24; place <= camera + largeur + 24; place += 24) c.lineTo(place, BOUE + 2 * Math.sin(place / 38 + temps * 1.2));
  c.lineTo(camera + largeur + 24, HAUTEUR_MONDE);
  c.fill();
  for (let i = Math.floor(camera / 70); i * 70 < camera + largeur; i++) {
    const place = i * 70 + 40 * hasard(i);
    boite(c, place, BOUE + 14 + 34 * hasard(i + 3), 26 + 18 * hasard(i + 5), 4, 2, "#765f40");
    const bulle = (temps * 0.5 + hasard(i + 7)) % 1;
    if (bulle > 0.6) rond(c, place + 30, BOUE + 5, 5 * (bulle - 0.6) * 2.5, "#7f6848");
  }
}

/** Des nuages au loin, plus nombreux à mesure qu'on monte. */
function nuagesLointains(c: Contexte, camera: number, vue: number, largeur: number, temps: number) {
  const pas = 230;
  const glisse = camera * 0.12 + temps * 3;
  c.globalAlpha = 0.55;
  for (let i = Math.floor(glisse / pas) - 1; i * pas < glisse + largeur + 100; i++) {
    const [x, y] = [i * pas - glisse + 90 * hasard(i), 30 + 190 * hasard(i + 4) - vue * 0.12];
    boite(c, x, y, 92, 18, 9, "#ffffff");
    rond(c, x + 34, y + 2, 17, "#ffffff");
    rond(c, x + 60, y + 5, 13, "#ffffff");
  }
  c.globalAlpha = 1;
}

/** Il s'endort : tout s'assombrit, sauf s'il se réveille à temps. */
function sommeil(c: Contexte, { partie, niveau, x, y, vue, largeur }: Vue, camera: number, temps: number) {
  const { reveil, sommeil: duree } = REGLES[niveau];
  const voile = c.createRadialGradient(x, y - 24, 30, x, y - 24, 260);
  voile.addColorStop(0, "rgba(20,26,60,.1)");
  voile.addColorStop(1, `rgba(20,26,60,${0.35 + 0.45 * (1 - partie.sommeil / duree)})`);
  c.fillStyle = voile;
  c.fillRect(camera, vue, largeur, HAUTEUR_MONDE);
  for (let i = 0; i < 3; i++) {
    const [gauche, taille] = [x + 30 + i * 13 + 2 * Math.sin(temps * 2 + i), 7 + i * 3];
    const haut = y - 72 - i * 14;
    trait(c, [gauche, haut, gauche + taille, haut, gauche, haut + taille, gauche + taille, haut + taille], 2.6, "#fff6cf");
  }
  // La jauge se remplit à chaque toucher.
  boite(c, x - 26, y - 66, 52, 9, 4.5, "rgba(20,48,95,.7)");
  boite(c, x - 26, y - 66, Math.max(9, 52 * (1 - partie.reveil / reveil)), 9, 4.5, "#ffd04a");
}

const APPUIS = { pierre, touffe, planche, tronc, nuage };

export function dessiner(c: Contexte, image: Vue) {
  const { parcours, partie, niveau, x, y, vue, largeur, calme } = image;
  const temps = calme ? 0 : image.temps;
  const enBoue = parcours.fond === "boue";
  const camera = cadrer(image);
  const basImage = vue + HAUTEUR_MONDE + 20;
  const visible = (gauche: number, large: number) => gauche + large > camera - 40 && gauche < camera + largeur + 40;
  const [haut, bas, loin, pres] = couleursDuJour(HEURES[parcours.decor], x / parcours.arrivee);

  const ciel = c.createLinearGradient(0, 0, 0, 310);
  ciel.addColorStop(0, haut);
  ciel.addColorStop(1, bas);
  c.fillStyle = ciel;
  c.fillRect(0, 0, largeur, HAUTEUR_MONDE);

  // La lumière de la porte, ou de la Croix, se voit de loin et grandit en chemin.
  const but = parcours.croix ? parcours.croix.x + 52 : parcours.arrivee;
  const part = Math.min(1, x / but);
  const phare = Math.min(largeur * 0.86, but - camera);
  halo(c, phare, 148, 50 + 110 * part, "255,240,176", 0.9);
  if (enBoue || phare > 0.8 * largeur) rond(c, phare, 148, 4 + 5 * part, "#fffbe6");

  const nuit = parcours.decor === "colline" ? doux((part - 0.7) / 0.14) : 0;
  if (nuit > 0) etoiles(c, largeur, temps, nuit);
  if (!enBoue && nuit < 1) nuagesLointains(c, camera, vue, largeur, temps);
  collines(c, camera * 0.15, largeur, 232 - vue * 0.12, 22, 150, loin);
  collines(c, camera * 0.4, largeur, 272 - vue * 0.25, 18, 110, pres);

  c.save();
  c.translate(-camera, -vue);
  if (enBoue) decorBourbier(c, image, camera, temps);
  else if (parcours.decor === "croix") decorCroix(c, image, visible, temps);
  else decorColline(c, image, visible, temps);

  parcours.appuis.forEach((appui, i) => {
    const ici = placeAppui(appui, partie.enfonces[i], image.temps, niveau);
    if (visible(ici.x, appui.largeur)) APPUIS[appui.genre](c, ici.x, ici.y, appui.largeur, basImage);
  });

  parcours.rencontres.forEach(({ qui, x: place, y: sol = 300 }) => {
    if (!visible(place - 40, 80)) return;
    if (qui === "evangeliste") guide(c, place, sol, 1, "#f3ead8", "#cdbb95", "#f7f4ee", -12);
    else if (qui === "secourable") guide(c, place, sol, -1, "#3f86d4", "#2a5f9e", "#4b2e1c", 4);
    else if (qui === "interprete") guide(c, place, sol, 1, "#7a4fa3", "#e8ab27", "#efe9df", -12);
    else if (qui === "facile") {
      guide(c, place, sol, -1, "#7fa650", "#5f7f3a", "#a5622d", 8, false);
      for (const [dx, dy, rayon] of [[-7, -8, 5], [5, -14, 4], [1, -4, 6], [-3, -26, 3], [6, -50, 2.4]]) rond(c, place + dx, sol + dy, rayon, "#5e4b31");
    } else if (qui === "formaliste") {
      // Formaliste et Hypocrite prennent le chemin facile.
      guide(c, place, sol, -1, "#c2557a", "#8f3355", "#3b2417", -6, false);
      guide(c, place + 34, sol, -1, "#3a8f8a", "#25645f", "#c79a5b", 6, false);
    } else if (qui === "timide") {
      // Timide et Défiance redescendent en courant.
      guide(c, place, sol, -1, "#d9b24a", "#a07f2c", "#5b3a22", -14, false);
      guide(c, place + 32, sol, -1, "#7d8292", "#5f6474", "#2e1c14", -10);
    } else if (qui === "vigilant") {
      guide(c, place, sol, 1, "#2f6d4f", "#e8ab27", "#d8d3c8", -14);
      halo(c, place + 25, sol - 52, 40, "255,214,120", 0.9);
      boite(c, place + 20, sol - 60, 10, 14, 3, "#ffd04a");
    } else if (image.agneau) c.drawImage(image.agneau, place + 18, sol - 54, 41, 55);
  });

  parcours.lumieres.forEach((l, i) => { if (!partie.lumieres[i] && visible(l.x, 0)) lumiere(c, l.x, l.y, temps); });
  parcours.rouleaux.forEach((r, i) => { if (!partie.rouleaux[i] && visible(r.x, 0)) rouleau(c, r.x, r.y, temps); });

  if (partie.lampe > 0) halo(c, x, y - 22, 92, "255,226,130", Math.min(0.75, partie.lampe / 2));
  if (partie.delivrance > 0) {
    const depuis = DELIVRANCE - partie.delivrance;
    fardeauQuiRoule(c, parcours, x, y, depuis);
    halo(c, x, y - 22, 80, "255,250,220", Math.max(0, 1 - Math.abs(depuis - HABIT_NEUF) / 0.6));
  }
  if (partie.secours > 0) {
    if (enBoue) guide(c, x + 34, y, -1, "#3f86d4", "#2a5f9e", "#4b2e1c", 6);
    else if (image.agneau) c.drawImage(image.agneau, x + 14, y - 54, 41, 55);
  }
  chretien(c, image);

  if (enBoue) boue(c, camera, largeur, temps);
  parcours.sols.forEach((sol) => { if (visible(sol.x, sol.largeur)) dessinerSol(c, sol, basImage, enBoue && sol.x < 0); });
  for (const r of parcours.ronces) if (present(r, niveau) && visible(r.x, r.largeur)) ronces(c, r);
  for (const e of parcours.eboulis ?? []) {
    if (visible(e.de, e.a - e.de)) for (const r of placeRochers(e, image.temps, niveau)) rocher(c, r.x, r.y, r.reste);
  }
  for (const l of parcours.lions ?? []) {
    if (!visible(l.de - 40, l.a - l.de + 80)) continue;
    const ici = placeLion(l, image.temps, niveau);
    lion(c, ici.x, l.y, ici.sens, (l.de + l.a) / 2, temps);
  }
  parcours.doutes.forEach((d, i) => {
    if (partie.dissipes[i] || !present(d, niveau)) return;
    const ici = placeDoute(d, image.temps, niveau);
    if (visible(ici.x, 0)) doute(c, ici.x, d.y, ici.sens, temps);
  });
  image.effets.forEach((effet) => dessinerEffet(c, effet, image.temps));

  // Le ravin se perd dans la brume.
  if (!enBoue) {
    const voile = c.createLinearGradient(0, vue + 320, 0, vue + HAUTEUR_MONDE);
    voile.addColorStop(0, "rgba(226,238,246,0)");
    voile.addColorStop(1, "rgba(226,238,246,.6)");
    c.fillStyle = voile;
    c.fillRect(camera, vue + 320, largeur, 80);
  }

  if (partie.sommeil > 0) sommeil(c, image, camera, temps);

  // Enfoncé dans la boue : il reste ce temps pour sauter.
  if (partie.dansBoue) {
    boite(c, x - 20, y - 66, 40, 7, 3.5, "rgba(20,48,95,.55)");
    boite(c, x - 20, y - 66, Math.max(4, 40 * (1 - (y - BOUE) / NOYADE)), 7, 3.5, "#ffd04a");
  }

  if (parcours.brume) {
    const [debut, fin] = parcours.brume;
    const entree = Math.min(1, Math.max(0, Math.min(x - debut, fin - x) / 160 + 0.5));
    if (entree > 0) {
      const eclaire = partie.lampe > 0 ? Math.min(1, partie.lampe) * 110 : 0;
      const milieu = y - TAILLE.hauteur / 2;
      const teinte = parcours.decor === "colline" ? "14,20,52" : "58,70,84";
      const voile = c.createRadialGradient(x, milieu, 70 + eclaire, x, milieu, 210 + eclaire);
      voile.addColorStop(0, `rgba(${teinte},0)`);
      voile.addColorStop(1, `rgba(${teinte},${REGLES[niveau].brume * entree})`);
      c.fillStyle = voile;
      c.fillRect(camera, vue, largeur, HAUTEUR_MONDE);
    }
  }
  c.restore();
}
