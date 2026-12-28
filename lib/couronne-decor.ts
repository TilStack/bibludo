import {
  BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4, Quaternion, SphereGeometry,
  TorusGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BAS_COTE, type Course, MAILLE, REGLES, surRoute } from "./couronne.ts";

/** Les dessins de la course, assemblés avec des formes simples. Un mètre vaut une unité ; l'avant est vers les z négatifs. */

type Trio = readonly [number, number, number];

/** Assemble des formes colorées en une seule, pour ménager les petits téléphones. */
class Assemblage {
  private pieces: BufferGeometry[] = [];

  forme(geometrie: BufferGeometry, couleur: string, position: Trio, tourner: Trio = [0, 0, 0], taille: Trio = [1, 1, 1]) {
    const piece = geometrie.index ? geometrie.toNonIndexed() : geometrie;
    piece.deleteAttribute("uv");
    piece.applyMatrix4(new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...tourner)), new Vector3(...taille)));
    const teinte = new Color(couleur);
    const nombre = piece.getAttribute("position").count;
    piece.setAttribute("color", new BufferAttribute(new Float32Array(Array.from({ length: nombre }, () => teinte.toArray()).flat()), 3));
    this.pieces.push(piece);
    return this;
  }
  boite(taille: Trio, couleur: string, position: Trio, tourner?: Trio) { return this.forme(new BoxGeometry(...taille), couleur, position, tourner); }
  boule(rayon: number, couleur: string, position: Trio, taille?: Trio) { return this.forme(new IcosahedronGeometry(rayon, 1), couleur, position, undefined, taille); }
  tube(haut: number, bas: number, hauteur: number, couleur: string, position: Trio, tourner?: Trio, cotes = 8) {
    return this.forme(new CylinderGeometry(haut, bas, hauteur, cotes), couleur, position, tourner);
  }
  cone(rayon: number, hauteur: number, couleur: string, position: Trio, tourner?: Trio, cotes = 7) {
    return this.forme(new ConeGeometry(rayon, hauteur, cotes), couleur, position, tourner);
  }
  assembler() { return mergeGeometries(this.pieces); }
}

const OR = "#f7c33b";
const BOIS = "#a9713f";
const PIERRE = "#e9dcc3";

/** Le char, sans ses roues. */
export const caisse = () => new Assemblage()
  .boite([1.5, 0.22, 2.5], BOIS, [0, 0.62, 0])
  .boite([1.3, 0.16, 0.9], "#8f5c30", [0, 0.58, -1.5])
  .boite([0.14, 0.6, 2.3], "#e5432a", [-0.75, 0.95, 0.1])
  .boite([0.14, 0.6, 2.3], "#e5432a", [0.75, 0.95, 0.1])
  .boite([1.6, 0.75, 0.16], "#e5432a", [0, 1, -1])
  .boite([1.64, 0.14, 0.2], OR, [0, 1.42, -1])
  .boite([0.18, 0.12, 2.3], OR, [-0.75, 1.3, 0.1])
  .boite([0.18, 0.12, 2.3], OR, [0.75, 1.3, 0.1])
  .boule(0.17, OR, [0, 1.08, -1.12])
  .assembler();

export const roue = () => new Assemblage()
  .forme(new TorusGeometry(0.42, 0.1, 6, 14), "#6b4423", [0, 0, 0], [0, Math.PI / 2, 0])
  .boite([0.1, 0.8, 0.12], OR, [0, 0, 0]).boite([0.1, 0.12, 0.8], OR, [0, 0, 0])
  .boule(0.15, OR, [0, 0, 0])
  .assembler();

