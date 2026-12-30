import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, FrontSide, Group, Mesh, MeshBasicMaterial,
  type Object3D, PointLight, Points, PointsMaterial, ShaderMaterial,
} from "three";
import { Chantier, groupe, LUISANT, place } from "./muraille-formes.ts";

/** Les personnages de « Bâtis la muraille ». Ils regardent vers les z positifs. L'agneau reprend la mascotte de Bibludo. */

export interface Personnage {
  tout: Group;
  /** Tout sauf la taille et la place : ce qui respire et sautille. */
  dedans: Group;
  tete: Object3D;
  gauche: Object3D;
  droite: Object3D;
  /** Inclinaison des bras au repos. */
  repos: readonly [number, number];
  /** L'agneau salue de la main au lieu de tenir un outil. */
  salue: boolean;
  /** Ce qu'il tient dans la main droite. */
  objet?: Object3D;
  /** De 0 à 1 : il est en train de parler. */
  parle: number;
}

interface Costume {
  peau?: string; robe: string; bord: string; ceinture: string; manteau?: string;
  barbe?: string; cheveux?: string; coiffe?: "turban" | "couronne" | "voile"; bandeau?: string;
  objet?: (() => Object3D) | null; taille?: number;
  /** Sourcils froncés, pour un moqueur. */
  sourcils?: number; triste?: boolean;
}

const yeux = (a: Chantier, y: number, z: number, e = 0.13, r = 0.055) => {
  for (const c of [-1, 1]) a.boule(r, "#24140c", [c * e, y, z], {}, 2).boule(r * 0.36, "#ffffff", [c * e + 0.02, y + 0.024, z + r * 0.8]);
  return a;
};
const sourire = (a: Chantier, y: number, z: number, l = 0.09) => a.trait([-l, y + 0.03, z - 0.012], [0, y, z], 0.028, "#7a3a26").trait([0, y, z], [l, y + 0.03, z - 0.012], 0.028, "#7a3a26");

function membre(manche: string, peau: string, long = 0.52) {
  return new Chantier().cylindre(0.1, 0.16, long * 0.62, manche, [0, -long * 0.62, 0], {}, 8).cylindre(0.075, 0.075, long * 0.3, peau, [0, -long * 0.9, 0], {}, 7).boule(0.1, peau, [0, -long, 0]).mesh();
}

