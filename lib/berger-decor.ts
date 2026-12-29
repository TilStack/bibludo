import { BufferAttribute, BufferGeometry, Color, type InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { CASE, type GenreBete, type IdZone, lireCase, RAYON_BERGERIE, type Zone } from "./berger.ts";
import { Atelier } from "./maison-formes.ts";

/** Les dessins de « David, le petit berger ». Les personnages regardent vers les z positifs. */

/* --- Les personnages --- */

const PEAU = "#b9794c";
const CHEVEUX = "#3f2618";
const TUNIQUE = "#3f86d4";
const CUIR = "#8a5a30";

/** Sans ses bras ni ses jambes, qui bougent. */
export const david = () => new Atelier()
  .cylindre(0.25, 0.42, 0.72, TUNIQUE, [0, 0.42, 0], {}, 9)
  .cylindre(0.43, 0.45, 0.1, "#ffd04a", [0, 0.4, 0], {}, 9)
  .cylindre(0.33, 0.35, 0.1, CUIR, [0, 0.72, 0], {}, 9)
  .boite(0.26, 0.28, 0.16, CUIR, [-0.36, 0.5, 0.08], { tourne: [0, 0, -8] })
  .trait([-0.36, 0.76, 0.12], [0.2, 1.12, 0.2], 0.07, CUIR)
  .boule(0.36, PEAU, [0, 1.42, 0.02], { echelle: [1, 1, 0.95] }, 2)
  .boule(0.38, CHEVEUX, [0, 1.54, -0.09], { echelle: [1.04, 0.9, 1] })
  .boule(0.17, CHEVEUX, [0.17, 1.72, 0.18]).boule(0.17, CHEVEUX, [-0.12, 1.75, 0.2]).boule(0.16, CHEVEUX, [-0.33, 1.52, 0.1]).boule(0.16, CHEVEUX, [0.34, 1.5, 0.08])
  .cylindre(0.385, 0.385, 0.09, "#e5432a", [0, 1.52, 0], { tourne: [8, 0, 0] }, 12)
  .boite(0.1, 0.3, 0.05, "#e5432a", [0.14, 1.3, -0.44], { tourne: [-20, 0, 12] })
  .boule(0.052, "#24140c", [-0.13, 1.41, 0.345]).boule(0.052, "#24140c", [0.13, 1.41, 0.345])
  .boule(0.05, "#a4663c", [0, 1.33, 0.38])
  .trait([-0.09, 1.25, 0.335], [0, 1.215, 0.345], 0.03, "#7a3a26").trait([0, 1.215, 0.345], [0.09, 1.25, 0.335], 0.03, "#7a3a26")
  .assembler();

/** L'articulation est en `y = 0`. */
export const jambe = () => new Atelier().cylindre(0.1, 0.09, 0.4, PEAU, [0, -0.4, 0], {}, 7).boite(0.19, 0.1, 0.3, CUIR, [0, -0.45, 0.05]).assembler();
export const bras = () => new Atelier().cylindre(0.11, 0.13, 0.26, TUNIQUE, [0, -0.24, 0], {}, 7).cylindre(0.08, 0.07, 0.26, PEAU, [0, -0.46, 0], {}, 7).boule(0.1, PEAU, [0, -0.5, 0]).assembler();
/** La houlette, tenue au bout du bras. */
export const houlette = () => {
  const a = new Atelier().cylindre(0.04, 0.05, 1.75, "#a9713f", [0, -0.6, 0], {}, 6);
  for (let i = 0; i < 6; i++) {
    const [de, vers] = [i, i + 1].map((n) => (n * Math.PI) / 5);
    a.trait([0, 1.15 + Math.sin(de) * 0.2, 0.2 - Math.cos(de) * 0.2], [0, 1.15 + Math.sin(vers) * 0.2, 0.2 - Math.cos(vers) * 0.2], 0.08, "#a9713f");
  }
  return a.assembler();
};
export const fronde = () => new Atelier().trait([0, 0, 0], [0, -0.62, 0.05], 0.035, CUIR).trait([0.05, 0, 0], [0.07, -0.62, -0.05], 0.035, CUIR).boite(0.2, 0.1, 0.16, "#6b4423", [0.03, -0.7, 0]).boule(0.09, "#d8d3e0", [0.03, -0.6, 0]).assembler();

interface Animal {
  corps: () => BufferGeometry;
  patte: () => BufferGeometry;
  /** Où s'attachent les pattes : côté, hauteur, avant, arrière. */
  pattes: readonly [number, number, number, number];
  /** Les yeux, qui brillent dans la vallée. */
  yeux: readonly [number, number, number];
}

const patte = (haut: number, rayon: number, couleur: string, bout: string) => () =>
  new Atelier().cylindre(rayon, rayon * 0.8, haut, couleur, [0, -haut, 0], {}, 6).boite(rayon * 2.1, 0.09, rayon * 2.6, bout, [0, -haut, rayon * 0.3]).assembler();

export const BREBIS: Animal = {
  pattes: [0.2, 0.36, 0.26, -0.26], patte: patte(0.36, 0.065, "#5a4636", "#3f3026"), yeux: [0.1, 0.86, 0.86],
  corps: () => {
    const a = new Atelier().boule(0.44, "#ffffff", [0, 0.62, 0], { echelle: [0.95, 0.9, 1.2] });
    for (const [x, y, z] of [[-0.27, 0.72, 0.26], [0.27, 0.72, 0.26], [-0.28, 0.7, -0.24], [0.28, 0.7, -0.24], [0, 0.94, 0.12], [0, 0.92, -0.24], [0, 0.66, -0.5]] as const) a.boule(0.22, "#fffaf0", [x, y, z]);
    a.boule(0.2, "#5a4636", [0, 0.84, 0.64], { echelle: [0.9, 1, 1.25] }).boule(0.17, "#ffffff", [0, 1.04, 0.52]);
    for (const cote of [-1, 1]) a.boule(0.1, "#5a4636", [cote * 0.24, 0.9, 0.56], { echelle: [1.5, 0.6, 0.7] }).boule(0.05, "#ffffff", [cote * 0.1, 0.9, 0.84]).boule(0.03, "#1c120c", [cote * 0.1, 0.9, 0.885]);
    return a.assembler();
  },
};

export const BETES: Record<GenreBete, Animal> = {
  loup: {
    pattes: [0.17, 0.46, 0.4, -0.42], patte: patte(0.46, 0.085, "#7b8296", "#5a6074"), yeux: [0.11, 1.05, 0.93],
    corps: () => {
      const a = new Atelier().boule(0.36, "#8d95aa", [0, 0.7, 0.24], { echelle: [0.95, 1, 1.3] }).boule(0.3, "#7b8296", [0, 0.68, -0.32], { echelle: [0.95, 0.95, 1.4] })
        .boule(0.24, "#c9cedb", [0, 0.6, 0.44]).boule(0.27, "#8d95aa", [0, 1, 0.72]).boite(0.2, 0.17, 0.36, "#c9cedb", [0, 0.83, 0.98]).boule(0.07, "#23202c", [0, 0.99, 1.17])
        .cone(0.13, 0.6, "#6c738a", [0, 0.6, -0.95], { tourne: [-118, 0, 0] }, 6);
      for (const cote of [-1, 1]) a.cone(0.1, 0.28, "#5a6074", [cote * 0.16, 1.17, 0.64], {}, 4).cone(0.035, 0.1, "#ffffff", [cote * 0.08, 0.74, 1.12], { tourne: [180, 0, 0] }, 4);
      return a.assembler();
    },
  },
  ours: {
    pattes: [0.36, 0.5, 0.5, -0.5], patte: patte(0.5, 0.19, "#6d4428", "#452a18"), yeux: [0.17, 1.38, 1.24],
    corps: () => {
      const a = new Atelier().boule(0.72, "#7d5030", [0, 0.95, -0.1], { echelle: [0.98, 0.92, 1.25] }).boule(0.55, "#8a5a36", [0, 1.15, 0.5])
        .boule(0.42, "#8a5a36", [0, 1.28, 0.92]).boule(0.22, "#c99b6b", [0, 1.14, 1.27]).boule(0.09, "#1f1410", [0, 1.24, 1.47]).boule(0.14, "#6d4428", [0, 0.95, -1.02]);
      for (const cote of [-1, 1]) a.boule(0.15, "#6d4428", [cote * 0.32, 1.63, 0.8]).boule(0.08, "#c99b6b", [cote * 0.32, 1.63, 0.9]);
      return a.assembler();
    },
  },
  lion: {
    pattes: [0.24, 0.52, 0.48, -0.5], patte: patte(0.52, 0.115, "#dba04e", "#c4873a"), yeux: [0.14, 1.28, 1.17],
    corps: () => {
      const a = new Atelier().boule(0.45, "#e6ad58", [0, 0.8, -0.1], { echelle: [0.9, 0.9, 1.5] });
      for (let i = 0; i < 10; i++) {
        const angle = (i * Math.PI) / 5;
        a.boule(0.25, i % 2 ? "#a4541f" : "#8d431a", [Math.cos(angle) * 0.42, 1.14 + Math.sin(angle) * 0.42, 0.66]);
      }
      a.boule(0.42, "#8d431a", [0, 1.02, 0.45]).boule(0.36, "#eeb964", [0, 1.18, 0.88]).boule(0.2, "#fbe3b4", [0, 1.04, 1.13]).boule(0.075, "#4a2014", [0, 1.14, 1.31])
        .trait([0, 0.85, -0.75], [0, 0.7, -1.25], 0.08, "#dba04e").trait([0, 0.7, -1.25], [0, 1.05, -1.55], 0.08, "#dba04e").boule(0.14, "#8d431a", [0, 1.1, -1.58]);
      for (const cote of [-1, 1]) a.boule(0.12, "#e6ad58", [cote * 0.3, 1.5, 0.78]);
      return a.assembler();
    },
  },
};

export const oeil = () => new Atelier().boule(0.055, "#ffd84a", [0, 0, 0]).boule(0.03, "#1c120c", [0, 0, 0.04]).assembler();
/** Au-dessus d'une bête qui va bondir. */
export const alerte = () => new Atelier().cone(0.16, 0.55, "#e5432a", [0, 0.24, 0], { tourne: [180, 0, 0] }, 6).boule(0.13, "#e5432a", [0, 0, 0]).assembler();
export const galet = () => new Atelier().boule(0.13, "#eceaf2", [0, 0, 0]).assembler();
export const tas = () => new Atelier()
  .boule(0.27, "#d8d3e0", [-0.2, 0.14, 0.1], { echelle: [1, 0.7, 1] }).boule(0.25, "#c2bccd", [0.24, 0.13, 0.12], { echelle: [1, 0.7, 1] }).boule(0.26, "#e6e2ec", [0.02, 0.13, -0.24], { echelle: [1, 0.7, 1] })
  .boule(0.22, "#f3f1f7", [0.02, 0.36, 0], { echelle: [1, 0.75, 1] }).boule(0.18, "#cdc7d8", [0.34, 0.1, -0.2], { echelle: [1, 0.7, 1] })
  .assembler();
/** Une flèche posée à plat, la pointe vers les z positifs. */
export const fleche = () => new Atelier().cone(0.34, 0.62, "#ffc629", [0, -0.31, 0], { tourne: [90, 0, 0] }, 3).assembler();

/* --- Le terrain --- */

const olivier = () => new Atelier()
  .cylindre(0.13, 0.22, 0.8, "#96653a", [0, 0, 0], {}, 7).boule(0.72, "#5dae5b", [0, 1.25, 0], { echelle: [1.1, 0.85, 1.1] }).boule(0.5, "#74c266", [0.42, 1.55, 0.12]).boule(0.46, "#4d9c52", [-0.45, 1.42, -0.1])
  .boule(0.09, "#e5533d", [0.35, 1.2, 0.68]).boule(0.09, "#e5533d", [-0.32, 1.35, 0.62]).boule(0.09, "#e5533d", [0.05, 0.95, 0.76])
  .assembler();
const rond = () => new Atelier().cylindre(0.14, 0.2, 0.7, "#8a5a30", [0, 0, 0], {}, 7).boule(0.8, "#69b765", [0, 1.25, 0]).boule(0.45, "#83cf74", [0.3, 1.7, 0.2]).assembler();
const buisson = () => new Atelier()
  .boule(0.66, "#69b765", [0, 0.36, 0], { echelle: [1.1, 0.9, 1] }).boule(0.45, "#7fcb70", [0.5, 0.3, 0.25]).boule(0.42, "#5dae5b", [-0.5, 0.3, 0.1])
  .boule(0.1, "#ff8fab", [0.2, 0.82, 0.4]).boule(0.1, "#ffffff", [-0.35, 0.72, 0.4]).boule(0.1, "#ffd84a", [0.6, 0.62, 0.5])
  .assembler();
const rocher = () => new Atelier().boule(0.78, "#b7b0c0", [0, 0.35, 0], { echelle: [1.1, 0.95, 1] }).boule(0.48, "#9a94a6", [0.55, 0.2, 0.35]).boule(0.4, "#cbc5d3", [-0.52, 0.18, 0.4]).assembler();
const palmier = () => {
  const a = new Atelier().cylindre(0.12, 0.2, 1.5, "#b07a45", [0, 0, 0], {}, 7);
  for (let i = 0; i < 7; i++) a.boule(0.62, i % 2 ? "#4f9d57" : "#69b765", [Math.cos(i * 0.9) * 0.55, 1.6, Math.sin(i * 0.9) * 0.55], { tourne: [0, -i * 51.4, -24], echelle: [1.1, 0.22, 0.4] });
  return a.boule(0.11, CUIR, [0.12, 1.45, 0.14]).boule(0.11, CUIR, [-0.12, 1.45, 0.1]).assembler();
};
const falaise = (couleur: string, sommet: string, hauteur: number) => () => new Atelier()
  .cylindre(1.12, 1.42, hauteur, couleur, [0, -0.1, 0], { tourne: [0, 45, 0] }, 4).cylindre(0.75, 1.13, 0.4, sommet, [0.05, hauteur - 0.12, 0], { tourne: [0, 38, 0] }, 5)
  .boule(0.42, couleur, [0.75, 0.15, 0.85]).assembler();
const aiguille = () => new Atelier().cylindre(1.12, 1.42, 1.2, "#5d5487", [0, -0.1, 0], { tourne: [0, 45, 0] }, 4).cone(0.95, 1.7, "#6d639a", [0, 1, 0], { tourne: [0, 20, 0] }, 5).assembler();
const arbreMort = () => new Atelier().boule(0.8, "#554c7c", [0, 0.1, 0], { echelle: [1.15, 0.6, 1.15] }).cylindre(0.08, 0.2, 1.5, "#3d3154", [0, 0.2, 0], {}, 6)
  .trait([0, 1.1, 0], [0.6, 1.75, 0.1], 0.1, "#3d3154").trait([0, 1.3, 0], [-0.5, 1.9, 0], 0.09, "#3d3154").trait([0.35, 1.5, 0.05], [0.3, 2, 0.2], 0.07, "#3d3154").assembler();
const muret = () => {
  const a = new Atelier().boite(1.98, 0.62, 1.98, "#d9c49c", [0, 0, 0]);
  for (const [x, z] of [[-0.62, 0.62], [0, 0.66], [0.62, 0.62], [-0.62, 0], [0.62, 0], [-0.62, -0.62], [0, -0.66], [0.62, -0.62], [0, 0]] as const) a.boite(0.58, 0.24, 0.58, (x + z) % 1 ? "#efdfbd" : "#e4d1a9", [x, 0.6, z], { tourne: [0, (x * 9 + z * 5) * 2, 0] });
  return a.assembler();
};
const touffe = () => new Atelier().cone(0.07, 0.3, "#5dae5b", [0, 0, 0], {}, 4).cone(0.06, 0.24, "#7fcb70", [0.12, 0, 0.05], { tourne: [0, 0, -14] }, 4).cone(0.06, 0.22, "#4d9c52", [-0.11, 0, 0.04], { tourne: [0, 0, 14] }, 4).assembler();
const fleur = () => new Atelier().cylindre(0.02, 0.02, 0.2, "#4d9c52", [0, 0, 0], {}, 4).boule(0.09, "#ffffff", [0, 0.24, 0]).boule(0.05, "#ffc629", [0, 0.31, 0]).boule(0.08, "#ff8fab", [0.3, 0.12, 0.16]).assembler();
const roseau = () => new Atelier().cylindre(0.025, 0.03, 0.9, "#5dae5b", [0, 0, 0], {}, 4).cylindre(0.055, 0.055, 0.26, "#8a5a30", [0, 0.8, 0], {}, 6).cylindre(0.02, 0.03, 0.7, "#69b765", [0.16, 0, 0.1], {}, 4).cylindre(0.05, 0.05, 0.22, "#8a5a30", [0.16, 0.6, 0.1], {}, 6).assembler();
const caillou = () => new Atelier().boule(0.14, "#8d83b8", [0, 0.05, 0], { echelle: [1.2, 0.7, 1] }).boule(0.09, "#7a70a5", [0.24, 0.04, 0.1]).assembler();
const planche = () => new Atelier()
  .boite(2, 0.12, 0.6, "#b98650", [0, 0, -0.66]).boite(2, 0.12, 0.6, "#a9713f", [0, 0, 0]).boite(2, 0.12, 0.6, "#c4935c", [0, 0, 0.66])
  .assembler();

interface Theme {
  ciel: string;
  sols: readonly [string, string, string];
  /** Au bord de la carte et au-delà. */
  loin: string;
  obstacles: readonly (() => BufferGeometry)[];
  /** Petites choses posées sur l'herbe. */
  details: readonly (() => BufferGeometry)[];
  ambiance: { ciel: string; sol: string; force: number; soleil: number };
  brume: readonly [number, number];
  /** La lampe de David, dans la vallée. */
  lampe: number;
}
export const THEMES: Record<IdZone, Theme> = {
  paturages: {
    ciel: "#cdeefb", sols: ["#a4d67a", "#9bcf71", "#abdb82"], loin: "#8cc567", obstacles: [olivier, rond, buisson, rocher], details: [touffe, fleur],
    ambiance: { ciel: "#ffffff", sol: "#d9e8b0", force: 2.1, soleil: 2 }, brume: [24, 52], lampe: 0,
  },
  eaux: {
    ciel: "#d8f1f6", sols: ["#9fd58c", "#95cd84", "#a8dc95"], loin: "#83c178", obstacles: [palmier, buisson, rocher, rond], details: [touffe, roseau],
    ambiance: { ciel: "#ffffff", sol: "#cfe6cf", force: 2.1, soleil: 1.9 }, brume: [24, 52], lampe: 0,
  },
  vallee: {
    ciel: "#1c1a45", sols: ["#6a609a", "#645a93", "#7167a2"], loin: "#3a3366", obstacles: [falaise("#564d80", "#6b6199", 1.7), falaise("#4e4677", "#625890", 2.1), aiguille, arbreMort], details: [caillou],
    ambiance: { ciel: "#8d92e0", sol: "#4a3f78", force: 1.5, soleil: 0.6 }, brume: [10, 27], lampe: 20,
  },
};

/** Un hasard fixe par case : le paysage ne change pas d'une partie à l'autre. */
export const alea = (c: number, r: number, n = 0) => {
  const v = Math.sin(c * 127.1 + r * 311.7 + n * 74.7) * 43758.5453;
  return v - Math.floor(v);
};

export const NIVEAU_EAU = -0.32;
/** Cases dessinées autour de la carte. */
const MARGE = 9;

/** Le sol, d'un seul tenant : une dalle par case, et des berges au bord de l'eau. */
export function sol(zone: Zone) {
  const { sols, loin } = THEMES[zone.id];
  const [positions, couleurs]: [number[], number[]] = [[], []];
  const face = (coins: readonly (readonly [number, number, number])[], couleur: Color) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      positions.push(...coins[i]);
      couleurs.push(couleur.r, couleur.g, couleur.b);
    }
  };
  const teintes = sols.map((s) => new Color(s));
  const bord = new Color(loin);
  const berge = new Color("#d9b483");
  const [largeur, hauteur] = [zone.carte[0].length, zone.carte.length];
  for (let r = -MARGE; r < hauteur + MARGE; r++) {
    for (let c = -MARGE; c < largeur + MARGE; c++) {
      const signe = lireCase(zone.carte, c, r);
      const [x, z] = [c * CASE, r * CASE];
      const eau = signe === "~" || signe === "=";
      if (eau) {
        // Une marche de terre là où l'herbe s'arrête.
        for (const [dc, dr, a, b] of [[-1, 0, [x, z + CASE], [x, z]], [1, 0, [x + CASE, z], [x + CASE, z + CASE]], [0, -1, [x, z], [x + CASE, z]]] as const) {
          if ("~=".includes(lireCase(zone.carte, c + dc, r + dr))) continue;
          face([[a[0], -0.7, a[1]], [b[0], -0.7, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]]], berge);
        }
        continue;
      }
      const dehors = c < 0 || r < 0 || c >= largeur || r >= hauteur;
      face([[x, 0, z + CASE], [x + CASE, 0, z + CASE], [x + CASE, 0, z], [x, 0, z]], dehors ? bord : teintes[Math.floor(alea(c, r) * 3)]);
    }
  }
  const geometrie = new BufferGeometry();
  geometrie.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometrie.setAttribute("color", new BufferAttribute(new Float32Array(couleurs), 3));
  geometrie.computeVertexNormals();
  return geometrie;
}