/** L'agneau de Bibludo : laine crème, tête brune, foulard rouge. Assis, il regarde devant lui. */
export const agneau = () => {
  const a = new Assemblage();
  const laine = "#fff2d9";
  a.boule(0.62, laine, [0, 1.45, 0.05], [1, 1.05, 1]);
  for (const [x, y, z] of [[-0.42, 1.35, 0.25], [0.42, 1.35, 0.25], [0, 1.3, 0.5], [-0.35, 1.75, 0.15], [0.35, 1.75, 0.15], [0, 1.8, 0.4]] as const) a.boule(0.32, laine, [x, y, z]);
  a.tube(0.42, 0.5, 0.24, "#d23a22", [0, 1.98, -0.08]);
  a.boite([0.3, 0.42, 0.08], "#b52f1a", [0.18, 1.78, 0.52], [0.35, 0, 0.2]);
  a.boule(0.44, "#9a6238", [0, 2.35, -0.22], [0.95, 1, 1.1]);
  a.boule(0.24, "#c48a5a", [0, 2.24, -0.62]);
  for (const cote of [-1, 1]) {
    a.boule(0.22, "#9a6238", [cote * 0.52, 2.4, -0.05], [1.35, 0.55, 0.7]);
    a.boule(0.08, "#2a1a10", [cote * 0.2, 2.45, -0.62]);
    a.tube(0.1, 0.12, 0.6, "#9a6238", [cote * 0.34, 1.55, -0.6], [-1, 0, 0]);
  }
  for (const [x, z] of [[-0.22, 0], [0.22, 0], [0, -0.2], [0, 0.14]] as const) a.boule(0.24, laine, [x, 2.72, z]);
  return a.assembler();
};

export const couronne = () => {
  const a = new Assemblage().forme(new CylinderGeometry(0.42, 0.38, 0.24, 12, 1, true), OR, [0, 0, 0]).forme(new CylinderGeometry(0.38, 0.35, 0.24, 12, 1, true), "#d99a1c", [0, 0, 0]);
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3;
    a.cone(0.13, 0.3, OR, [Math.cos(angle) * 0.39, 0.25, Math.sin(angle) * 0.39], [0, -angle, 0], 4);
    a.boule(0.07, i % 2 ? "#e23b2e" : "#3f86d4", [Math.cos(angle) * 0.42, 0, Math.sin(angle) * 0.42]);
  }
  return a.assembler();
};

/** Un sac noué : le même sur la route et sur le char. */
export const fardeau = () => new Assemblage()
  .boule(0.8, "#7a5a78", [0, 0.68, 0], [1, 0.85, 0.95])
  .boule(0.45, "#6b4c6a", [0.42, 0.4, 0.3])
  .tube(0.34, 0.16, 0.42, "#8d6b8a", [0, 1.5, 0])
  .tube(0.23, 0.23, 0.14, "#e8c48a", [0, 1.3, 0])
  .assembler();

export const rocher = () => new Assemblage()
  .boule(1.05, "#9a94a6", [0, 0.5, 0], [1, 0.85, 0.9])
  .boule(0.6, "#857f92", [0.75, 0.3, 0.35]).boule(0.5, "#b1abbd", [-0.7, 0.28, 0.4])
  .assembler();

export const lumiere = () => new Assemblage()
  .forme(new SphereGeometry(0.52, 8, 6), "#ffd84a", [0, 0, 0]).cone(0.5, 0.75, "#ffd84a", [0, 0.6, 0], undefined, 8)
  .forme(new SphereGeometry(0.22, 6, 5), "#fff8d8", [0, -0.05, 0.36])
  .assembler();

export const croix = () => new Assemblage()
  .boite([0.55, 6, 0.55], "#8a5a30", [0, 3, 0]).boite([3.4, 0.55, 0.55], "#8a5a30", [0, 4.3, 0])
  .boule(1.1, "#8fbf6a", [0, 0.1, 0], [1.6, 0.5, 1.3]).boule(0.25, "#ff8fab", [0.9, 0.6, 0.6]).boule(0.25, "#ffffff", [-0.9, 0.5, 0.8]).boule(0.22, OR, [0.2, 0.7, 1])
  .assembler();

/** Le passage étroit, centré sur `x = 0`. */
export const PASSAGE_ETROIT = 1.9;
export const porteEtroite = () => {
  const a = new Assemblage();
  for (const cote of [-1, 1]) {
    a.boite([0.7, 4, 0.9], PIERRE, [cote * (PASSAGE_ETROIT + 0.35), 2, 0]);
    a.boite([0.9, 0.35, 1.1], "#d8c6a4", [cote * (PASSAGE_ETROIT + 0.35), 0.18, 0]);
  }
  a.boite([PASSAGE_ETROIT * 2 + 1.8, 0.7, 1], PIERRE, [0, 4.3, 0]);
  a.boite([PASSAGE_ETROIT * 2 + 1.2, 0.3, 1.1], "#d8c6a4", [0, 4.8, 0]);
  a.boule(0.5, "#ffe27a", [0, 5.5, 0]);
  return a.assembler();
};