/** Un adulte ou un enfant en longue robe. */
export function homme({ peau = "#b9794c", robe, bord, ceinture, manteau, barbe, cheveux = "#3f2618", coiffe, bandeau = "#ffffff", objet, taille = 1, sourcils = 0, triste = false }: Costume): Personnage {
  const a = new Chantier()
    .cylindre(0.24, 0.46, 1, robe, [0, 0.12, 0], {}, 12).cylindre(0.465, 0.485, 0.12, bord, [0, 0.1, 0], {}, 12)
    .cylindre(0.335, 0.355, 0.11, ceinture, [0, 0.62, 0], {}, 12).boite(0.1, 0.4, 0.04, ceinture, [0.14, 0.28, 0.4], { tourne: [-10, 0, 4] })
    .boite(0.2, 0.12, 0.32, "#8a5a30", [-0.17, 0, 0.1]).boite(0.2, 0.12, 0.32, "#8a5a30", [0.17, 0, 0.1]);
  if (manteau) {
    a.plaque([[-0.34, 1.08], [0.34, 1.08], [0.52, 0.14], [-0.52, 0.14]], 0.07, manteau, [0, 0, -0.42], { tourne: [6, 0, 0] });
    for (const c of [-1, 1]) a.trait([c * 0.24, 1.12, 0.06], [c * 0.38, 0.22, 0.32], 0.15, manteau);
    a.cylindre(0.24, 0.33, 0.13, manteau, [0, 1.03, -0.02], {}, 12);
  }
  a.cylindre(0.13, 0.15, 0.14, peau, [0, 1.08, 0], {}, 8);
  const tete = new Chantier().boule(0.36, peau, [0, 0.3, 0.02], { echelle: [1, 1, 0.95] }, 2).boule(0.052, "#a4663c", [0, 0.23, 0.38]);
  if (coiffe !== "voile") tete.boule(0.085, peau, [-0.36, 0.28, 0]).boule(0.085, peau, [0.36, 0.28, 0]);
  yeux(tete, 0.32, 0.345);
  for (const c of [-1, 1]) tete.trait([c * 0.07, (triste ? 0.5 : 0.462) - sourcils * 1.4, 0.35], [c * 0.2, 0.44, 0.325], 0.034, barbe ?? cheveux);
  if (barbe) {
    tete.boule(0.27, barbe, [0, 0.07, 0.13], { echelle: [1.12, 0.78, 0.9] }, 2);
    for (const c of [-1, 1]) tete.boule(0.13, barbe, [c * 0.29, 0.18, 0.08]);
    tete.cone(0.17, 0.3, barbe, [0, -0.29, 0.19], { tourne: [180, 0, 0] }, 8).trait([-0.12, 0.14, 0.372], [0, 0.17, 0.4], 0.05, barbe).trait([0, 0.17, 0.4], [0.12, 0.14, 0.372], 0.05, barbe);
    if (triste) tete.trait([-0.07, 0.07, 0.375], [0, 0.1, 0.385], 0.032, "#5a2a1c").trait([0, 0.1, 0.385], [0.07, 0.07, 0.375], 0.032, "#5a2a1c"); else if (!sourcils) tete.trait([-0.09, 0.115, 0.375], [0, 0.085, 0.385], 0.034, "#fff0e0").trait([0, 0.085, 0.385], [0.09, 0.115, 0.375], 0.034, "#fff0e0"); else tete.boite(0.12, 0.03, 0.03, "#7a3a26", [0, 0.09, 0.38]);
  } else sourire(tete, 0.12, 0.355);
  if (coiffe === "turban") tete.boule(0.35, bandeau, [0, 0.5, -0.03], { echelle: [1.08, 0.68, 1.06] }, 2).anneau(0.32, 0.085, bandeau, [0, 0.45, 0], { tourne: [82, 0, 0] }).anneau(0.31, 0.05, bord, [0, 0.54, 0.01], { tourne: [78, 12, 0] }).boule(0.06, "#ffd04a", [0, 0.56, 0.35]);
  else if (coiffe === "couronne") {
    tete.boule(0.37, cheveux, [0, 0.38, -0.08], {}, 2).cylindre(0.36, 0.33, 0.2, "#ffc629", [0, 0.5, 0], {}, 14);
    for (let i = 0; i < 7; i++) { const t = (i / 7) * 6.283; tete.cone(0.08, 0.2, "#ffc629", [Math.sin(t) * 0.33, 0.68, Math.cos(t) * 0.33], {}, 4).boule(0.045, i % 2 ? "#e5432a" : "#3fb6c9", [Math.sin(t) * 0.36, 0.6, Math.cos(t) * 0.36]); }
  } else if (coiffe === "voile") {
    tete.boule(0.4, bandeau, [0, 0.37, -0.09], { echelle: [1.04, 1, 0.98] }, 2).boule(0.2, cheveux, [0, 0.56, 0.17], { echelle: [1.3, 0.55, 0.8] }).plaque([[-0.34, 0.3], [0.34, 0.3], [0.4, -0.42], [-0.4, -0.42]], 0.1, bandeau, [0, 0, -0.38], { tourne: [-4, 0, 0] });
    for (const c of [-1, 1]) tete.trait([c * 0.35, 0.4, 0.06], [c * 0.32, -0.15, 0.02], 0.13, bandeau);
  } else {
    tete.boule(0.38, cheveux, [0, 0.41, -0.09], { echelle: [1.04, 0.9, 1] }, 2);
    for (const [x, y, z] of [[0.17, 0.6, 0.18], [-0.12, 0.63, 0.2], [-0.33, 0.4, 0.1], [0.34, 0.38, 0.08]]) tete.boule(0.16, cheveux, [x, y, z]);
    if (bandeau !== "#ffffff") tete.cylindre(0.385, 0.385, 0.09, bandeau, [0, 0.4, 0], { tourne: [8, 0, 0] }, 14);
  }
  const corps = a.mesh(), t = place(tete.mesh(), 0, 1.16, 0), g = place(membre(manteau ?? robe, peau), 0.3, 1.04, 0.02), d = place(membre(manteau ?? robe, peau), -0.3, 1.04, 0.02);
  g.rotation.z = 0.24; d.rotation.z = -0.24;
  const tenu = objet ? place(objet(), 0, -0.52, 0.02) : undefined;
  if (tenu) { tenu.rotation.x = 0.4; d.add(tenu); d.rotation.x = -0.75; }
  const dedans = groupe(corps, t, g, d), tout = groupe(dedans);
  tout.scale.setScalar(taille);
  return { tout, dedans, tete: t, gauche: g, droite: d, repos: [g.rotation.x, d.rotation.x], salue: false, objet: tenu, parle: 0 };
}

