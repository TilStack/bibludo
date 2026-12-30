import {
  BoxGeometry, Color, DynamicDrawUsage, Fog, Group, IcosahedronGeometry, InstancedMesh, MathUtils, Matrix4, Mesh, MeshBasicMaterial, type Object3D, PCFShadowMap, PerspectiveCamera, Scene,
  SphereGeometry, Vector3, WebGLRenderer,
} from "three";
import { alea, Chantier, groupe, place } from "./muraille-formes.ts";
import * as lieux from "./muraille-lieux.ts";
import * as gens from "./muraille-personnages.ts";
import { ambianceDe, dernierePlace, type Evenement, PIERRE, PIERRES, PORTES, type Qui, SUSPENDUE, type Tour } from "./muraille.ts";

export type Vue = { genre: "histoire"; scene: number; parle: Qui } | { genre: "tour"; partie: Tour };

export interface Rendu {
  /** `bas` : pixels cachés par la bulle. L'action reste au-dessus. */
  peindre(vue: Vue, maintenant: number, bas: number): void;
  reagir(evenement: Evenement, partie: Tour): void;
  detruire(): void;
}

interface Cadre {
  centre: [number, number, number];
  /** Ce qui doit tenir dans l'écran. */
  largeur: number; hauteur: number;
  tour: number; pente: number;
}
interface Decor<V extends Vue> { scene: Scene; cadre: Cadre; animer(vue: V, t: number, dt: number): void }

const flammesDe = (scene: Object3D) => {
  const flammes: Object3D[] = [];
  scene.traverse((objet) => { if (objet.name === "flamme") flammes.push(objet); });
  return (t: number) => flammes.forEach((f, i) => { f.scale.y = 1.1 + Math.sin(t * 11 + i * 2) * 0.13; });
};