/** La porte large, brillante et tentante : de `x = 0` jusqu'à `largeur`. */
export const porteLarge = (largeur: number) => {
  const a = new Assemblage();
  a.boite([0.6, 5.4, 0.8], "#7b3f96", [largeur - 0.3, 2.7, 0]);
  a.boite([largeur, 1.1, 0.9], "#8f4bad", [largeur / 2, 5.6, 0]);
  a.boite([largeur, 0.22, 1], OR, [largeur / 2, 5, 0]);
  a.boite([largeur, 0.22, 1], OR, [largeur / 2, 6.2, 0]);
  const fanions = Math.floor(largeur / 1.1);
  for (let i = 0; i < fanions; i++) {
    a.cone(0.42, 0.9, ["#ff5fa2", "#ffd84a", "#4fd0e0"][i % 3], [((i + 0.5) * largeur) / fanions, 4.45, 0], [Math.PI, 0, 0], 3);
    a.boule(0.2, i % 2 ? "#4fd0e0" : "#ff5fa2", [((i + 0.5) * largeur) / fanions, 5.6, 0.45]);
  }
  a.boule(0.55, OR, [largeur - 0.3, 6.9, 0]);
  return a.assembler();
};

const palmier = () => {
  const a = new Assemblage().tube(0.22, 0.38, 3, "#b07a45", [0, 1.5, 0], [0, 0, 0.08]).tube(0.18, 0.24, 2.6, "#b98650", [-0.28, 4, 0], [0, 0, 0.1]);
  for (let i = 0; i < 7; i++) {
    const angle = (i * 2 * Math.PI) / 7;
    a.forme(new ConeGeometry(0.5, 3, 4), i % 2 ? "#4f9d57" : "#69b765", [-0.4 + Math.cos(angle) * 1.3, 5.1, Math.sin(angle) * 1.3], [0, -angle, -Math.PI / 2 - 0.35], [0.3, 1, 1]);
  }
  return a.boule(0.2, "#8a5a30", [-0.2, 4.95, 0.2]).boule(0.2, "#8a5a30", [-0.6, 4.95, -0.1]).assembler();
};
const dune = () => new Assemblage().boule(4, "#eec27e", [0, -0.9, 0], [1.6, 0.6, 1.1]).assembler();
const caillou = () => new Assemblage().boule(1.4, "#d9a56b", [0, 0.5, 0], [1.1, 0.9, 1]).boule(0.8, "#c8925a", [1.2, 0.2, 0.5]).assembler();
const tente = () => new Assemblage()
  .forme(new ConeGeometry(2.6, 2.9, 4), "#f6e3c0", [0, 1.45, 0], [0, Math.PI / 4, 0]).forme(new ConeGeometry(2.7, 0.6, 4), "#d23a22", [0, 0.3, 0], [0, Math.PI / 4, 0])
  .boite([0.9, 1.5, 0.2], "#7c5232", [0, 0.75, 1.62], [-0.55, 0, 0]).tube(0.06, 0.06, 0.9, BOIS, [0, 3.1, 0])
  .assembler();
const arbre = () => new Assemblage()
  .tube(0.28, 0.4, 2, "#96653a", [0, 1, 0]).boule(1.6, "#5dae5b", [0, 3.1, 0]).boule(1.1, "#74c266", [0.9, 3.9, 0.3]).boule(1, "#4d9c52", [-0.9, 3.5, -0.2])
  .boule(0.2, "#e5533d", [0.7, 3.2, 1.3]).boule(0.2, "#e5533d", [-0.6, 3.4, 1.2]).boule(0.2, "#e5533d", [0.1, 2.5, 1.5])
  .assembler();
const buisson = () => new Assemblage().boule(0.8, "#69b765", [0, 0.4, 0]).boule(0.6, "#7fcb70", [0.7, 0.3, 0.2]).boule(0.16, "#ff8fab", [0.2, 1, 0.5]).boule(0.16, "#ffffff", [-0.4, 0.8, 0.6]).boule(0.16, "#ffd84a", [0.8, 0.8, 0.5]).assembler();
const brebis = () => new Assemblage()
  .boule(0.8, "#ffffff", [0, 1, 0], [1.25, 0.95, 0.95]).boule(0.36, "#5a4636", [1.05, 1.3, 0]).boule(0.3, "#ffffff", [0.95, 1.6, 0])
  .tube(0.09, 0.09, 0.6, "#5a4636", [0.5, 0.3, 0.3]).tube(0.09, 0.09, 0.6, "#5a4636", [-0.5, 0.3, 0.3]).tube(0.09, 0.09, 0.6, "#5a4636", [0.5, 0.3, -0.3]).tube(0.09, 0.09, 0.6, "#5a4636", [-0.5, 0.3, -0.3])
  .assembler();