const truelle = () => new Chantier().cylindre(0.035, 0.035, 0.24, "#8a5a30", [0, -0.05, 0], {}, 6).plaque([[-0.13, 0], [0.13, 0], [0, 0.34]], 0.03, "#cfd6e2", [0, 0.2, -0.015]).mesh();
const coupe = () => new Chantier().cylindre(0.14, 0.06, 0.18, "#ffc629", [0, 0.1, 0], {}, 10).cylindre(0.03, 0.03, 0.1, "#ffc629", [0, 0.02, 0], {}, 6).cylindre(0.1, 0.1, 0.03, "#ffc629", [0, 0, 0], {}, 10).mesh();
const baton = () => new Chantier().cylindre(0.04, 0.05, 1.7, "#a9713f", [0, -0.75, 0], {}, 6).boule(0.08, "#8a5a30", [0, 0.98, 0]).mesh();
const sceptre = () => new Chantier().cylindre(0.035, 0.035, 1.1, "#ffc629", [0, -0.35, 0], {}, 8).boule(0.11, "#e5432a", [0, 0.82, 0]).anneau(0.11, 0.025, "#ffc629", [0, 0.82, 0]).mesh();
const panier = () => new Chantier().cylindre(0.27, 0.19, 0.24, "#c4935c", [0, -0.1, 0.05], {}, 10).anneau(0.27, 0.035, "#a9713f", [0, 0.14, 0.05], { tourne: [90, 0, 0] }).boite(0.18, 0.14, 0.16, "#efdfbd", [-0.07, 0.08, 0.04], { tourne: [0, 20, 0] }).boite(0.16, 0.13, 0.17, "#d9c49c", [0.09, 0.09, 0.08], { tourne: [8, -15, 0] }).mesh();
export const flamme = () => { const m = new Chantier().cone(0.12, 0.36, "#ff8a2a", [0, 0, 0], {}, 6).boule(0.12, "#ff8a2a", [0, 0.02, 0]).cone(0.07, 0.24, "#ffe27a", [0, -0.02, 0.07], {}, 6).mesh(LUISANT); m.castShadow = false; return m; };

