import { Path } from "three";
import { Atelier, contour } from "./maison-formes.ts";
import { SOLS } from "./maison.ts";

const [L, P, MUR] = [2.2, 1.4, 0.1];
const CREPI = "#f7e7cb";
const BOIS = "#a8713f";
const BOIS_SOMBRE = "#7d4f2a";
const PLANCHER = "#d9a566";
const TUILE = "#c9543a";
const PIERRE = "#a9a4b3";

/** Fenêtres du mur du fond. Celles du grenier laissent voir derrière la malle et les cartons. */
const FENETRES = [
  [-1.4, 0.8, 0.55, 0.5], [0.95, 0.75, 0.6, 0.55], [-1.55, 2.3, 0.5, 0.5], [1.1, 2.3, 0.6, 0.5], [-0.45, 3.2, 0.5, 0.45], [0.75, 3.2, 0.45, 0.45],
] as const;

/** Un mur plein, percé de fenêtres `[centre x, bas, largeur, hauteur]`. */
function mur(points: readonly (readonly [number, number])[], fenetres: readonly (readonly [number, number, number, number])[]) {
  const forme = contour(...points);
  for (const [x, y, l, h] of fenetres) {
    forme.holes.push(new Path().moveTo(x - l / 2, y).lineTo(x - l / 2, y + h).lineTo(x + l / 2, y + h).lineTo(x + l / 2, y));
  }
  return forme;
}

/**
 * La maison, ses meubles et son jardin. L'avant (z positif) est ouvert, comme une maison de poupée.
 * Un dessin par partie : pour savoir ce que touche le doigt, les parties loin de lui sont écartées d'un coup.
 */