const nuage = () => new Assemblage().boule(2.4, "#ffffff", [0, 0.8, 0], [1.2, 0.8, 1]).boule(1.8, "#fff4e2", [2.4, 0.4, 0.3]).boule(1.7, "#fdf0ff", [-2.3, 0.4, 0.2]).boule(1.3, "#ffffff", [0.8, 1.9, 0]).assembler();
const colonne = () => new Assemblage()
  .tube(0.5, 0.6, 4.4, "#fffaf0", [0, 2.2, 0], undefined, 10).boite([1.6, 0.4, 1.6], OR, [0, 0.2, 0]).boite([1.5, 0.4, 1.5], OR, [0, 4.5, 0]).boule(0.55, "#ffe27a", [0, 5.3, 0])
  .assembler();
const arbreDeVie = () => new Assemblage()
  .tube(0.25, 0.36, 2, "#d8a657", [0, 1, 0]).boule(1.6, "#a6e07e", [0, 3, 0]).boule(1.1, "#c2ee97", [0.9, 3.8, 0.2]).boule(1, "#93d673", [-0.9, 3.4, 0])
  .boule(0.24, OR, [0.7, 3.1, 1.3]).boule(0.24, OR, [-0.6, 3.3, 1.2]).boule(0.24, OR, [0.1, 2.3, 1.4])
  .assembler();

/** Ce qui borde la route. `de` et `a` : la part du parcours où on le trouve ; `ecart` : mètres au-delà du bord. */
export const BORDS: readonly { forme: () => BufferGeometry; nombre: number; de: number; a: number; ecart: readonly [number, number]; taille: readonly [number, number] }[] = [
  { forme: palmier, nombre: 60, de: 0, a: 0.36, ecart: [2, 45], taille: [0.8, 1.35] },
  { forme: dune, nombre: 34, de: 0, a: 0.36, ecart: [24, 75], taille: [0.8, 1.8] },
  { forme: caillou, nombre: 44, de: 0, a: 0.4, ecart: [2, 50], taille: [0.4, 1.2] },
  { forme: tente, nombre: 12, de: 0.03, a: 0.34, ecart: [6, 30], taille: [0.9, 1.3] },
  { forme: arbre, nombre: 130, de: 0.33, a: 0.74, ecart: [3, 60], taille: [0.8, 1.7] },
  { forme: buisson, nombre: 90, de: 0.33, a: 0.76, ecart: [1, 40], taille: [0.6, 1.4] },
  { forme: brebis, nombre: 34, de: 0.36, a: 0.72, ecart: [2, 24], taille: [0.8, 1.1] },
  { forme: nuage, nombre: 110, de: 0.72, a: 1.02, ecart: [8, 80], taille: [0.8, 2.4] },
  { forme: colonne, nombre: 26, de: 0.76, a: 0.985, ecart: [1.5, 3], taille: [0.9, 1.1] },
  { forme: arbreDeVie, nombre: 36, de: 0.74, a: 0.99, ecart: [5, 26], taille: [0.8, 1.4] },
];