export const nehemie = (o: Partial<Costume> = {}) => homme({ robe: "#2f6fc0", bord: "#ffd04a", ceinture: "#e5432a", manteau: "#1f4f9a", barbe: "#3f2618", coiffe: "turban", bandeau: "#f6f1e4", objet: truelle, ...o });
export const echanson = () => nehemie({ objet: coupe, triste: true });
export const hanani = (o: Partial<Costume> = {}) => homme({ peau: "#a86c41", robe: "#d99a55", bord: "#a9612f", ceinture: "#7a4a28", manteau: "#a9612f", barbe: "#5b3a22", cheveux: "#5b3a22", bandeau: "#7fc7a4", objet: baton, ...o });
export const roi = () => homme({ peau: "#c98d5e", robe: "#7a3fa0", bord: "#ffc629", ceinture: "#ffc629", manteau: "#b02a3c", barbe: "#2a1a14", cheveux: "#2a1a14", coiffe: "couronne", objet: sceptre, taille: 1.1 });
export const fille = () => homme({ peau: "#a86c41", robe: "#f08a6a", bord: "#fff0d2", ceinture: "#1f9a8f", coiffe: "voile", bandeau: "#25b0a2", cheveux: "#2f1c12", objet: panier, taille: 0.82 });
export const tobija = () => homme({ peau: "#b98a5e", robe: "#4d6b3c", bord: "#2c3f25", ceinture: "#1f1a18", manteau: "#3a2f4a", barbe: "#1f1a18", cheveux: "#1f1a18", coiffe: "turban", bandeau: "#6b4a86", sourcils: 0.07, objet: null });
export const batisseur = (i: number) => homme(([
  { robe: "#e0b14a", bord: "#b9812a", ceinture: "#8a4a28", barbe: "#3f2618", bandeau: "#e5432a", objet: truelle },
  { peau: "#8f5a36", robe: "#7fc7a4", bord: "#3f8f74", ceinture: "#8a4a28", barbe: "#1f1a18", cheveux: "#1f1a18", bandeau: "#ffd04a", objet: panier },
  { peau: "#c98d5e", robe: "#e88a6a", bord: "#b5533a", ceinture: "#3f2618", barbe: "#8d8478", cheveux: "#8d8478", coiffe: "turban", bandeau: "#fff0d2", objet: truelle },
] satisfies Costume[])[i % 3]);