export interface Pose { forme: () => BufferGeometry; poses: Matrix4[] }

/** Tout ce qui est posé sur le sol, rangé par forme pour n'être dessiné qu'une fois chacune. */
export function garnir(zone: Zone): Pose[] {
  const { obstacles, details } = THEMES[zone.id];
  const poses = new Map<() => BufferGeometry, Matrix4[]>();
  const poser = (forme: () => BufferGeometry, x: number, y: number, z: number, tour: number, taille: number) => {
    const matrice = new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), tour), new Vector3(taille, taille, taille));
    poses.set(forme, [...(poses.get(forme) ?? []), matrice]);
  };
  const [largeur, hauteur] = [zone.carte[0].length, zone.carte.length];
  for (let r = -MARGE; r < hauteur + MARGE; r++) {
    for (let c = -MARGE; c < largeur + MARGE; c++) {
      const [x, z] = [(c + 0.5) * CASE, (r + 0.5) * CASE];
      const [a, b] = [alea(c, r, 1), alea(c, r, 2)];
      const dehors = c < 0 || r < 0 || c >= largeur || r >= hauteur;
      switch (lireCase(zone.carte, c, r)) {
        case "#":
          // Plus loin que le bord, les arbres s'espacent.
          if (dehors && zone.id !== "vallee" && a > 0.55) break;
          poser(obstacles[Math.floor(b * obstacles.length)], x, 0, z, zone.id === "vallee" ? Math.floor(a * 4) * (Math.PI / 2) : a * 6.3, 0.95 + b * 0.18);
          break;
        case "F": poser(muret, x, 0, z, 0, 1); break;
        case "=": poser(planche, x, -0.08, z, 0, 1); break;
        case "~": break;
        default:
          // Ni fleurs ni herbes sur la paille de la bergerie.
          if (a < 0.42 && Math.hypot(x - zone.bergerie.x, z - zone.bergerie.z) > RAYON_BERGERIE + 0.6) poser(details[Math.floor(b * details.length)], x + (b - 0.5) * 1.4, 0, z + (alea(c, r, 3) - 0.5) * 1.4, a * 9, 0.8 + b * 0.5);
      }
    }
  }
  return [...poses].map(([forme, liste]) => ({ forme, poses: liste }));
}

export function remplir(instances: InstancedMesh, poses: Matrix4[]) {
  poses.forEach((matrice, i) => instances.setMatrixAt(i, matrice));
  return instances;
}
