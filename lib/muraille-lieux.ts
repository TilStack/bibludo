import {
  BackSide, BufferGeometry, Color, DirectionalLight, Float32BufferAttribute, HemisphereLight, Mesh, MeshBasicMaterial, PointLight, Points, PointsMaterial, type Object3D, type Scene, SphereGeometry,
} from "three";
import { alea, Chantier, groupe, place } from "./muraille-formes.ts";
import { flamme, rond } from "./muraille-personnages.ts";

/** Les lieux de « Bâtis la muraille » : le palais de Suse, la terrasse, Jérusalem en ruines, la muraille. */

export const PIERRE = ["#f3e6c8", "#efdfbd", "#e4d1a9", "#d9c49c", "#ead7b2"];
const SUIE = ["#8f8577", "#a4957f", "#b9a88c", "#7a7068"];

/** Un ciel en dégradé, avec des étoiles la nuit. */
export function ciel(scene: Object3D, haut: string, bas: string, etoiles = 0) {
  const sphere = new SphereGeometry(90, 24, 16);
  const places = sphere.getAttribute("position");
  const [h, b, couleur] = [new Color(haut), new Color(bas), new Color()];
  const couleurs: number[] = [];
  for (let i = 0; i < places.count; i++) {
    couleur.copy(b).lerp(h, Math.max(0, Math.min(1, places.getY(i) / 34)));
    couleurs.push(couleur.r, couleur.g, couleur.b);
  }
  sphere.setAttribute("color", new Float32BufferAttribute(couleurs, 3));
  scene.add(new Mesh(sphere, new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthWrite: false })));
  if (etoiles === 0) return;
  const points = Array.from({ length: etoiles }, (_, i) => {
    const a = alea(i) * Math.PI * 2;
    const y = 0.06 + alea(i + 500) * 0.9;
    const r = Math.sqrt(1 - y * y);
    return [Math.sin(a) * r * 80, y * 80, Math.cos(a) * r * 80];
  }).flat();
  scene.add(new Points(
    new BufferGeometry().setAttribute("position", new Float32BufferAttribute(points, 3)),
    new PointsMaterial({ color: "#fff3cf", size: 0.75, map: rond(), transparent: true, depthWrite: false, fog: false }),
  ));
}

interface Lumieres { ciel: string; sol: string; force: number; soleil: string; puissance: number; direction: readonly [number, number, number]; taille: number }
export function eclairer(scene: Scene, { ciel: haut, sol, force, soleil: couleur, puissance, direction, taille }: Lumieres) {
  const soleil = new DirectionalLight(couleur, puissance);
  soleil.position.set(...direction).multiplyScalar(2);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(1536, 1536);
  soleil.shadow.normalBias = 0.05;
  Object.assign(soleil.shadow.camera, { left: -taille, right: taille, top: taille, bottom: -taille, near: 1, far: 70 });
  const voute = new HemisphereLight(haut, sol, force);
  scene.add(voute, soleil);
  return { voute, soleil };
}