/** La mascotte : agneau brun, laine crème, foulard rouge, sacoche bleue, livre turquoise. */
export function agneau(): Personnage {
  const L = ["#fff6e0", "#fbecd0", "#f5e2c0"], P = "#9a6846", R = "#e5432a";
  const a = new Chantier();
  for (const c of [-1, 1]) a.cylindre(0.095, 0.085, 0.3, P, [c * 0.17, 0.06, 0], {}, 8).boite(0.18, 0.09, 0.25, "#5a3a28", [c * 0.17, 0, 0.04]).boule(0.17, L[0], [c * 0.17, 0.34, 0], {}, 1);
  a.boule(0.4, L[0], [0, 0.66, 0], { echelle: [1, 1.05, 0.88] }, 2);
  for (let i = 0; i < 16; i++) { const t = i * 2.4, y = 0.4 + (i / 16) * 0.55, r = 0.31; a.boule(0.13, L[i % 3], [Math.sin(t) * r, y, Math.cos(t) * r * 0.88], {}, 1); }
  a.boule(0.14, L[1], [0, 0.5, -0.4]);
  // La sacoche et sa sangle.
  a.trait([0.27, 0.99, 0.27], [-0.02, 0.72, 0.43], 0.06, "#27498f").trait([-0.02, 0.72, 0.43], [-0.35, 0.48, 0.3], 0.06, "#27498f")
    .boite(0.3, 0.25, 0.14, "#2f59b0", [-0.38, 0.26, 0.24], { tourne: [0, -32, 0] }).boite(0.32, 0.12, 0.16, "#27498f", [-0.385, 0.4, 0.245], { tourne: [0, -32, 0] }).boule(0.035, "#ffd04a", [-0.43, 0.41, 0.33]);
  const t = new Chantier().boule(0.35, P, [0, 0.3, 0.06], { echelle: [1, 0.98, 0.92] }, 3).boule(0.17, "#ab7753", [0, 0.17, 0.32], { echelle: [1.15, 0.78, 0.75] }, 2)
    .boule(0.055, "#6b4029", [0, 0.24, 0.45], { echelle: [1.3, 0.8, 0.7] }).trait([-0.08, 0.14, 0.435], [0, 0.11, 0.45], 0.025, "#5a2a1c").trait([0, 0.11, 0.45], [0.08, 0.14, 0.435], 0.025, "#5a2a1c");
  for (const c of [-1, 1]) t.boule(0.085, "#ffffff", [c * 0.145, 0.36, 0.34], { echelle: [0.9, 1.12, 0.5] }, 2).boule(0.066, "#3a2015", [c * 0.137, 0.355, 0.375], { echelle: [0.9, 1.1, 0.5] }, 2).boule(0.022, "#ffffff", [c * 0.137 + 0.022, 0.385, 0.41])
    .boule(0.16, P, [c * 0.44, 0.3, 0.02], { tourne: [0, 0, c * -14], echelle: [1.35, 0.62, 0.45] }, 2).boule(0.11, "#e09a86", [c * 0.45, 0.29, 0.075], { tourne: [0, 0, c * -14], echelle: [1.25, 0.5, 0.3] }, 2)
    .boule(0.045, "#d98a70", [c * 0.24, 0.2, 0.32], { echelle: [1.1, 0.7, 0.5] });
  t.boule(0.38, L[0], [0, 0.42, -0.1], { echelle: [1, 0.95, 0.9] }, 2);
  for (const [x, y, z, r] of [[0, 0.66, 0.2, 0.17], [-0.2, 0.62, 0.17, 0.16], [0.2, 0.62, 0.17, 0.16], [-0.33, 0.48, 0.08, 0.14], [0.33, 0.48, 0.08, 0.14], [0, 0.8, 0, 0.18], [-0.22, 0.74, -0.04, 0.17], [0.22, 0.74, -0.04, 0.17], [-0.32, 0.14, 0.02, 0.13], [0.32, 0.14, 0.02, 0.13], [-0.35, 0.4, -0.15, 0.16], [0.35, 0.4, -0.15, 0.16], [0, 0.4, -0.42, 0.17], [-0.2, 0.6, -0.33, 0.17], [0.2, 0.6, -0.33, 0.17], [0, 0.72, -0.24, 0.17]]) t.boule(r, L[Math.round(Math.abs(x * 9 + y * 7)) % 3], [x, y, z], {}, 1);
  const f = new Chantier().anneau(0.25, 0.085, R, [0, 0, 0.02], { tourne: [90, 0, 0] }).plaque([[-0.2, 0], [0.2, 0], [0.02, -0.27]], 0.06, "#d63a22", [0, 0.02, 0.29], { tourne: [-14, 0, 0] })
    .boule(0.09, "#d63a22", [-0.27, -0.01, 0.12]).trait([-0.29, 0, 0.12], [-0.53, 0.05, 0.06], 0.11, R).trait([-0.29, -0.03, 0.12], [-0.5, -0.13, 0.1], 0.1, "#d63a22").mesh();
  const br = () => new Chantier().boule(0.13, L[0], [0, -0.03, 0]).boule(0.115, L[1], [0, -0.14, 0]).cylindre(0.07, 0.065, 0.16, P, [0, -0.33, 0], {}, 7).boule(0.085, P, [0, -0.36, 0]).mesh();
  const livre = new Chantier().plaque([[0, 0], [0.3, 0.06], [0.3, 0.42], [0, 0.36]], 0.035, "#3fb6c9", [0, 0, 0], { tourne: [0, 24, 0] }).plaque([[0, 0], [-0.3, 0.06], [-0.3, 0.42], [0, 0.36]], 0.035, "#4cc6d6", [0, 0, 0], { tourne: [0, -24, 0] })
    .plaque([[0, 0.03], [0.27, 0.08], [0.27, 0.41], [0, 0.35]], 0.05, "#fffaf0", [0, 0.01, -0.05], { tourne: [0, 24, 0] }).plaque([[0, 0.03], [-0.27, 0.08], [-0.27, 0.41], [0, 0.35]], 0.05, "#fffaf0", [0, 0.01, -0.05], { tourne: [0, -24, 0] }).mesh();
  const tm = place(t.mesh(), 0, 1.02, 0.02), g = place(br(), 0.36, 0.9, 0.1), d = place(br(), -0.38, 0.92, 0.04);
  g.rotation.set(-1.15, 0, 0.15); d.rotation.set(-0.3, 0, -2.2);
  livre.position.set(0.02, -0.42, 0.1); livre.rotation.set(1.05, 0, 0); g.add(livre);
  const dedans = groupe(a.mesh(), place(f, 0, 1.03, 0), tm, g, d), tout = groupe(dedans);
  return { tout, dedans, tete: tm, gauche: g, droite: d, repos: [-1.15, -0.3], salue: true, parle: 0 };
}