/** Des éclats de poussière ou d'or. */
function eclats(scene: Scene, calme: boolean) {
  const nombre = 60;
  const mesh = new InstancedMesh(new IcosahedronGeometry(0.11, 0), new MeshBasicMaterial(), nombre);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);
  const vols = Array.from({ length: nombre }, (_, i) => {
    mesh.setColorAt(i, new Color("#ffffff"));
    return { ou: new Vector3(), vitesse: new Vector3(), vie: 0 };
  });
  const matrice = new Matrix4();
  let prochain = 0;
  return {
    jeter(ou: Vector3, couleur: string, combien = 14, force = 3) {
      if (calme) return;
      for (let i = 0; i < combien; i++) {
        const vol = vols[prochain];
        vol.ou.copy(ou);
        vol.vitesse.set((Math.random() - 0.5) * force * 1.6, Math.random() * force, (Math.random() - 0.5) * force * 1.6);
        vol.vie = 1;
        mesh.setColorAt(prochain, new Color(couleur));
        prochain = (prochain + 1) % nombre;
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    animer(dt: number) {
      vols.forEach((vol, i) => {
        vol.vie = Math.max(0, vol.vie - dt * 1.3);
        vol.ou.addScaledVector(vol.vitesse, dt);
        vol.vitesse.y -= dt * 7;
        mesh.setMatrixAt(i, matrice.makeScale(vol.vie, vol.vie, vol.vie).setPosition(vol.ou));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/* --- Les quatre scènes de l'histoire --- */

function conter(numero: number, calme: boolean): Decor<Extract<Vue, { genre: "histoire" }>> {
  const scene = new Scene();
  const troupe: { qui: Qui; p: gens.Personnage; apres?: () => void }[] = [];
  const poser = (qui: Qui, p: gens.Personnage, x: number, z: number, tour: number, taille = 1) => {
    scene.add(place(p.tout, x, 0, z, tour, taille * p.tout.scale.x));
    const role: (typeof troupe)[number] = { qui, p };
    troupe.push(role);
    return role;
  };
  let cadre: Cadre;
  let lumiere: ReturnType<typeof gens.lumiere> | undefined;

  if (numero === 0 || numero === 2) {
    lieux.ciel(scene, "#7cc4ea", "#fdeccb");
    lieux.eclairer(scene, { ciel: "#fff6e6", sol: "#e8c090", force: 1.9, soleil: "#ffe9c0", puissance: 2.2, direction: [-5, 9, 9], taille: 11 });
    scene.add(lieux.palais(numero === 2));
    if (numero === 0) {
      poser("nehemie", gens.echanson(), 0.1, 0.2, 28);
      poser("hanani", gens.hanani({ triste: true }), 1.75, 0.3, -32);
      poser("agneau", gens.agneau(), -1.6, 0.9, 16, 0.9);
      cadre = { centre: [0, 1.35, 0], largeur: 5.4, hauteur: 4.2, tour: 0, pente: 9 };
    } else {
      poser("roi", gens.roi(), 0, -3.1, 0).p.tout.position.y = 0.5;
      const dos = poser("nehemie", gens.echanson(), 1.35, -0.2, 200);
      // Il parle au roi, mais on doit voir un peu son visage.
      dos.apres = () => { dos.p.tete.rotation.y -= 0.25; };
      poser("agneau", gens.agneau(), -1.55, 0.4, 28, 0.9);
      cadre = { centre: [0, 1.7, -1.4], largeur: 5.4, hauteur: 5, tour: -14, pente: 9 };
    }
  } else if (numero === 1) {
    lieux.ciel(scene, "#12153f", "#5a4f9c", 260);
    lieux.eclairer(scene, { ciel: "#8f97ea", sol: "#4a4280", force: 1.25, soleil: "#a9b6ff", puissance: 0.9, direction: [6, 9, 6], taille: 11 });
    const lune = new Mesh(new SphereGeometry(3, 24, 16), new MeshBasicMaterial({ color: "#fff3cf", fog: false }));
    lune.position.set(-17, 23, -60);
    scene.add(lieux.terrasse(), lune);
    // À genoux, les mains jointes.
    const priant = poser("nehemie", gens.nehemie({ objet: null, triste: true }), -0.35, 0.6, 38);
    priant.p.tout.position.y = -0.32;
    priant.p.dedans.rotation.x = 0.16;
    priant.apres = () => {
      priant.p.gauche.rotation.set(-1.75, 0, -0.35);
      priant.p.droite.rotation.set(-1.75, 0, 0.35);
    };
    poser("agneau", gens.agneau(), -1.95, 1, 40, 0.9);
    lumiere = gens.lumiere(11, 1.5);
    lumiere.tout.position.set(1.65, 0, -1);
    scene.add(lumiere.tout);
    cadre = { centre: [0, 1.75, 0], largeur: 5.6, hauteur: 5.2, tour: 0, pente: 7 };
  } else {
    lieux.ciel(scene, "#23235c", "#e58a6a", 120);
    scene.fog = new Fog("#a8607a", 8, 46);
    lieux.eclairer(scene, { ciel: "#a9a2e6", sol: "#8a5a5a", force: 1.35, soleil: "#ffb98a", puissance: 1.7, direction: [-8, 6, 6], taille: 12 });
    const sol = new Chantier().cylindre(16, 16, 0.4, "#b08a72", [0, -0.4, 0], {}, 40);
    for (let i = 0; i < 60; i++) {
      const [a, r] = [alea(i) * 6.28, 2.5 + alea(i + 60) * 9];
      sol.boule(0.08 + alea(i + 7) * 0.13, ["#8f8577", "#c9a58a"][i % 2], [Math.sin(a) * r, 0.02, Math.cos(a) * r]);
    }
    const breche = new Chantier().boite(0.5, 2.6, 1.2, "#a4957f", [-1.35, 0, 0]).boite(0.5, 1.5, 1.2, "#8f8577", [1.35, 0, 0])
      .trait([-1, 2.4, 0.2], [1.1, 0.1, 0.7], 0.22, "#2a201e").trait([-0.6, 0, 0.8], [0.9, 0.12, 0.5], 0.24, "#33272a").boite(0.8, 0.1, 0.3, "#2a201e", [0.2, 0, 1.1], { tourne: [0, 30, 0] });
    scene.add(
      lieux.collines("#5c4a80", "#6a5288", "#4f4276"), sol.mesh(), place(breche.mesh(), 0.05, 0, -3.3),
      place(lieux.ruine(6.2, 2.7, 3, 1).mesh(), -4.4, 0, -3.2, 8), place(lieux.ruine(5.6, 2.3, 11, 1).mesh(), 4.6, 0, -3.4, -10),
      ...Array.from({ length: 7 }, (_, i) => place(lieux.maison(i + 3, 1.2), i * 2.4 - 7.4, 0, -7 - alea(i) * 2, 20 * alea(i), 1.1)),
      place(gens.ane(), -3.5, 0, -0.5, 58), place(lieux.lampadaire(), -3.1, 0, 0.9), place(lieux.lampadaire(), 3.4, 0, 0.9),
    );
    poser("nehemie", gens.nehemie(), 0, 0.2, 0);
    poser("agneau", gens.agneau(), -1.35, 1.05, 14, 0.9);
    poser("peuple", gens.batisseur(0), 1.45, -0.55, -12);
    poser("peuple", gens.fille(), 2.35, 0.35, -24);
    poser("peuple", gens.batisseur(2), -2.15, -0.75, 20);
    poser("tobija", gens.tobija(), 3.6, -2.7, -28);
    cadre = { centre: [0.1, 1.35, 0], largeur: 6.4, hauteur: 4.6, tour: 0, pente: 8 };
  }
  const vaciller = flammesDe(scene);
  let force = 0;
  return {
    scene, cadre,
    animer({ parle }, t) {
      troupe.forEach(({ qui, p, apres }, i) => {
        gens.animer(p, t, i, qui === parle, calme);
        apres?.();
      });
      if (!calme) vaciller(t);
      force += ((parle === "nehemie" ? 0.22 : 1) - force) * (calme ? 1 : 0.04);
      lumiere?.animer(calme ? 0 : t, force);
    },
  };
}

/* --- La grue --- */

const SOCLE = 0.35;
/** Le ciel de chaque moment : matin, vent, soir, nuit. */
const CIELS = [
  { haut: "#4fb0e6", bas: "#c9ecfa", etoiles: 0, brume: "#d6eefa", voute: "#fff8ec", force: 1.7, soleil: "#ffe2ac", puissance: 2.4 },
  { haut: "#6a9fc4", bas: "#dfe9e6", etoiles: 0, brume: "#dbe6e6", voute: "#eef4fa", force: 1.75, soleil: "#fff0d0", puissance: 1.7 },
  { haut: "#5a4a9c", bas: "#ffb27a", etoiles: 0, brume: "#f0a98a", voute: "#ffd9c4", force: 1.5, soleil: "#ffa766", puissance: 2.3 },
  { haut: "#12153f", bas: "#5a4f9c", etoiles: 240, brume: "#4a4488", voute: "#9aa2f0", force: 1.5, soleil: "#b4c0ff", puissance: 1.3 },
] as const;

function dresserGrue(calme: boolean) {
  const scene = new Scene();
  const lumieres = lieux.eclairer(scene, { ciel: "#fff8ec", sol: "#e0c090", force: 1.7, soleil: "#ffe2ac", puissance: 2.4, direction: [-6, 11, 9], taille: 13 });
  const brume = new Fog("#d6eefa", 10, 66);
  scene.fog = brume;
  const ciels = CIELS.map(({ haut, bas, etoiles }) => {
    const ciel = new Group();
    lieux.ciel(ciel, haut, bas, etoiles);
    scene.add(ciel);
    return ciel;
  });
  const lune = new Mesh(new SphereGeometry(3, 24, 16), new MeshBasicMaterial({ color: "#fff3cf", fog: false }));
  lune.position.set(-15, 22, -60);
  ciels[3].add(lune);
  const sol = new Chantier().boite(60, 0.4, 44, "#b9d98a", [0, -0.4, 6]).boite(60, 0.05, 5, "#ead7b2", [0, 0, 2]).boite(3.4, SOCLE, 1.7, "#d9c49c", [0, 0, 0]);
  for (let i = 0; i < 26; i++) sol.boite(0.4 + alea(i) * 0.4, 0.25, 0.4, lieux.PIERRE[i % 5], [(alea(i + 3) - 0.5) * 16, 0, 1.6 + alea(i + 12) * 2.6], { tourne: [0, alea(i) * 90, 0] });
  scene.add(lieux.collines("#a8cf86", "#c3d98f", "#93c27c"), sol.mesh(), place(lieux.temple(), -4.8, 0, -8.5, 14, 1.5));
  for (const c of [-1, 1]) {
    for (let r = 0; r < 5; r++) scene.add(place(lieux.rangee(6.5, 0, { ep: 1.3, graine: r * 3 + c + 5 }).mesh(), c * 5.05, r * 0.42));
    scene.add(place(lieux.creneaux(6.5, 0, 1.3).mesh(), c * 5.05, 2.1));
  }
  for (let i = 0; i < 9; i++) scene.add(place(lieux.maison(i, 1.5), i * 2.6 - 10.5, 0, -4.5 - alea(i) * 2.5, 0, 1.5));
  for (let i = 0; i < 6; i++) scene.add(place(lieux.cypres(), i * 4 - 9.4, 0, -3, 0, 1.4));

  const bois = new Chantier();
  for (const x of [2.15, 3.95]) for (const z of [0.95, 2.1]) bois.boite(0.13, 5.2, 0.13, "#a9713f", [x, 0, z]);
  for (const y of [1.6, 3.95]) for (let i = 0; i < 4; i++) bois.boite(2.1, 0.09, 0.3, i % 2 ? "#c4935c" : "#b98650", [3.05, y, 0.98 + i * 0.36]);
  for (let i = 0; i < 6; i++) bois.boite(0.5, 0.06, 0.07, "#c4935c", [3.7, 0.25 + i * 0.27, 2.22]);
  bois.trait([2.15, 0.1, 2.1], [3.95, 1.6, 2.1], 0.09, "#8a5a30");
  for (const z of [0.95, 2.1]) for (const y of [4.7, 5.1]) bois.boite(1.9, 0.08, 0.08, "#a9713f", [3.05, y, z]);
  bois.boite(1.7, 0.3, 1.7, "#8a5a30", [-3.6, 0, 1.9]).boite(0.38, 14, 0.38, "#a9713f", [-3.6, 0.3, 1.9]).trait([-4.3, 0.3, 2.4], [-3.6, 2.6, 1.9], 0.17, "#8a5a30")
    .trait([-2.9, 0.3, 1.4], [-3.6, 2.6, 1.9], 0.17, "#8a5a30").cylindre(0.42, 0.42, 0.3, "#5a3a22", [-3.6, 1.1, 2.23], { tourne: [90, 0, 0] }, 10);
  const fleche = place(new Chantier().boite(6.4, 0.32, 0.32, "#c4935c", [2.4, 0, 0]).trait([-0.6, 0.1, 0], [0, 1.4, 0], 0.09, "#6b4423").trait([0, 1.4, 0], [5, 0.3, 0], 0.07, "#6b4423")
    .boite(0.2, 1.4, 0.2, "#8a5a30", [0, 0.2, 0]).boite(0.7, 0.6, 0.6, "#8f8577", [-0.6, -0.6, 0]).cylindre(0.22, 0.22, 0.2, "#5a3a22", [3.6, -0.3, 0], { tourne: [90, 0, 0] }).mesh(), -3.6, 0, 1.9, 28);
  const corde = new Chantier().boite(0.05, 1, 0.05, "#6b4423", [0, 0, 0]).mesh();
  const noeud = new Chantier().trait([-0.8, 0, 0], [0, 0.7, 0], 0.05, "#6b4423").trait([0.8, 0, 0], [0, 0.7, 0], 0.05, "#6b4423").anneau(0.1, 0.03, "#5a3a22", [0, 0.75, 0]).mesh();
  scene.add(bois.mesh(), fleche, corde, noeud);

  const { largeur, hauteur } = PIERRE;
  const blocs = Array.from({ length: Math.max(...PIERRES) }, (_, i) => {
    const a = new Chantier().boite(largeur, hauteur - 0.03, 1.35, lieux.PIERRE[(i * 2) % 5], [0, 0, 0]).boite(largeur - 0.36, hauteur - 0.34, 0.06, lieux.PIERRE[(i * 2 + 2) % 5], [0, 0.15, 0.67]);
    if (i % 3 === 1) a.boule(0.15, "#ffc629", [0, hauteur / 2, 0.7], { echelle: [1, 1, 0.4] });
    else for (const x of [-0.5, 0, 0.5]) a.boite(0.07, 0.24, 0.04, "#c9ae7e", [x + (i % 2) * 0.1, 0.24, 0.72], { tourne: [0, 0, 12] });
    const bloc = a.mesh();
    scene.add(bloc);
    return bloc;
  });
  // Le soir et la nuit, on travaille aux flambeaux.
  const flambeaux = groupe(place(lieux.lampadaire(), -2.3, 0, 1.3), place(lieux.lampadaire(), 1.75, 0, 1.9));
  // Le drapeau et des traits blancs montrent le vent.
  const banniere = place(lieux.drapeau("#2f6fc0"), 2.15, 5.2, 0.95, 0, 1.25);
  const souffles = new Group();
  for (let i = 0; i < 9; i++) souffles.add(place(new Mesh(new BoxGeometry(1.2 + alea(i) * 1.2, 0.035, 0.035), new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, fog: false })), alea(i + 20) * 14 - 7, 0, alea(i + 40) * 2 + 1));
  const gloire = gens.lumiere(13, 2.4);
  gloire.tout.position.z = -1.6;
  let eclat = 0;
  scene.add(flambeaux, banniere, souffles, gloire.tout);
  const vaciller = flammesDe(flambeaux);
  const sommet = groupe(lieux.creneaux(largeur + 0.3, 0, 1.35).mesh(), place(lieux.drapeau(), 0, 0.3));
  scene.add(sommet);
  const poussiere = eclats(scene, calme);
  const equipe = [gens.nehemie(), gens.agneau(), gens.fille()];
  scene.add(place(equipe[0].tout, 3.35, 1.69, 1.5, -38, 0.92), place(equipe[1].tout, 2.7, 4.04, 1.55, -24, 0.88), place(equipe[2].tout, -1.9, 0, 2.7, 30, 0.78));

  const cadre: Cadre = { centre: [0.45, 2.95, 0], largeur: 8.6, hauteur: 8.4, tour: -10, pente: 9 };
  let monte = 0;
  let affiche = -1;
  const base = (p: Tour) => SOCLE + p.posees.length * hauteur;
  const decor: Decor<Extract<Vue, { genre: "tour" }>> = {
    scene, cadre,
    animer({ partie: p }, t, dt) {
      const y = base(p);
      // Une nouvelle tour : la caméra redescend.
      if (p.posees.length === 0) monte = 0;
      monte += (Math.max(0, y - 2.5) - monte) * (calme ? 1 : 0.06);
      cadre.centre[1] = 2.95 + monte * 0.75;
      poussiere.animer(dt);
      const moment = ambianceDe(p.porte);
      if (moment !== affiche) {
        affiche = moment;
        const c = CIELS[moment];
        ciels.forEach((ciel, i) => { ciel.visible = i === moment; });
        brume.color.set(c.brume);
        lumieres.voute.color.set(c.voute);
        lumieres.voute.intensity = c.force;
        lumieres.soleil.color.set(c.soleil);
        lumieres.soleil.intensity = c.puissance;
        flambeaux.visible = moment >= 2;
      }
      if (!calme && flambeaux.visible) vaciller(t);
      souffles.visible = p.vent !== 0 && !calme;
      souffles.children.forEach((trait, i) => {
        const x = trait.position.x + p.vent * dt * (7 + alea(i) * 4);
        trait.position.x = Math.abs(x) > 8 ? -8 * p.vent : x;
        trait.position.y = cadre.centre[1] - 1.5 + alea(i + 60) * 4.6;
      });
      const cap = p.vent < 0 ? Math.PI : 0;
      banniere.rotation.y += (cap - banniere.rotation.y) * (calme ? 1 : 0.12);
      banniere.rotation.x = p.vent !== 0 && !calme ? Math.sin(t * 9) * 0.12 : 0;
      // La dernière porte : la lumière descend sur la muraille finie.
      eclat = p.etat === "gagne" && p.porte === PORTES.length - 1 ? Math.min(1, eclat + dt * 0.7) : 0;
      gloire.tout.visible = eclat > 0;
      gloire.animer(calme ? 0 : t, eclat);
      equipe.forEach((e, i) => gens.animer(e, t, i, p.etat === "gagne", calme));
      const { bloc } = p;
      const enJeu = p.etat === "jeu";
      blocs.forEach((b, i) => {
        const encours = i === p.posees.length && enJeu;
        b.visible = i < p.posees.length || encours;
        if (i < p.posees.length) {
          b.position.set(p.posees[i], SOCLE + i * hauteur, 0);
          b.rotation.z = 0;
        } else if (encours) {
          b.position.set(bloc.x, y + bloc.y, bloc.etat === "rate" ? Math.max(0, -bloc.y) * 0.5 : 0);
          b.rotation.z = bloc.etat === "rate" ? -Math.sign(bloc.x - dernierePlace(p)) * Math.max(0, 0.6 - bloc.y) * 0.5 : Math.sin(p.phase) * 0.1 * (bloc.etat === "tient" ? 1 : bloc.y / SUSPENDUE);
        }
      });
      sommet.visible = p.etat === "gagne";
      sommet.position.set(dernierePlace(p), y, 0);
      // La corde part de la poulie et suit le nœud, vide pendant la chute.
      fleche.position.y = 6.7 + monte;
      corde.visible = noeud.visible = enJeu;
      const bout = { x: Math.sin(p.phase) * 1.9, y: y + SUSPENDUE + hauteur + (bloc.etat === "tient" ? 0 : 0.4) };
      const chute = fleche.position.y - 0.1 - (bout.y + 0.75);
      corde.position.set(0, fleche.position.y - 0.1, 0);
      corde.scale.y = Math.hypot(bout.x, chute);
      corde.rotation.z = Math.PI + Math.atan2(bout.x, chute);
      noeud.position.set(bout.x, bout.y, 0);
      noeud.rotation.z = Math.sin(p.phase) * 0.12;
    },
  };
  return {
    ...decor,
    reagir(e: Evenement, p: Tour) {
      const ou = new Vector3(e.genre === "ratee" ? p.bloc.x : dernierePlace(p), base(p) - (e.genre === "posee" ? hauteur : 0), 0.7);
      if (e.genre === "posee") poussiere.jeter(ou, e.parfaite ? "#ffd04a" : "#ead7b2", e.parfaite ? 24 : 12);
      if (e.genre === "ratee") poussiere.jeter(ou, "#ead7b2", 10);
      if (e.genre === "gagne") poussiere.jeter(ou.setY(ou.y + 1), "#ffd04a", 36, 5);
    },
  };
}

/* --- La caméra --- */

/** Affiche le jeu dans `hote`. Lève une erreur si l'appareil n'affiche pas la 3D. */
export function afficherMuraille(hote: HTMLElement, calme: boolean): Rendu {
  const rendu = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const toile = rendu.domElement;
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = PCFShadowMap;
  toile.setAttribute("aria-hidden", "true");
  hote.append(toile);
  const camera = new PerspectiveCamera(36, 1, 0.3, 200);
  const taille = { l: 0, h: 0 };
  const mesurer = () => {
    [taille.l, taille.h] = [hote.clientWidth, hote.clientHeight];
    if (taille.l > 0 && taille.h > 0) rendu.setSize(taille.l, taille.h, false);
  };
  mesurer();
  const surTaille = new ResizeObserver(mesurer);
  surTaille.observe(hote);

  // Chaque décor se construit la première fois qu'on y entre.
  const contes: ReturnType<typeof conter>[] = [];
  let grue: ReturnType<typeof dresserGrue> | undefined;
  const brumes = new Map<Fog, readonly [number, number]>();
  let precedent = 0;

  const cadrer = ({ centre, largeur, hauteur, tour, pente }: Cadre, bas: number, scene: Scene) => {
    const { l, h } = taille;
    const tan = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const loin = Math.max((hauteur / 2 / tan) * (h / Math.max(120, h - bas)), largeur / 2 / (tan * (l / h)));
    const [a, e] = [MathUtils.degToRad(tour), MathUtils.degToRad(pente)];
    // La brume recule avec la caméra : un écran étroit ne doit pas noyer la scène.
    if (scene.fog instanceof Fog) {
      const brume = brumes.get(scene.fog) ?? [scene.fog.near, scene.fog.far];
      brumes.set(scene.fog, brume);
      [scene.fog.near, scene.fog.far] = [loin + brume[0], loin + brume[1]];
    }
    camera.aspect = l / h;
    camera.position.set(centre[0] + Math.sin(a) * Math.cos(e) * loin, centre[1] + Math.sin(e) * loin, centre[2] + Math.cos(a) * Math.cos(e) * loin);
    camera.lookAt(...centre);
    camera.setViewOffset(l, h, 0, bas / 2, l, h);
  };

  return {
    peindre(vue, maintenant, bas) {
      const dt = Math.min(0.05, Math.max(0, maintenant - precedent));
      precedent = maintenant;
      let decor: { scene: Scene; cadre: Cadre };
      if (vue.genre === "histoire") {
        const conte = (contes[vue.scene] ??= conter(vue.scene, calme));
        conte.animer(vue, maintenant, dt);
        decor = conte;
      } else {
        grue ??= dresserGrue(calme);
        grue.animer(vue, maintenant, dt);
        decor = grue;
      }
      if (taille.l === 0 || taille.h === 0) return;
      cadrer(decor.cadre, bas, decor.scene);
      rendu.render(decor.scene, camera);
    },
    reagir: (evenement, partie) => grue?.reagir(evenement, partie),
    detruire() {
      surTaille.disconnect();
      for (const { scene } of [...contes, grue].filter((d) => d !== undefined)) {
        scene.traverse((objet) => {
          if (objet instanceof Mesh) objet.geometry.dispose();
        });
      }
      rendu.dispose();
      rendu.forceContextLoss();
      toile.remove();
    },
  };
}