/** Les murs et les tours de la ville, avec l'ouverture au milieu. */
export const DEMI_PORTE = 5;
export const ville = () => {
  const a = new Assemblage();
  const mur = "#ffe9a8";
  for (const cote of [-1, 1]) {
    a.boite([46, 9, 3], mur, [cote * (DEMI_PORTE + 26), 4.5, 0]);
    for (let i = 0; i < 11; i++) a.boite([2, 1.4, 3.2], OR, [cote * (DEMI_PORTE + 5 + i * 4.2), 9.6, 0]);
    // Les fondations de pierres précieuses
    ["#4fb3a5", "#3f86d4", "#8f6fd0", "#e2647c", "#58b368", "#f99b3d"].forEach((couleur, i) => a.boite([6, 1.1, 3.4], couleur, [cote * (DEMI_PORTE + 8 + i * 7), 0.5, 0]));
    a.tube(3.2, 3.4, 15, "#fff3cc", [cote * (DEMI_PORTE + 3), 7.5, 0], undefined, 10).cone(4, 5.5, OR, [cote * (DEMI_PORTE + 3), 17.7, 0], undefined, 10).boule(0.6, "#ffffff", [cote * (DEMI_PORTE + 3), 20.8, 0]);
    for (const [x, haut, recul] of [[14, 20, -14], [26, 26, -26], [38, 17, -16], [6, 30, -40]] as const) {
      a.tube(2.6, 2.8, haut, "#fff6dc", [cote * (DEMI_PORTE + x), haut / 2, recul], undefined, 8).cone(3.4, 5, recul < -20 ? "#ffd866" : OR, [cote * (DEMI_PORTE + x), haut + 2.5, recul], undefined, 8);
    }
  }
  a.boite([DEMI_PORTE * 2 + 2, 2.4, 3], "#fff3cc", [0, 11, 0]).boite([DEMI_PORTE * 2 + 2, 0.7, 3.4], OR, [0, 12.5, 0]).boule(1.3, "#fffbe6", [0, 14.2, 0]);
  return a.assembler();
};

/** Un battant de perle ; la charnière est sur `x = 0`, et il s'étend du côté indiqué. */
export const battant = (cote: number) => new Assemblage()
  .boite([DEMI_PORTE, 9.8, 0.6], "#fdf4ff", [(cote * DEMI_PORTE) / 2, 4.9, 0])
  .boite([DEMI_PORTE - 1.2, 3.6, 0.8], "#ead9f7", [(cote * DEMI_PORTE) / 2, 2.6, 0]).boite([DEMI_PORTE - 1.2, 3.6, 0.8], "#ead9f7", [(cote * DEMI_PORTE) / 2, 7, 0])
  .boule(0.35, OR, [cote * (DEMI_PORTE - 0.5), 4.8, 0.5])
  .assembler();

/** Une couleur le long du parcours : sable, pré, puis lumière. */
function degrade(couleurs: readonly (readonly [number, string])[]) {
  const etapes = couleurs.map(([part, couleur]) => [part, new Color(couleur)] as const);
  return (part: number, cible = new Color()) => {
    const i = Math.max(1, etapes.findIndex(([fin]) => fin >= part));
    const [[a, de], [b, vers]] = part >= etapes[etapes.length - 1][0] ? [etapes[etapes.length - 1], etapes[etapes.length - 1]] : [etapes[i - 1], etapes[i]];
    return cible.lerpColors(de, vers, b > a ? Math.min(1, Math.max(0, (part - a) / (b - a))) : 0);
  };
}
export const teinteCiel = degrade([[0, "#fff1d2"], [0.28, "#fff1d2"], [0.42, "#d9f1fb"], [0.66, "#d9f1fb"], [0.82, "#fff3dc"], [1, "#fff0c4"]]);
export const teinteZenith = degrade([[0, "#5bb8f0"], [0.28, "#5bb8f0"], [0.42, "#45a6ea"], [0.66, "#45a6ea"], [0.82, "#7fb4f2"], [1, "#8cc0f5"]]);
const teinteSol = degrade([[0, "#f3cf92"], [0.3, "#efc986"], [0.4, "#a9d57c"], [0.68, "#93cc72"], [0.8, "#fdeedd"], [1, "#fff6e4"]]);
const teinteRoute = degrade([[0, "#d79f60"], [0.32, "#d39a5c"], [0.42, "#cfa06a"], [0.7, "#d3a56c"], [0.8, "#f6d27a"], [1, "#fbd866"]]);
const teinteBord = degrade([[0, "#fff0cf"], [0.32, "#fff0cf"], [0.42, "#fffdf2"], [0.7, "#fffdf2"], [0.8, "#e9ac2e"], [1, "#e9ac2e"]]);

function surface(positions: number[], couleurs: number[], index: number[]) {
  const geometrie = new BufferGeometry();
  geometrie.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometrie.setAttribute("color", new BufferAttribute(new Float32Array(couleurs), 3));
  geometrie.setIndex(index);
  geometrie.computeVertexNormals();
  return geometrie;
}

