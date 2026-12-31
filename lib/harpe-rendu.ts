import {
  AdditiveBlending, Color, DirectionalLight, HemisphereLight, IcosahedronGeometry, MathUtils, Mesh, MeshBasicMaterial, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera, PointLight, Scene,
  SphereGeometry, Sprite, SpriteMaterial, Vector3, WebGLRenderer,
} from "three";
import { SOIRS } from "./harpe.ts";
import { alea, Chantier, place } from "./muraille-formes.ts";
import { agneau, animer, flamme, homme, rond } from "./muraille-personnages.ts";

/** La salle du roi en 3D : Saül et son trouble, David et sa harpe, l'agneau. */

export interface Zone { x: number; y: number; l: number; h: number }
export interface VueHarpe {
  soir: number;
  /** De 0 à 1. */
  paix: number;
  /** Poitrine du roi, de 0 (vide) à 1 (pleine). `null` hors de l'épreuve du souffle. */
  souffle: number | null;
  joue: boolean;
  /** Partie de l'écran que la harpe ne cache pas, en pixels. */
  libre: Zone;
}
export interface RenduHarpe {
  peindre(vue: VueHarpe, maintenant: number): void;
  /** Une note part de la harpe et chasse un peu l'ombre. */
  envoyer(couleur: string): void;
  lever(): void;
  /** `cote` : -1 ou 1, le côté où David saute. */
  lancer(cote: number, planter: () => void): void;
  reprendre(): void;
  detruire(): void;
}

const lance = () => new Chantier().cylindre(0.035, 0.035, 2.1, "#8a5a30", [0, -0.9, 0], {}, 7).cone(0.1, 0.36, "#dfe6f0", [0, 1.18, 0], {}, 4).cylindre(0.055, 0.055, 0.1, "#ffc629", [0, 1.12, 0], {}, 8).mesh();
const saul = (trouble: boolean) => homme({ robe: "#2f7f95", bord: "#ffc629", ceinture: "#ffc629", manteau: "#a92f4a", barbe: "#4a2c1c", cheveux: "#4a2c1c", coiffe: "couronne", objet: lance, sourcils: trouble ? 0.075 : 0 });
const ou = { roi: [1.3, 0.4, -1.95], david: [-1.5, 0, 0.2] } as const;

function lyre() {
  const a = new Chantier().boite(0.5, 0.17, 0.16, "#c9822e", [0, 0, 0]).boite(0.54, 0.05, 0.18, "#ffc629", [0, 0.15, 0]);
  for (const c of [-1, 1]) a.trait([c * 0.21, 0.12, 0], [c * 0.33, 0.45, 0], 0.075, "#c9822e").trait([c * 0.33, 0.43, 0], [c * 0.27, 0.8, 0], 0.07, "#c9822e");
  a.trait([-0.4, 0.8, 0], [0.4, 0.8, 0], 0.075, "#e0a13a");
  for (let i = -2; i < 3; i++) a.trait([i * 0.07, 0.16, 0.03], [i * 0.095, 0.8, 0.03], 0.016, "#fff6e0");
  return a.mesh();
}