export function ane() {
  const G = "#9c93a3", F = "#7d7486";
  const a = new Chantier().boule(0.45, G, [0, 0.95, 0], { echelle: [0.85, 0.85, 1.45] }, 2).trait([0, 1.1, 0.5], [0, 1.6, 0.85], 0.28, G).boule(0.24, G, [0, 1.68, 0.92], {}, 2).boule(0.18, "#e9e2ea", [0, 1.56, 1.16], { echelle: [0.9, 0.8, 1.2] }, 2)
    .boite(0.09, 0.6, 0.12, "#4d4556", [0, 1.18, 0.55], { tourne: [32, 0, 0] }).trait([0, 1.05, -0.62], [0, 0.6, -0.85], 0.07, F).boule(0.1, "#4d4556", [0, 0.55, -0.87])
    .boite(0.78, 0.08, 0.62, "#e5432a", [0, 1.28, -0.05]).boite(0.84, 0.4, 0.5, "#c23a26", [0, 0.92, -0.05]).boite(0.86, 0.06, 0.52, "#ffd04a", [0, 0.9, -0.05]);
  for (const c of [-1, 1]) { a.cone(0.08, 0.42, F, [c * 0.14, 1.82, 0.86], { tourne: [-8, 0, c * -14] }, 6).boule(0.045, "#24140c", [c * 0.19, 1.72, 1.04]); for (const z of [0.42, -0.42]) a.cylindre(0.09, 0.075, 0.7, F, [c * 0.22, 0.08, z], {}, 7).cylindre(0.085, 0.095, 0.1, "#4d4556", [c * 0.22, 0, z], {}, 7); }
  return groupe(a.mesh());
}