/** La route : un ruban, avec un bord clair et une ligne d'arrivée en damier dessinée à part. */
export function ruban(course: Course) {
  const { demiLargeur } = REGLES[course.niveau];
  const [positions, couleurs, index]: [number[], number[], number[]] = [[], [], []];
  // Chaque bande a ses propres points, pour des couleurs franches.
  const bandes = [[-demiLargeur - 0.7, -demiLargeur, true], [-demiLargeur, 0, false], [0, demiLargeur, false], [demiLargeur, demiLargeur + 0.7, true]] as const;
  course.route.forEach(({ x, y, z, cap }, i) => {
    const part = (i * MAILLE) / course.longueur;
    for (const [gauche, droite, bord] of bandes) {
      const teinte = bord ? teinteBord(part) : teinteRoute(part);
      // De légères traverses donnent la vitesse à lire.
      if (Math.floor(i / 4) % 2 === 0) teinte.multiplyScalar(bord ? 0.86 : 0.965);
      for (const d of [gauche, droite]) {
        positions.push(x + Math.cos(cap) * d, y + 0.05, z + Math.sin(cap) * d);
        couleurs.push(...teinte.toArray());
      }
    }
    if (i === 0) return;
    for (let b = 0; b < bandes.length; b++) {
      const [a, avant] = [i * 8 + b * 2, (i - 1) * 8 + b * 2];
      index.push(avant, avant + 1, a, a, avant + 1, a + 1);
    }
  });
  return surface(positions, couleurs, index);
}

const LARGEUR_SOL = 115;
const CASE = 5;

/** Le sol autour de la route : il en suit les montées, puis ondule au loin. */
export function terrain(course: Course) {
  const plat = REGLES[course.niveau].demiLargeur + BAS_COTE;
  const [positions, couleurs, index]: [number[], number[], number[]] = [[], [], []];
  // Pour chaque coin de case, le point de la route le plus proche.
  const proches = new Map<string, { i: number; distance: number }>();
  course.route.forEach(({ x, z }, i) => {
    if (i % 4 !== 0) return;
    const [cx, cz, portee] = [Math.round(x / CASE), Math.round(z / CASE), LARGEUR_SOL / CASE];
    for (let a = -portee; a <= portee; a++) {
      for (let b = -portee; b <= portee; b++) {
        const distance = Math.hypot((cx + a) * CASE - x, (cz + b) * CASE - z);
        const cle = `${cx + a},${cz + b}`;
        if (distance < LARGEUR_SOL && distance < (proches.get(cle)?.distance ?? Infinity)) proches.set(cle, { i, distance });
      }
    }
  });
  const rangs = new Map<string, number>();
  for (const [cle, { i }] of proches) {
    const [x, z] = cle.split(",").map((n) => Number(n) * CASE);
    // On affine : la hauteur juste au bord de la route doit être celle de la route.
    let [mieux, distance] = [i, Infinity];
    for (let j = Math.max(0, i - 4); j <= Math.min(course.route.length - 1, i + 4); j++) {
      const ecart = Math.hypot(course.route[j].x - x, course.route[j].z - z);
      if (ecart < distance) [mieux, distance] = [j, ecart];
    }
    const part = (mieux * MAILLE) / course.longueur;
    const loin = Math.max(0, distance - plat - 3);
    const vague = Math.sin(x * 0.07 + z * 0.03) + Math.sin(z * 0.09 - x * 0.04);
    // Dans les hauteurs, le sol se perd dans les nuages.
    const relief = part < 0.74 ? Math.min(1, loin / 30) * (2 + 2.2 * vague) + loin * 0.05 : -loin * 0.16;
    rangs.set(cle, positions.length / 3);
    positions.push(x, course.route[mieux].y - 0.35 + relief, z);
    couleurs.push(...teinteSol(part).multiplyScalar(0.97 + 0.03 * Math.sin(x * 1.7 + z * 2.3)).toArray());
  }
  for (const [cle, a] of rangs) {
    const [x, z] = cle.split(",").map(Number);
    const [b, c, d] = [`${x + 1},${z}`, `${x},${z + 1}`, `${x + 1},${z + 1}`].map((voisin) => rangs.get(voisin));
    if (b === undefined || c === undefined || d === undefined) continue;
    index.push(a, c, b, b, c, d);
  }
  return surface(positions, couleurs, index);
}

/** Place dans le monde un point donné par rapport à la route. */
export function placer(course: Course, s: number, d: number, hauteur = 0) {
  const { x, y, z, cap } = surRoute(course, s);
  return { position: new Vector3(x + Math.cos(cap) * d, y + hauteur, z + Math.sin(cap) * d), cap };
}