function salle() {
  const s = new Chantier();
  const murs = ["#c79a72", "#bd8f68", "#d2a67c", "#b5865f"];
  for (let i = -8; i < 8; i++) for (let j = -4; j < 6; j++) s.boite(1.46, 0.2, 1.46, (i + j) % 2 ? "#e2bd8f" : "#d3a878", [i * 1.5 + 0.75, -0.2, j * 1.5]);
  s.boite(24, 0.2, 14, "#d3a878", [0, -0.2, 15]).boite(26, 8, 0.1, "#8a6248", [0, 0, -4.5]);
  for (let r = 0; r < 13; r++) for (let i = 0; i < 18; i++) {
    const x = i * 1.35 - 11.5 + (r % 2) * 0.6;
    if (Math.abs(Math.abs(x) - 3.7) > 1.05 || r < 4 || r > 8) s.boite(1.3, 0.51, 0.4, murs[Math.floor(alea(r * 31 + i) * 4)], [x, r * 0.55, -4.3]);
  }
  for (const x of [-3.7, 3.7]) s.boite(2.3, 0.18, 0.7, "#f0d4a4", [x, 2.05, -4.1]).boite(2.3, 0.2, 0.6, "#f0d4a4", [x, 4.9, -4.1]);
  for (const x of [-6, 6]) for (const z of [-3, 1]) s.cylindre(0.45, 0.65, 0.45, "#a04a3a", [x, 0, z], {}, 12).cylindre(0.34, 0.4, 5, "#f3dcb4", [x, 0.4, z], {}, 12).cylindre(0.7, 0.36, 0.6, "#a04a3a", [x, 5.2, z], {}, 12);
  // L'estrade et le trône.
  s.boite(3.4, 0.2, 2.5, "#f0d4a4", [1.35, 0, -2.3]).boite(2.7, 0.2, 2, "#fbe6c2", [1.35, 0.2, -2.5])
    .boite(1.5, 0.5, 0.9, "#c9822e", [1.35, 0.4, -3]).boite(1.5, 2.5, 0.2, "#c9822e", [1.35, 0.4, -3.5]).boite(1.15, 2, 0.1, "#a92f4a", [1.35, 0.75, -3.37])
    .boule(0.2, "#ffc629", [0.68, 3, -3.5]).boule(0.2, "#ffc629", [2.02, 3, -3.5]).boule(0.24, "#ffc629", [1.35, 3.05, -3.5]);
  // Le tapis.
  [[1.9, "#a92f4a"], [1.6, "#d4574a"], [1.05, "#ffc629"], [0.9, "#d4574a"]].forEach(([r, c], i) => s.cylindre(r as number, r as number, 0.03 + i * 0.01, c as string, [ou.david[0], 0, ou.david[2]], {}, 28));
  s.cylindre(0.3, 0.22, 0.45, "#b5633a", [3.6, 0, -2.6], {}, 10).cylindre(0.2, 0.3, 0.2, "#b5633a", [3.6, 0.45, -2.6], {}, 10);
  return s.mesh();
}

/** Le ciel aux fenêtres : du couchant à la nuit, puis l'aube du dernier soir. */
const CIELS = ["#ff9d6b", "#f0786a", "#a85a9a", "#5a4a9c", "#2f3a86", "#25306f", "#1d2660", "#25306f", "#3d4a96", "#6a5fae", "#b98bc4", "#ffd29a"];