/** La présence de Dieu : jamais un visage ni un corps, seulement une lumière. */
export function lumiere(haut = 9, rayon = 1.5) {
  const tout = new Group();
  const couche = (r: number, force: number, couleur: string) => {
    const uniforms = { c: { value: new Color(couleur) }, o: { value: force } };
    // Plus le regard rase le bord, plus la lumière s'efface : pas de contour dur.
    const mesh = new Mesh(new CylinderGeometry(r * 0.35, r, haut, 40, 1, true), new ShaderMaterial({
      transparent: true, depthWrite: false, side: FrontSide, blending: AdditiveBlending, uniforms,
      vertexShader: "varying vec3 n,v;varying float h;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;h=uv.y;gl_Position=projectionMatrix*p;}",
      fragmentShader: "uniform vec3 c;uniform float o;varying vec3 n,v;varying float h;void main(){vec3 a=normalize(vec3(n.x,0.,n.z)),b=normalize(vec3(v.x,0.,v.z));float f=pow(max(dot(a,b),0.),2.2);gl_FragColor=vec4(c,o*f*(.25+.75*h));\n#include <colorspace_fragment>\n}",
    }));
    mesh.position.y = haut / 2;
    tout.add(mesh);
    return { force, o: uniforms.o };
  };
  const couches = [couche(rayon * 1.15, 0.34, "#ffb52e"), couche(rayon * 0.75, 0.4, "#ffcf5a"), couche(rayon * 0.4, 0.55, "#fff0b8")];
  const nombre = 70;
  const places = new BufferAttribute(new Float32Array(nombre * 3), 3);
  const grains = new Points(
    new BufferGeometry().setAttribute("position", places),
    new PointsMaterial({ color: "#fff0b0", size: 0.13, transparent: true, depthWrite: false, blending: AdditiveBlending, map: rond(), fog: false }),
  );
  grains.frustumCulled = false;
  const sol = new Mesh(new CircleGeometry(rayon * 1.7, 40).rotateX(-Math.PI / 2), new MeshBasicMaterial({ map: rond(), color: "#ffb93e", transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }));
  sol.position.y = 0.03;
  const lampe = new PointLight("#ffe0a0", 0, 13, 1.3);
  lampe.position.y = 3.4;
  tout.add(grains, sol, lampe);
  /** `force` va de 0 (éteinte) à 1. */
  const animer = (t: number, force: number) => {
    // La lampe reste dans la scène : en ajouter une ferait recompiler toutes les matières.
    for (const objet of tout.children) if (objet !== lampe) objet.visible = force > 0.01;
    lampe.intensity = 26 * force;
    grains.material.opacity = 0.95 * force;
    sol.material.opacity = 0.7 * force;
    couches.forEach(({ force: f, o }, i) => { o.value = f * force * (0.88 + 0.12 * Math.sin(t * 1.3 + i * 2)); });
    for (let i = 0; i < nombre; i++) {
      const v = (i / nombre + t * (0.03 + (i % 5) * 0.006)) % 1;
      const a = i * 2.4 + t * 0.25;
      const r = rayon * (0.2 + 0.75 * ((i * 0.618) % 1)) * (1 - v * 0.55);
      places.setXYZ(i, Math.sin(a) * r, v * haut * 0.85, Math.cos(a) * r);
    }
    places.needsUpdate = true;
  };
  animer(0, 0);
  return { tout, animer };
}

let texture: CanvasTexture | undefined;
/** Une tache ronde et floue. */
export function rond() {
  if (texture) return texture;
  const toile = document.createElement("canvas");
  toile.width = toile.height = 64;
  const c = toile.getContext("2d")!;
  const fondu = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  fondu.addColorStop(0, "#fff");
  fondu.addColorStop(0.35, "rgba(255,255,255,.55)");
  fondu.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = fondu;
  c.fillRect(0, 0, 64, 64);
  return (texture = new CanvasTexture(toile));
}

/** Respiration, et gestes de celui qui parle. `i` décale chacun. */
export function animer(p: Personnage, t: number, i: number, parle: boolean, calme: boolean) {
  if (calme) return;
  p.parle += ((parle ? 1 : 0) - p.parle) * 0.12;
  const [k, s] = [p.parle, t + i * 1.7];
  p.dedans.scale.y = 1 + Math.sin(s * 2) * 0.012;
  p.dedans.position.y = Math.abs(Math.sin(t * 5)) * 0.05 * k;
  p.tete.rotation.set(Math.sin(t * 6) * 0.06 * k, Math.sin(s * 0.6) * 0.14 * (1 - k), Math.sin(s * 0.9) * 0.03 + Math.sin(t * 3) * 0.05 * k);
  p.gauche.rotation.x = p.repos[0] + (p.salue ? Math.sin(s * 1.6) * 0.04 : Math.sin(s * 1.3) * 0.05 + (-0.9 + Math.sin(t * 4) * 0.3) * k);
  if (p.salue) p.droite.rotation.z = -2.2 + Math.sin(t * (4 + k * 4)) * (0.1 + 0.25 * k);
  else p.droite.rotation.x = p.repos[1] + Math.sin(t * 3.4) * 0.14 * k;
}