/* La muraille. Une rangée = deux parements de pierres irrégulières. */
interface OptionsRangee { h?: number; ep?: number; couleurs?: readonly string[]; graine?: number; garde?: (x: number) => boolean; dans?: Chantier }
export function rangee(l: number, y: number, { h = 0.42, ep = 0.9, couleurs = PIERRE, graine = 1, garde = () => true, dans: a = new Chantier() }: OptionsRangee = {}) {
  let x = -l / 2, n = 0;
  if (Math.round(graine) % 2) x -= 0.25;
  while (x < l / 2 - 0.05) {
    const w = 0.55 + alea(graine + n * 3.1) * 0.35, de = Math.max(x, -l / 2), a2 = x + w > l / 2 - 0.25 ? l / 2 : x + w, L = a2 - de, cx = (de + a2) / 2;
    if (garde(cx)) a.boite(L - 0.035, h - 0.03, ep * (0.95 + alea(graine + n) * 0.08), couleurs[Math.floor(alea(graine * 7 + n * 5) * couleurs.length)], [cx, y, 0], { tourne: [0, (alea(n + graine) - 0.5) * 2, 0] });
    x = a2 === l / 2 ? l : a2; n++;
  }
  return a;
}
export function creneaux(l: number, y: number, ep = 0.9) {
  const a = new Chantier().boite(l, 0.1, ep + 0.08, "#d9c49c", [0, y, 0]), n = Math.max(2, Math.round(l / 0.75));
  for (let i = 0; i < n; i++) { const x = -l / 2 + (i + 0.5) * (l / n); a.boite((l / n) * 0.58, 0.36, 0.26, PIERRE[i % 2], [x, y + 0.1, ep / 2 - 0.1]).boite((l / n) * 0.58, 0.22, 0.2, PIERRE[2], [x, y + 0.1, -ep / 2 + 0.08]); }
  return a;
}
export function ruine(l: number, haut: number, graine: number, ep = 0.9) {
  const a = new Chantier(), h = 0.42, profil = (x: number) => haut * (0.25 + 0.75 * alea(graine + Math.round(x * 1.3))) ;
  for (let r = 0; r * h < haut; r++) rangee(l, r * h, { h, ep, couleurs: SUIE, graine: graine + r, garde: (x) => r * h < profil(x), dans: a });
  for (let i = 0; i < l * 3; i++) a.boite(0.25 + alea(i + graine) * 0.35, 0.2 + alea(i * 2 + graine) * 0.2, 0.3, SUIE[i % 4], [(alea(i * 3 + graine) - 0.5) * l, 0, (alea(i * 5 + graine) - 0.5) * 2.4], { tourne: [alea(i) * 25, alea(i * 7) * 180, alea(i + 3) * 25] });
  return a;
}
export const drapeau = (c = "#e5432a") => new Chantier().cylindre(0.03, 0.04, 1.3, "#8a5a30", [0, 0, 0], {}, 6).plaque([[0, 0], [0.75, -0.18], [0, -0.42]], 0.03, c, [0.02, 1.25, 0]).boule(0.06, "#ffc629", [0, 1.33, 0]).mesh();

export const maison = (g: number, h = 1.1) => {
  const c = ["#fbe9c6", "#f6d9b0", "#fff3dc", "#f2cfa4"][g % 4], l = 1.15 + alea(g) * 0.4, p = 1.05 + alea(g + 9) * 0.3, a = new Chantier().boite(l, h, p, c, [0, 0, 0]).boite(l + 0.1, 0.1, p + 0.1, "#d9b483", [0, h, 0]);
  for (const s of [-1, 1]) a.boite(0.09, 0.16, p + 0.1, c, [s * l / 2, h + 0.1, 0]).boite(l, 0.16, 0.09, c, [0, h + 0.1, s * p / 2]);
  a.boite(0.3, 0.56, 0.06, "#8a5a30", [-l * 0.2, 0, p / 2 + 0.01]).boite(0.22, 0.22, 0.05, "#4a6fa8", [l * 0.24, h * 0.5, p / 2 + 0.01]).boite(0.05, 0.22, 0.22, "#4a6fa8", [l / 2 + 0.01, h * 0.5, 0]);
  if (g % 3 === 0) a.boite(0.6, 0.05, 0.5, ["#e5432a", "#3fb6c9"][g % 2], [-l * 0.2, 0.68, p / 2 + 0.22], { tourne: [16, 0, 0] });
  if (g % 3 === 1) a.boite(l * 0.5, 0.55, p * 0.6, c, [l * 0.2, h + 0.1, 0]).boite(l * 0.55, 0.08, p * 0.66, "#d9b483", [l * 0.2, h + 0.65, 0]);
  if (g % 3 === 2) a.cylindre(0.12, 0.09, 0.22, "#c0683a", [l * 0.25, h + 0.1, 0.1], {}, 8).cylindre(0.1, 0.08, 0.16, "#d98a50", [l * 0.05, h + 0.1, -0.2], {}, 8);
  return a.mesh();
};
export const cypres = () => new Chantier().cylindre(0.07, 0.09, 0.25, "#8a5a30", [0, 0, 0], {}, 6).cone(0.3, 1.7, "#3f8f55", [0, 0.2, 0], {}, 7).cone(0.22, 1.1, "#5dae5b", [0.04, 0.9, 0.03], {}, 7).mesh();
export function temple() {
  const B = "#fff8e8", O = "#ffc629", a = new Chantier().boite(3.4, 0.22, 4.4, "#e4d1a9", [0, 0, 0]).boite(3, 0.22, 4, "#efdfbd", [0, 0.22, 0]).boite(2.2, 2.2, 2.7, B, [0, 0.44, -0.45]).boite(2.45, 0.2, 2.95, O, [0, 2.64, -0.45]).boite(2.6, 0.34, 0.7, B, [0, 2.3, 1.05]).boite(2.7, 0.14, 0.8, O, [0, 2.64, 1.05]);
  for (const x of [-1.05, -0.4, 0.4, 1.05]) a.cylindre(0.13, 0.15, 1.7, B, [x, 0.5, 1.2], {}, 10).cylindre(0.2, 0.14, 0.16, O, [x, 2.16, 1.2], {}, 10).cylindre(0.19, 0.19, 0.1, O, [x, 0.44, 1.2], {}, 10);
  a.boite(0.62, 1.4, 0.08, "#8b3fa8", [0, 0.44, 0.92]).boite(0.08, 1.4, 0.1, O, [-0.34, 0.44, 0.93]).boite(0.08, 1.4, 0.1, O, [0.34, 0.44, 0.93]).boite(0.8, 0.08, 0.1, O, [0, 1.84, 0.93]);
  for (let i = 0; i < 6; i++) a.cone(0.06, 0.16, O, [-1.1 + i * 0.44, 2.84, 0.9], {}, 4);
  for (const c of [-1, 1]) for (const z of [-1.3, -0.5, 0.3]) a.boite(0.05, 0.5, 0.24, "#f2cfa4", [c * 1.11, 1.4, z]);
  return a.mesh();
}