/** Lève une erreur si l'appareil n'affiche pas la 3D. */
export function afficherHarpe(hote: HTMLElement, calme: boolean): RenduHarpe {
  const rendu = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const toile = rendu.domElement;
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = PCFShadowMap;
  toile.setAttribute("aria-hidden", "true");
  hote.append(toile);
  const scene = new Scene();
  scene.background = new Color("#5a3d5c");
  const camera = new PerspectiveCamera(34, 1, 0.3, 100);
  const taille = { l: 0, h: 0 };
  const mesurer = () => {
    [taille.l, taille.h] = [hote.clientWidth, hote.clientHeight];
    if (taille.l > 0 && taille.h > 0) rendu.setSize(taille.l, taille.h, false);
  };
  mesurer();
  const surTaille = new ResizeObserver(mesurer);
  surTaille.observe(hote);

  const [sombre, clair] = [new Color("#8f86e0"), new Color("#fff2da")];
  const air = new HemisphereLight(sombre, "#6a4a70", 1.3);
  const soleil = new DirectionalLight("#ffd9a8", 1);
  soleil.position.set(-7, 13, 12);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(1024, 1024);
  soleil.shadow.normalBias = 0.05;
  Object.assign(soleil.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 });
  const vitre = new MeshBasicMaterial({ color: CIELS[0] });
  const fenetres = [-3.7, 3.7].map((x) => {
    const mesh = new Mesh(new Chantier().boite(1.9, 2.8, 0.1, "#ffffff", [x, 2.15, -4.38]).assembler(), vitre);
    return mesh;
  });
  scene.add(air, soleil, salle(), ...fenetres);
  const torches = [-1.45, 5.3].map((x) => {
    const feu = place(flamme(), x, 3.1, -3.75, 0, 1.3);
    const lueur = new PointLight("#ffb066", 9, 8, 1.4);
    lueur.position.set(x, 3.3, -3.2);
    scene.add(feu, lueur, place(new Chantier().cylindre(0.09, 0.05, 0.5, "#6b4423", [0, 0, 0], {}, 7).mesh(), x, 2.55, -3.75));
    return feu;
  });

  // Deux fois le roi : troublé, puis apaisé.
  const rois = [saul(true), saul(false)];
  for (const { tout } of rois) scene.add(place(tout, ...ou.roi, -24, 1.16));
  const david = homme({ peau: "#c78a58", robe: "#fbe9c4", bord: "#e5432a", ceinture: "#e5432a", cheveux: "#8f431d" });
  david.tete.add(new Chantier().cylindre(0.4, 0.4, 0.09, "#3fb6c9", [0, 0.47, -0.02], { tourne: [-8, 0, 0] }, 14).mesh());
  david.dedans.add(place(lyre(), 0.02, 0.62, 0.52));
  const petit = agneau();
  scene.add(place(david.tout, ...ou.david, 34, 0.92), place(petit.tout, -2.75, 0, 0.75, 24, 0.72));

  // L'ombre qui trouble le roi : une fumée violette, sans visage.
  const bouffees = ["#4a2f86", "#5d3a9c", "#3a2570"].map((color) => new MeshLambertMaterial({ color, transparent: true, opacity: 0.6, flatShading: true, depthWrite: false }));
  const boule = new IcosahedronGeometry(0.42, 1);
  const fumee = Array.from({ length: 20 }, (_, i) => new Mesh(boule, bouffees[i % 3]));
  const bille = new SphereGeometry(0.1, 10, 8);
  const notes = Array.from({ length: 14 }, () => {
    const halo = new Sprite(new SpriteMaterial({ map: rond(), transparent: true, depthWrite: false, blending: AdditiveBlending }));
    halo.scale.setScalar(0.9);
    const mesh = new Mesh(bille, new MeshBasicMaterial());
    mesh.add(halo);
    mesh.visible = false;
    return { mesh, halo, vie: 1 };
  });
  const jetee = lance();
  jetee.visible = false;
  scene.add(...fumee, ...notes.map(({ mesh }) => mesh), jetee);

  const [depart, arrivee, haut, direction] = [new Vector3(), new Vector3(), new Vector3(0, 1, 0), new Vector3()];
  let vol: { age: number; plantee: boolean; planter: () => void } | null = null;
  let [precedent, paix, recul, bras, levee, ecart, but, prochaine] = [0, 0, 0, 0, 0, 0, 0, 0];

  const cadrer = (z: Zone) => {
    const { l, h } = taille;
    const centre = [-0.5, 1.62, -0.6] as const;
    const loin = h / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)) * Math.max(8, Math.min(z.l / 6.7, z.h / 3.9)));
    camera.aspect = l / h;
    camera.position.set(centre[0], centre[1] + Math.sin(0.15) * loin, centre[2] + Math.cos(0.15) * loin);
    camera.lookAt(...centre);
    camera.setViewOffset(l, h, l / 2 - (z.x + z.l / 2), h / 2 - (z.y + z.h / 2), l, h);
  };

  return {
    envoyer(couleur) {
      const note = notes[prochaine = (prochaine + 1) % notes.length];
      note.vie = 0;
      note.mesh.visible = true;
      note.mesh.material.color.set(couleur);
      note.halo.material.color.set(couleur);
    },
    lever() {
      levee = 1;
    },
    lancer(cote, planter) {
      const [tenue] = rois.filter(({ tout }) => tout.visible).map(({ objet }) => objet!);
      tenue.getWorldPosition(depart);
      depart.y += 0.5;
      arrivee.set(ou.david[0] - cote * 0.15, 0.62, 0.3);
      but = cote * 0.95;
      levee = 0;
      for (const { objet } of rois) objet!.visible = false;
      jetee.visible = true;
      vol = { age: 0, plantee: false, planter };
    },
    reprendre() {
      but = levee = 0;
      jetee.visible = false;
      vol = null;
      for (const { objet } of rois) objet!.visible = true;
    },
    peindre({ soir, paix: voulue, souffle, joue, libre }, t) {
      const dt = Math.min(0.05, Math.max(0, t - precedent));
      precedent = t;
      paix += (voulue - paix) * Math.min(1, dt * 2.5);
      recul *= 1 - Math.min(1, dt * 3);
      bras += (levee - bras) * Math.min(1, dt * 8);
      vitre.color.set(CIELS[Math.min(soir, SOIRS - 1)]);
      air.color.copy(sombre).lerp(clair, paix);
      air.intensity = 1.35 + paix * 0.85;
      soleil.intensity = 0.9 + paix * 1.4;
      rois.forEach((roi, i) => {
        roi.tout.visible = (i === 1) === paix > 0.6;
        animer(roi, t, 1, false, calme);
        const trouble = 1 - paix;
        if (!calme) roi.tete.rotation.set(0.16 * trouble, roi.tete.rotation.y, Math.sin(t * 5) * 0.1 * trouble);
        // La main au front, puis le bras redescend.
        roi.gauche.rotation.set(-0.4 - 2.1 * trouble, 0, 0.25 - 0.75 * trouble);
        roi.droite.rotation.set(-0.75 - bras * 1.5, 0, -0.24);
        const s = souffle ?? 0;
        roi.dedans.scale.set(1 + s * 0.09, souffle === null ? roi.dedans.scale.y : 1 + s * 0.05, 1 + s * 0.09);
      });
      animer(david, t, 0, false, calme);
      animer(petit, t, 2, joue, calme);
      const gratte = joue && !calme ? 0.1 : 0;
      david.gauche.rotation.set(-1.25 + Math.sin(t * 3) * gratte, 0, -0.35);
      david.droite.rotation.set(-1.3 + Math.cos(t * 3.4) * gratte, 0, 0.35);
      ecart += (but - ecart) * Math.min(1, dt * 11);
      david.tout.position.set(ou.david[0] + ecart, Math.abs(Math.sin((ecart * Math.PI) / 0.95)) * 0.4, ou.david[2] + Math.abs(ecart) * 0.25);
      fumee.forEach((mesh, i) => {
        const a = i * 2.4 + (calme ? 0 : t * (0.7 + (i % 4) * 0.18));
        const r = (0.62 + (i % 5) * 0.14) * (1 + recul * 0.5);
        const gros = (1 - paix * 1.08) * (0.75 + (i % 3) * 0.28) * (1 - recul * 0.35);
        mesh.visible = gros > 0.03;
        mesh.position.set(ou.roi[0] + Math.cos(a) * r, 1.35 + ((i * 0.37) % 1) * 2.1 + (calme ? 0 : Math.sin(t * 1.4 + i) * 0.1), ou.roi[2] - 0.15 + Math.sin(a) * r * 0.75);
        mesh.scale.setScalar(Math.max(0.001, gros));
        mesh.rotation.y = a;
      });
      for (const note of notes) {
        if (note.vie >= 1) continue;
        note.vie = Math.min(1, note.vie + dt * 1.5);
        const e = note.vie ** 2 * (3 - 2 * note.vie);
        note.mesh.position.set(-1.3 + 2.6 * e, 1.05 + 1.4 * e + Math.sin(e * Math.PI) * 0.7, 0.75 - 2.4 * e);
        note.mesh.scale.setScalar(1 + Math.sin(e * Math.PI) * 0.6);
        if (note.vie === 1) {
          note.mesh.visible = false;
          recul = Math.min(1, recul + 0.45);
        }
      }
      if (vol && !vol.plantee) {
        vol.age = Math.min(1, vol.age + dt * 2.6);
        jetee.position.lerpVectors(depart, arrivee, vol.age);
        jetee.quaternion.setFromUnitVectors(haut, direction.subVectors(arrivee, depart).normalize());
        if (vol.age === 1) {
          vol.plantee = true;
          vol.planter();
        }
      }
      if (!calme) torches.forEach((feu, i) => { feu.scale.y = 1.3 + Math.sin(t * 9 + i * 2) * 0.2; });
      if (taille.l === 0 || taille.h === 0) return;
      cadrer(libre);
      rendu.render(scene, camera);
    },
    detruire() {
      surTaille.disconnect();
      scene.traverse((objet) => {
        if (objet instanceof Mesh) objet.geometry.dispose();
      });
      rendu.dispose();
      rendu.forceContextLoss();
      toile.remove();
    },
  };
}