export function dessinerMaison() {
  const parties: Atelier[] = [];
  const partie = () => {
    parties.push(new Atelier());
    return parties[parties.length - 1];
  };
  let a = partie();
  const { cuisine, chambre, grenier, dessous } = SOLS;

  // Le jardin, une île dont le dessous se visite aussi
  a.cylindre(4.2, 4.1, 0.16, "#7cc36a", [0, -0.16, 0], { echelle: [1, 1, 0.85] }, 28)
    .cylindre(4.1, 3.3, -dessous - 0.16, "#8f623c", [0, dessous, 0], { echelle: [1, 1, 0.85] }, 28);
  for (const [x, z, r] of [[-1.05, 0.2, 0.42], [-2.3, -0.4, 0.34], [0.75, -0.75, 0.4], [1.2, 1, 0.38], [2.4, -0.1, 0.36], [-0.3, 1.3, 0.3]] as const) {
    a.boule(r, "#77696b", [x, dessous - 0.05, z], { tourne: [20, x * 50, 0], echelle: [1, 1.25, 1] }, 0);
  }
  for (const [x, z] of [[0.6, 1.75], [0.75, 2.25], [0.55, 2.75]] as const) a.cylindre(0.3, 0.3, 0.05, "#d8cdb8", [x, -0.01, z], {}, 7);

  a = partie();
  // Sols et murs
  a.boite(L * 2, 0.11, P * 2, PIERRE, [0, -0.02, 0]).boite(L * 2 - 0.02, 0.02, P * 2 - 0.02, PLANCHER, [0, cuisine - 0.01, 0]);
  for (const y of [chambre, grenier]) a.boite(L * 2 - 0.04, 0.1, P * 2 - 0.04, PLANCHER, [0, y - 0.1, 0.02]);
  const faite = grenier + 1.4;
  a.decoupe(mur(
    [[-L, 0], [L, 0], [L, grenier], [0, faite], [-L, grenier]],
    FENETRES,
  ), MUR, CREPI, [0, 0, -P]);
  a.decoupe(mur([[-P, 0], [P, 0], [P, grenier], [-P, grenier]], [[0.1, 0.6, 0.7, 0.6], [0.1, 2.1, 0.7, 0.6]]), MUR, "#f1dcb8", [-L, 0, 0], { tourne: [0, 90, 0] });
  a.decoupe(mur([[-P, 0], [P, 0], [P, grenier], [-P, grenier]], [[-0.75, 0.6, 0.6, 0.6], [0.85, 0.1, 0.64, 1.1]]), MUR, "#f1dcb8", [L - MUR, 0, 0], { tourne: [0, 90, 0] });
  a.boite(0.08, 1.4, 1.7, "#eed3a8", [0.08, cuisine, -0.45]).boite(0.08, 1.4, 1.7, "#dfe3ee", [0.2, chambre, -0.45]);

  // Encadrements, porte et marche
  for (const [x, y, l, h] of FENETRES) {
    a.boite(l + 0.12, 0.06, 0.18, "#fff", [x, y - 0.06, -P + 0.05]).boite(l + 0.12, 0.06, 0.16, "#fff", [x, y + h, -P + 0.05])
      .boite(0.06, h, 0.16, "#fff", [x - l / 2 - 0.03, y, -P + 0.05]).boite(0.06, h, 0.16, "#fff", [x + l / 2 + 0.03, y, -P + 0.05])
      .boite(0.03, h, 0.05, "#fff", [x, y, -P + 0.05]);
  }
  for (const [x, z, y] of [[-L + 0.05, -0.1, 0.6], [-L + 0.05, -0.1, 2.1], [L - 0.05, 0.75, 0.6]] as const) {
    const l = x < 0 ? 0.7 : 0.6;
    a.boite(0.18, 0.06, l + 0.12, "#fff", [x, y - 0.06, z]).boite(0.16, 0.06, l + 0.12, "#fff", [x, y + 0.6, z])
      .boite(0.16, 0.6, 0.06, "#fff", [x, y, z - l / 2 - 0.03]).boite(0.16, 0.6, 0.06, "#fff", [x, y, z + l / 2 + 0.03]).boite(0.05, 0.6, 0.03, "#fff", [x, y, z]);
  }
  // La porte reste ouverte : c'est par là qu'on voit derrière le canapé.
  a.boite(0.62, 1.08, 0.05, "#2f6f8f", [L + 0.29, 0.1, -1.2]).boule(0.04, "#f5b921", [L + 0.5, 0.62, -1.16]).boite(0.4, 0.1, 0.8, PIERRE, [L + 0.2, 0, -0.85]);

  a = partie();
  // Toit, deux pans qui débordent, et cheminée
  const pente = (Math.atan2(1.4, L) * 180) / Math.PI;
  const pan = Math.hypot(L, 1.4) + 0.3;
  for (const cote of [-1, 1]) {
    const milieu = pan / 2 - 0.02;
    const angle = (pente * Math.PI) / 180;
    const x = cote * Math.cos(angle) * milieu;
    a.boite(pan, 0.12, P * 2 + 0.3, TUILE, [x, faite - Math.sin(angle) * milieu, 0], { tourne: [0, 0, -cote * pente] });
    for (let i = 1; i < 5; i++) {
      const d = (i / 5) * pan;
      a.boite(0.05, 0.05, P * 2 + 0.32, "#a83f2a", [cote * Math.cos(angle) * d, faite - Math.sin(angle) * d + 0.11, 0], { tourne: [0, 0, -cote * pente] });
    }
  }
  a.boite(0.2, 0.09, P * 2 + 0.34, "#a83f2a", [0, faite + 0.06, 0]);
  a.boite(0.4, 1.15, 0.4, "#b8654a", [1.3, 3.7, -0.5]).boite(0.5, 0.1, 0.5, "#8f4630", [1.3, 4.82, -0.5]);
  // De petits rebords, pour que les objets tiennent sur le toit
  a.boite(0.5, 0.06, 0.5, BOIS, [-1.3, 3.92, -0.55]).boite(0.5, 0.06, 0.45, BOIS, [1.3, 3.92, -1.05]);

  a = partie();
  // Cuisine
  a.boite(1.35, 0.5, 0.45, "#5f9ea0", [-1.4, cuisine, -1.06]).boite(1.4, 0.08, 0.5, "#f3f0ea", [-1.4, 0.6, -1.05]);
  for (const x of [-1.8, -1.4, -1]) a.boite(0.32, 0.36, 0.02, "#79b6b6", [x, 0.17, -0.83]).boite(0.1, 0.02, 0.03, "#fff", [x, 0.46, -0.815]);
  a.cylindre(0.1, 0.1, 0.13, "#d9dbe4", [-0.98, 0.68, -1.05]).boite(0.3, 0.02, 0.04, "#3b3f52", [-0.98, 0.79, -1.05]);
  a.boite(0.95, 0.06, 0.65, BOIS, [-1.05, 0.58, 0.35]);
  for (const x of [-1.45, -0.65]) for (const z of [0.1, 0.6]) a.boite(0.06, 0.48, 0.06, BOIS_SOMBRE, [x, cuisine, z]);
  a.boite(0.3, 0.05, 0.3, "#c78a50", [-1.85, 0.36, 0.55]).boite(0.05, 0.6, 0.3, "#c78a50", [-1.99, cuisine, 0.55]).boite(0.24, 0.27, 0.24, BOIS_SOMBRE, [-1.85, cuisine, 0.55]);

  a = partie();
  // Salon
  a.boite(1.5, 0.02, 1.1, "#d97a5c", [1.15, cuisine, 0.6]).boite(1.3, 0.022, 0.9, "#f0c9a0", [1.15, cuisine, 0.6]);
  a.boite(1.4, 0.3, 0.6, "#4f7fbf", [1.25, cuisine, -0.2]).boite(1.4, 0.36, 0.16, "#3f6ba6", [1.25, 0.38, -0.44])
    .boite(0.16, 0.46, 0.6, "#3f6ba6", [0.6, cuisine, -0.2]).boite(0.16, 0.46, 0.6, "#3f6ba6", [1.9, cuisine, -0.2]).boite(0.28, 0.24, 0.1, "#ffd04a", [0.88, 0.42, -0.3], { tourne: [-15, 0, 10] });
  a.boite(0.5, 0.8, 0.34, BOIS_SOMBRE, [0.42, cuisine, -1.1]);
  for (const y of [0.18, 0.54]) {
    a.boite(0.42, 0.28, 0.02, "#5c3a1f", [0.42, y, -0.93]);
    ["#d23a22", "#ffd04a", "#2fa866", "#3f86d4", "#fff"].forEach((couleur, i) => a.boite(0.06, 0.2 + (i % 3) * 0.025, 0.04, couleur, [0.27 + i * 0.075, y, -0.915]));
  }

  a = partie();
  // Chambre
  a.boite(1.05, 0.12, 1.5, BOIS, [-1.4, 1.98, -0.5]).boite(1.05, 0.75, 0.08, BOIS_SOMBRE, [-1.4, chambre, -1.24]).boite(1, 0.1, 1.42, "#fff", [-1.4, 2.06, -0.5])
    .boite(1.02, 0.1, 0.95, "#8fc7e8", [-1.4, 2.075, -0.27]).boite(0.6, 0.1, 0.28, "#fff6e0", [-1.4, 2.14, -1]);
  for (const x of [-1.88, -0.92]) a.boite(0.08, 0.4, 0.08, BOIS_SOMBRE, [x, chambre, 0.2]).boite(0.08, 0.4, 0.08, BOIS_SOMBRE, [x, chambre, -1.15]);
  a.boite(0.62, 0.82, 0.42, "#e8b27a", [-0.2, chambre, -1.06]).boite(0.02, 0.7, 0.02, BOIS_SOMBRE, [-0.2, 1.66, -0.84]).boule(0.025, BOIS_SOMBRE, [-0.26, 2.02, -0.84]).boule(0.025, BOIS_SOMBRE, [-0.14, 2.02, -0.84]);

  a = partie();
  // Bureau
  a.boite(1.15, 0.06, 0.55, BOIS, [1.45, 2.08, -1]).boite(0.06, 0.48, 0.5, BOIS_SOMBRE, [0.95, chambre, -1]).boite(0.35, 0.48, 0.5, BOIS_SOMBRE, [1.8, chambre, -1]);
  a.boite(0.34, 0.05, 0.34, "#e2705a", [1.25, 1.88, -0.5]).boite(0.34, 0.4, 0.05, "#e2705a", [1.25, 1.95, -0.34]);
  for (const x of [1.11, 1.39]) for (const z of [-0.64, -0.36]) a.boite(0.04, 0.28, 0.04, BOIS_SOMBRE, [x, chambre, z]);
  a.boite(0.9, 0.02, 0.6, "#b8a4dc", [1.1, chambre, 0.45]);

  a = partie();
  // Grenier
  a.boite(0.85, 0.3, 0.5, "#4f6f8a", [-0.45, grenier, -0.45]).boite(0.87, 0.05, 0.52, "#3c566e", [-0.45, 3.4, -0.45]).boite(0.1, 0.1, 0.03, "#f5b921", [-0.45, 3.32, -0.19]);
  a.boite(0.5, 0.36, 0.4, "#c99a62", [0.75, grenier, -0.35]).boite(0.52, 0.02, 0.08, "#f0dcb4", [0.75, 3.45, -0.35]).boite(0.34, 0.26, 0.3, "#b98850", [0.45, grenier, 0.25], { tourne: [0, 20, 0] });

  a = partie();
  // Arbre, puits, caisses et clôture
  a.cylindre(0.16, 0.24, 1.3, BOIS_SOMBRE, [-3.15, 0, -0.75]).boule(0.75, "#4fa05a", [-3.15, 1.75, -0.75]).boule(0.5, "#64b56b", [-3.35, 2.3, -0.6]).boule(0.45, "#3f8c4c", [-2.95, 1.55, -0.4]);
  for (const [x, y, z] of [[-3, 1.5, 0.05], [-3.6, 1.7, -0.2], [-3.3, 2.2, 0], [-2.7, 1.9, -0.2]] as const) a.boule(0.08, "#d23a22", [x, y, z]);
  a.cylindre(0.42, 0.45, 0.45, PIERRE, [3.05, 0, 0.35], {}, 10).cylindre(0.34, 0.34, 0.02, "#4cb8e6", [3.05, 0.445, 0.35], {}, 10)
    .boite(0.07, 1.05, 0.07, BOIS_SOMBRE, [2.68, 0, 0.35]).boite(0.07, 1.05, 0.07, BOIS_SOMBRE, [3.42, 0, 0.35]).boite(0.8, 0.05, 0.05, BOIS_SOMBRE, [3.05, 0.85, 0.35])
    .cone(0.65, 0.35, TUILE, [3.05, 1.02, 0.35], { tourne: [0, 45, 0] }, 4);
  a.boite(0.55, 0.5, 0.5, "#c78a50", [1.2, 0, -1.95]).boite(0.57, 0.06, 0.52, BOIS_SOMBRE, [1.2, 0.22, -1.95]).boite(0.36, 0.34, 0.36, "#b98850", [1.72, 0, -1.9], { tourne: [0, 25, 0] });
  for (let i = 0; i < 13; i++) {
    const angle = Math.PI * (0.62 + i * 0.045);
    a.boite(0.09, 0.42, 0.05, "#fff", [Math.cos(angle) * 3.95, 0, Math.sin(angle) * 3.32], { tourne: [0, 90 - (angle * 180) / Math.PI, 0] });
  }
  return parties.map((p) => p.assembler());
}

/** Une fleur du jardin. Il en pousse à mesure que la maison se nettoie. */
export function dessinerFleur(couleur: string) {
  const a = new Atelier().boite(0.025, 0.24, 0.025, "#3f8c4c", [0, 0, 0]);
  for (let i = 0; i < 5; i++) a.boule(0.055, couleur, [Math.cos(i * 1.257) * 0.07, 0.26, Math.sin(i * 1.257) * 0.07], {}, 0);
  return a.boule(0.045, "#ffd04a", [0, 0.28, 0], {}, 0).assembler();
}

/** Places des fleurs, autour de la maison et loin des cachettes. */
export const FLEURS: readonly (readonly [number, number])[] = [
  [-0.4, 1.9], [1.5, 1.9], [-2.6, 1.6], [2.4, 1.7], [0, 2.9], [1.7, 2.6], [-2.6, 0.6], [2.6, -1.6], [-2.4, -1.9], [0.2, -2.4], [-0.6, 2.5], [3.5, 1.2],
];