/** Suse : briques bleues, lions d'or, colonnes. */
export function palais(trone: boolean) {
  const s = new Chantier();
  s.boite(30, 0.1, 18, "#d9b98a", [0, -0.24, 2]).boite(28, 7, 0.1, "#1f5f9c", [0, 0, -5.35]);
  for (let i = -9; i < 9; i++) for (let j = -4; j < 7; j++) s.boite(1.46, 0.2, 1.46, (i + j) % 2 ? "#f4e2c2" : "#e7cba0", [i * 1.5 + 0.75, -0.2, j * 1.5]);
  s.boite(2.6, 0.03, 9.6, "#b02a3c", [0, 0, 1]).boite(2.2, 0.035, 9.6, "#cf3d44", [0, 0, 1]);
  for (let i = 0; i < 9; i++) s.boite(0.4, 0.04, 0.4, "#ffc629", [0, 0, -3 + i], { tourne: [0, 45, 0] });
  const BL = ["#2f7fc4", "#3a8fd2", "#276fb2", "#3f9ad8"];
  for (let r = 0; r < 12; r++) for (let i = 0; i < 28; i++) s.boite(0.97, 0.47, 0.4, r === 1 || r === 8 ? (i % 2 ? "#ffc629" : "#f6f1e4") : BL[Math.floor(alea(r * 31 + i) * 4)], [i - 13.5 + (r % 2) * 0.12, r * 0.5, -5.2]);
  for (const x of [-6.2, -3.7, 3.7, 6.2]) lion(s, x, 1.7, -4.98, x > 0 ? -1 : 1);
  s.boite(28.4, 0.5, 0.7, "#ffc629", [0, 6, -5.2]);
  for (let i = 0; i < 18; i++) s.boite(0.8, 0.45, 0.5, "#f6d27a", [i * 1.55 - 13.2, 6.5, -5.2]);
  for (const x of [-5, 5]) for (const z of [-3, 1.4]) s.cylindre(0.5, 0.75, 0.5, "#c23a4a", [x, 0, z], {}, 14).cylindre(0.36, 0.44, 4.9, "#fff3dc", [x, 0.5, z], {}, 14).cylindre(0.42, 0.42, 0.16, "#ffc629", [x, 4.7, z], {}, 14).cylindre(0.75, 0.38, 0.6, "#c23a4a", [x, 5.2, z], {}, 14).boite(1.7, 0.35, 1.2, "#ffc629", [x, 5.8, z]);
  for (const x of [-3, 3]) s.cylindre(0.4, 0.28, 0.5, "#c0683a", [x, 0, -4], {}, 10).boule(0.42, "#69b765", [x, 0.95, -4]).boule(0.3, "#83cf74", [x + 0.2, 1.25, -3.9]);
  if (trone) s.boite(4, 0.25, 2.6, "#efdfbd", [0, 0, -3.4]).boite(3.2, 0.25, 2.1, "#fff3dc", [0, 0.25, -3.5]).boite(1.3, 0.5, 1, "#ffc629", [0, 0.5, -3.7]).boite(1.3, 2.2, 0.22, "#ffc629", [0, 0.5, -4.2]).boite(1, 1.8, 0.1, "#7a3fa0", [0, 0.8, -4.06]).boule(0.22, "#e5432a", [0, 2.8, -4.2]).boite(0.18, 0.5, 0.9, "#e0a91a", [-0.62, 1, -3.7]).boite(0.18, 0.5, 0.9, "#e0a91a", [0.62, 1, -3.7]);
  return s.mesh();
}
function lion(a: Chantier, x: number, y: number, z: number, s: number) {
  const O = "#ffc629", M = "#e08a2a";
  a.boite(1.3, 0.55, 0.08, O, [x, y, z]).boule(0.38, M, [x + s * 0.65, y + 0.55, z], { echelle: [1, 1, 0.3] }).boule(0.22, O, [x + s * 0.72, y + 0.55, z + 0.1], { echelle: [1, 1, 0.4] });
  for (const p of [-0.52, -0.3, 0.3, 0.52]) a.boite(0.14, 0.45, 0.08, O, [x + p, y - 0.42, z]);
  a.trait([x - s * 0.62, y + 0.45, z], [x - s * 0.95, y + 0.85, z], 0.08, O).boule(0.1, M, [x - s * 0.96, y + 0.9, z]);
}
export function terrasse() {
  const s = new Chantier().boite(24, 0.1, 16, "#6f6fa8", [0, -0.36, 1]); for (let i = -8; i < 8; i++) for (let j = -3; j < 6; j++) s.boite(1.46, 0.3, 1.46, (i + j) % 2 ? "#8f8fc4" : "#8080b8", [i * 1.5 + 0.75, -0.3, j * 1.5]);
  s.boite(18, 0.25, 0.6, "#a9a5d6", [0, 0, -4.2]).boite(18, 0.2, 0.7, "#c2bde6", [0, 0.95, -4.2]);
  for (let i = 0; i < 18; i++) s.cylindre(0.13, 0.18, 0.7, "#a9a5d6", [i - 8.5, 0.25, -4.2], {}, 8);
  for (const x of [-5.4, 5.4]) s.cylindre(0.5, 0.7, 0.4, "#6a5fa8", [x, 0, -3.2], {}, 12).cylindre(0.34, 0.42, 5, "#b9b4e2", [x, 0.4, -3.2], {}, 12).cylindre(0.7, 0.36, 0.5, "#6a5fa8", [x, 5.4, -3.2], {}, 12);
  for (const x of [-3.6, 3.6]) s.cylindre(0.42, 0.28, 0.6, "#8d5a6a", [x, 0, -3.3], {}, 10).cone(0.42, 1.8, "#3f7a6a", [x, 0.6, -3.3], {}, 7);
  for (let i = 0; i < 16; i++) { const h = 1.4 + alea(i) * 2.6; s.boite(1.7, h, 1.5, ["#4a4688", "#544f96", "#3f3b7a"][i % 3], [i * 2.1 - 16, -2.5, -13 - alea(i + 4) * 5]); if (i % 2) s.boite(0.3, 0.4, 0.1, "#ffd87a", [i * 2.1 - 16, h - 3.4, -12.2 - alea(i + 4) * 5]); }
  s.boite(1.7, 0.05, 1.3, "#b0445a", [-0.2, 0, 0.6]);
  return s.mesh();
}
export function collines(c1: string, c2: string, c3: string) {
  const a = new Chantier(); for (let i = 0; i < 11; i++) a.boule(5 + alea(i) * 4, [c1, c2, c3][i % 3], [i * 7 - 35, -3 + alea(i + 3) * 1.2, -26 - alea(i + 8) * 9], { echelle: [1.4, 0.9, 1] }, 2);
  const m = a.mesh(); m.castShadow = false; return m;
}
export function lampadaire() {
  const feu = place(flamme(), 0, 1.35, 0, 0, 1.3);
  feu.name = "flamme";
  const lampe = new PointLight("#ffb066", 9, 9, 1.4);
  lampe.position.y = 1.9;
  return groupe(new Chantier().cylindre(0.06, 0.09, 1.2, "#6b4423", [0, 0, 0], {}, 6).cylindre(0.22, 0.1, 0.2, "#8a5a30", [0, 1.15, 0], {}, 8).mesh(), feu, lampe);
}
