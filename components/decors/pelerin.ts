import {
  BOUE, doutePresent, HAUTEUR_MONDE, NOYADE, type Parcours, type Partie, placeAppui, placeDoute, REGLES, TAILLE,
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
  /** Place du pèlerin et instant, lissés entre deux pas de calcul. */
  x: number;
  y: number;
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

/** Haut du ciel, bas du ciel, collines lointaines, collines proches, selon l'avancée : la ville en feu, le bourbier, puis la lumière. */
const HEURES: readonly { a: number; couleurs: readonly [Couleur, Couleur, Couleur, Couleur] }[] = [
  { a: 0, couleurs: [[74, 44, 82], [240, 132, 92], [122, 66, 92], [92, 54, 74]] },
  { a: 0.2, couleurs: [[96, 128, 170], [248, 214, 170], [126, 152, 158], [98, 134, 118]] },
  { a: 0.36, couleurs: [[92, 118, 128], [196, 206, 168], [112, 136, 126], [82, 108, 92]] },
  { a: 0.84, couleurs: [[78, 98, 122], [190, 196, 176], [104, 124, 130], [76, 100, 96]] },
  { a: 1, couleurs: [[92, 172, 226], [255, 236, 172], [146, 196, 178], [104, 170, 124]] },
];

function couleursDuJour(part: number) {
  const suivante = Math.max(1, HEURES.findIndex((h) => h.a >= part));
  const [avant, apres] = [HEURES[suivante - 1], HEURES[suivante]];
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

function dessinerSol(c: Contexte, x: number, y: number, largeur: number, ville: boolean) {
  boite(c, x, y, largeur, HAUTEUR_MONDE - y + 20, [10, 10, 0, 0], ville ? "#6e4a4c" : "#8a5f3a");
  boite(c, x, y, largeur, 16, [10, 10, 6, 6], ville ? "#9b6a60" : "#5cae74");
  if (ville) return;
  for (let i = x + 16; i < x + largeur - 10; i += 38) {
    trait(c, [i, y + 1, i - 4, y - 6], 2.5, "#479a61");
    trait(c, [i + 3, y + 1, i + 6, y - 8], 2.5, "#479a61");
    rond(c, i + 12, y + 34 + 22 * hasard(i), 4, "#77502f");
  }
}

function pierre(c: Contexte, x: number, y: number, largeur: number) {
  boite(c, x + 5, y + 6, largeur - 10, HAUTEUR_MONDE - y, 10, "#8a90a3");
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

/** Évangéliste montre la lumière, Secourable tend la main. */
function guide(c: Contexte, x: number, sol: number, sens: number, robe: string, ombre: string, barbe: string, bras: number) {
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
  c.fillStyle = barbe;
  c.beginPath();
  c.arc(-1, -48, 10, Math.PI * 0.95, Math.PI * 1.85);
  c.quadraticCurveTo(-2, -52, -4, -44);
  c.fill();
  c.beginPath();
  c.moveTo(-3, -43);
  c.quadraticCurveTo(3, -30, 9, -43);
  c.fill();
  rond(c, 4, -48, 1.4, "#22163a");
  trait(c, [4, -32, 22, -32 + bras], 6, ombre);
  rond(c, 25, -32 + bras, 3.6, "#c98f62");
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
  c.scale(p.sens, 1);
  // Jambes
  trait(c, [-2, -13, -2 - pas * 7, -2], 6, "#5b3a22");
  trait(c, [3, -13, 3 + pas * 7, -2], 6, "#74492a");
  c.translate(0, -rebond);
  // Le fardeau, attaché par une corde
  c.save();
  c.translate(-13, -27);
  c.rotate(-0.1 + pas * 0.05);
  boite(c, -14, -17, 25, 31, [13, 10, 10, 12], "#8c8272");
  boite(c, -11, -14, 9, 20, 5, "#a2988a");
  boite(c, -6, -22, 9, 8, 3, "#6f6658");
  trait(c, [-14, -3, 11, -5], 2.4, "#574f43");
  trait(c, [-3, -16, -2, 13], 2.4, "#574f43");
  c.restore();
  // Tunique rapiécée
  c.fillStyle = "#c4683a";
  c.beginPath();
  c.moveTo(-9, -10);
  c.lineTo(-7, -29);
  c.quadraticCurveTo(1, -34, 8, -29);
  c.lineTo(10, -10);
  c.fill();
  boite(c, -1, -20, 7, 6, 1, "#e0955c");
  trait(c, [-5, -29, 5, -18], 2.6, "#574f43");
  // Tête
  rond(c, 3, -36, 8.6, "#a86f45");
  c.fillStyle = "#2e1c14";
  c.beginPath();
  c.arc(2, -38, 9.2, Math.PI * 0.92, Math.PI * 1.98);
  c.quadraticCurveTo(4, -42, -2, -35);
  c.fill();
  rond(c, 7.5, -36, 1.5, "#22163a");
  trait(c, [6, -32, 9, -32.5], 1.4, "#6b3f24");
  // Le livre dans la main
  trait(c, [3, -26, 11, -20 + pas * 2], 5, "#a9552c");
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

/** Bord gauche de l'image : le pèlerin est un peu à gauche, pour voir venir. */
export const cadrer = (x: number, largeur: number, fin: number) => Math.max(0, Math.min(fin - largeur, x - largeur * 0.36));

export function dessiner(c: Contexte, vue: Vue) {
  const { parcours, partie, niveau, x, y, largeur, calme } = vue;
  const temps = calme ? 0 : vue.temps;
  const camera = cadrer(x, largeur, parcours.fin);
  const visible = (gauche: number, large: number) => gauche + large > camera - 40 && gauche < camera + largeur + 40;
  const solPorte = parcours.sols[parcours.sols.length - 1].y;
  const [haut, bas, loin, pres] = couleursDuJour(x / parcours.arrivee);

  const ciel = c.createLinearGradient(0, 0, 0, 310);
  ciel.addColorStop(0, haut);
  ciel.addColorStop(1, bas);
  c.fillStyle = ciel;
  c.fillRect(0, 0, largeur, HAUTEUR_MONDE);

  // La lumière de la porte se voit de loin et grandit en chemin.
  const part = x / parcours.arrivee;
  const phare = Math.min(largeur * 0.86, parcours.arrivee - camera);
  halo(c, phare, 148, 50 + 110 * part, "255,240,176", 0.9);
  rond(c, phare, 148, 4 + 5 * part, "#fffbe6");

  collines(c, camera * 0.15, largeur, 232, 22, 150, loin);
  collines(c, camera * 0.4, largeur, 272, 18, 110, pres);

  c.save();
  c.translate(-camera, 0);
  if (camera < 620) ville(c, temps);

  const dansLeSol = (place: number) => parcours.sols.some((sol) => place > sol.x - 30 && place < sol.x + sol.largeur + 10);
  for (let i = Math.floor((camera - 60) / 150); i * 150 < camera + largeur + 60; i++) {
    const place = i * 150 + 90 * hasard(i);
    if (place < 1500 || dansLeSol(place)) continue;
    if (hasard(i + 50) > 0.45) arbreMort(c, place, 0.8 + 0.5 * hasard(i + 9));
    else roseaux(c, place, Math.sin(temps * 1.4 + i));
  }

  if (visible(parcours.arrivee - 240, 500)) porteEtroite(c, parcours.arrivee + 14, solPorte, temps);

  parcours.appuis.forEach((appui, i) => {
    const ici = placeAppui(appui, partie.enfonces[i], vue.temps, niveau);
    if (!visible(ici.x, appui.largeur)) return;
    ({ pierre, touffe, tronc })[appui.genre](c, ici.x, ici.y, appui.largeur);
  });

  parcours.rencontres.forEach(({ qui, x: place, y: sol = 300 }) => {
    if (!visible(place - 40, 80)) return;
    if (qui === "evangeliste") guide(c, place, sol, 1, "#f3ead8", "#cdbb95", "#f7f4ee", -12);
    else if (qui === "secourable") guide(c, place, sol, -1, "#3f86d4", "#2a5f9e", "#4b2e1c", 4);
    else if (vue.agneau) c.drawImage(vue.agneau, place + 18, sol - 54, 41, 55);
  });

  parcours.lumieres.forEach((l, i) => { if (!partie.lumieres[i] && visible(l.x, 0)) lumiere(c, l.x, l.y, temps); });
  parcours.rouleaux.forEach((r, i) => { if (!partie.rouleaux[i] && visible(r.x, 0)) rouleau(c, r.x, r.y, temps); });

  if (partie.lampe > 0) halo(c, x, y - 22, 92, "255,226,130", Math.min(0.75, partie.lampe / 2));
  if (partie.secours > 0) guide(c, x + 34, y, -1, "#3f86d4", "#2a5f9e", "#4b2e1c", 6);
  chretien(c, vue);

  // La boue passe devant : ce qui s'enfonce disparaît.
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

  parcours.sols.forEach((sol) => { if (visible(sol.x, sol.largeur)) dessinerSol(c, sol.x, sol.y, sol.largeur, sol.x < 0); });
  parcours.doutes.forEach((d, i) => {
    if (partie.dissipes[i] || !doutePresent(d, niveau)) return;
    const ici = placeDoute(d, vue.temps, niveau);
    if (visible(ici.x, 0)) doute(c, ici.x, d.y, ici.sens, temps);
  });
  vue.effets.forEach((effet) => dessinerEffet(c, effet, vue.temps));

  // Enfoncé dans la boue : il reste ce temps pour sauter.
  if (partie.dansBoue) {
    boite(c, x - 20, y - 66, 40, 7, 3.5, "rgba(20,48,95,.55)");
    boite(c, x - 20, y - 66, Math.max(4, 40 * (1 - (y - BOUE) / NOYADE)), 7, 3.5, "#ffd04a");
  }

  const [debut, fin] = parcours.brume;
  const entree = Math.min(1, Math.max(0, Math.min(x - debut, fin - x) / 160 + 0.5));
  if (entree > 0) {
    const eclaire = partie.lampe > 0 ? Math.min(1, partie.lampe) * 110 : 0;
    const milieu = y - TAILLE.hauteur / 2;
    const voile = c.createRadialGradient(x, milieu, 70 + eclaire, x, milieu, 210 + eclaire);
    voile.addColorStop(0, "rgba(58,70,84,0)");
    voile.addColorStop(1, `rgba(58,70,84,${REGLES[niveau].brume * entree})`);
    c.fillStyle = voile;
    c.fillRect(camera, 0, largeur, HAUTEUR_MONDE);
  }
  c.restore();
}
