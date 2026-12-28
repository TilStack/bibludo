import {
  Color, DirectionalLight, Group, HemisphereLight, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshLambertMaterial, PCFShadowMap, PerspectiveCamera,
  Scene, Vector2, WebGLRenderer,
} from "three";
import { dessinerFleur, FLEURS } from "./maison-decor.ts";
import { CENTRE, CHAMP, construireMaison, meilleureVue, objetSous, orientation, RAYON, visibilite } from "./maison-scene.ts";
import type { IdObjet, Place } from "./maison.ts";

export interface Rendu {
  /** Fait tourner la maison, en radians. */
  tourner(lacet: number, tangage: number): void;
  zoomer(facteur: number): void;
  redresser(): void;
  /** Tourne toute seule, avant et après la partie. */
  promener(actif: boolean): void;
  retirer(id: IdObjet): void;
  secouer(id: IdObjet): void;
  /** Tourne la maison jusqu'à l'objet et le fait briller. */
  montrer(id: IdObjet): void;
  /** Au clavier : désigne l'objet visible suivant. */
  viser(): IdObjet | null;
  /** De 0 (sale et sombre) à 1 (propre et lumineuse). */
  nettoyer(part: number): void;
  detruire(): void;
}

interface Options {
  /** Sans animation, pour qui les évite. */
  calme: boolean;
  toucher: (id: IdObjet) => void;
}

const DEPART = { lacet: -0.45, tangage: 0.16 };
/** La sphère de sécurité est large : la maison peut remplir un peu plus l'écran, surtout s'il est large. */
const ZOOM = { depart: 1.14, large: 1.32, minimum: 0.9, maximum: 2.8 };
const RADIANS_PAR_PIXEL = 0.0085;
/** Au-delà, le doigt fait tourner la maison au lieu de toucher un objet. */
const TREMBLEMENT = 9;
const APPUI_LONG = 650;
/** Un doigt est plus gros qu'un objet : on cherche aussi tout autour, en pixels. */
const DOIGT = 16;

const FLETRI = new Color("#a79fb8");
const PROPRE = new Color("#ffffff");
const FLEURI = ["#ff8fab", "#ffffff", "#c79bff", "#ff9f5a"];

const borner = (valeur: number, minimum: number, maximum: number) => Math.min(maximum, Math.max(minimum, valeur));
const adoucir = (t: number) => 1 - (1 - t) ** 3;

/** Affiche la maison dans `hote`. Lève une erreur si l'appareil n'affiche pas la 3D. */
export function afficherMaison(hote: HTMLElement, places: readonly Place[], { calme, toucher }: Options): Rendu {
  const rendu = new WebGLRenderer({ antialias: true, alpha: true });
  const toile = rendu.domElement;
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = PCFShadowMap;
  toile.setAttribute("aria-hidden", "true");
  hote.append(toile);

  const scene = new Scene();
  const camera = new PerspectiveCamera(CHAMP, 1, 1, 60);
  const ciel = new HemisphereLight("#ffffff", "#b9a58e", 1);
  const soleil = new DirectionalLight("#fff3dc", 1);
  soleil.position.set(-3.5, 6, 10);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(1024, 1024);
  soleil.shadow.normalBias = 0.04;
  Object.assign(soleil.shadow.camera, { left: -5.2, right: 5.2, top: 5.2, bottom: -5.2, near: 2, far: 22 });
  scene.add(ciel, soleil);

  const maison = construireMaison(places);
  for (const dessin of [...maison.murs, ...maison.objets.values()]) dessin.castShadow = dessin.receiveShadow = true;
  const peinture = maison.murs[0].material as MeshLambertMaterial;
  const massifs = FLEURI.map((couleur) => dessinerFleur(couleur));
  const matiereFleurs = new MeshLambertMaterial({ vertexColors: true });
  const fleurs = FLEURS.map(([x, z], i) => {
    const fleur = new Mesh(massifs[i % massifs.length], matiereFleurs);
    fleur.position.set(x, 0, z).sub(CENTRE);
    fleur.scale.setScalar(1.3);
    fleur.visible = false;
    return fleur;
  });
  maison.pivot.add(...fleurs);
  scene.add(maison.pivot);

  const zoomDepart = () => (camera.aspect > 1.3 ? ZOOM.large : ZOOM.depart);
  const vue = { ...DEPART, zoom: ZOOM.depart, x: 0, y: 0 };
  const elan = { lacet: 0, tangage: 0 };
  let promenade = false;
  let vise: IdObjet | null = null;
  let animations: ((maintenant: number) => boolean)[] = [];
  let image = 0;
  let avant = 0;

  function appliquer() {
    maison.pivot.quaternion.copy(orientation(vue.lacet, vue.tangage));
    const libre = Math.max(0, vue.zoom - 1) * 2.6;
    vue.x = borner(vue.x, -libre, libre);
    vue.y = borner(vue.y, -libre, libre);
    maison.pivot.position.set(vue.x, vue.y, 0);
    camera.zoom = vue.zoom;
    camera.updateProjectionMatrix();
    scene.updateMatrixWorld();
  }

  /** On ne dessine que si quelque chose bouge : la batterie dure plus longtemps. */
  function dessiner(maintenant: number) {
    image = 0;
    const duree = Math.min(0.05, (maintenant - avant) / 1000);
    avant = maintenant;
    if (promenade) vue.lacet += duree * 0.35;
    if (pointeurs.size === 0 && (elan.lacet || elan.tangage)) {
      vue.lacet += elan.lacet;
      vue.tangage += elan.tangage;
      const frein = Math.exp(-duree * 5);
      elan.lacet = Math.abs(elan.lacet) < 0.0005 ? 0 : elan.lacet * frein;
      elan.tangage = Math.abs(elan.tangage) < 0.0005 ? 0 : elan.tangage * frein;
    }
    animations = animations.filter((animation) => animation(maintenant));
    appliquer();
    rendu.render(scene, camera);
    if (promenade || animations.length > 0 || elan.lacet || elan.tangage) demander();
  }

  function demander() {
    if (image) return;
    image = requestAnimationFrame((maintenant) => {
      if (maintenant - avant > 100) avant = maintenant;
      dessiner(maintenant);
    });
  }

  /** `pas` reçoit l'avancement, de 0 à 1. */
  function animer(secondes: number, pas: (t: number) => void, fin?: () => void) {
    let debut: number | null = null;
    animations.push((maintenant) => {
      const t = calme ? 1 : Math.min(1, (maintenant - (debut ??= maintenant)) / (secondes * 1000));
      pas(t);
      if (t === 1) fin?.();
      return t < 1;
    });
    demander();
  }

  function arreter() {
    elan.lacet = elan.tangage = 0;
    animations = animations.filter((animation) => animation !== trajet);
    trajet = null;
  }
  let trajet: ((maintenant: number) => boolean) | null = null;

  /** Rejoint une position par le chemin le plus court. */
  function rejoindre(lacet: number, tangage: number, zoom: number) {
    arreter();
    const tour = 2 * Math.PI;
    const ecart = (de: number, a: number) => ((((a - de) % tour) + tour + Math.PI) % tour) - Math.PI;
    const de = { ...vue };
    const [dl, dt] = [ecart(de.lacet, lacet), ecart(de.tangage, tangage)];
    animer(0.8, (t) => {
      const k = adoucir(t);
      Object.assign(vue, { lacet: de.lacet + dl * k, tangage: de.tangage + dt * k, zoom: de.zoom + (zoom - de.zoom) * k, x: de.x * (1 - k), y: de.y * (1 - k) });
    });
    trajet = animations[animations.length - 1];
  }

  const eclairer = (id: IdObjet | null, force: number) => {
    const dessin = id && maison.objets.get(id);
    if (dessin) (dessin.material as MeshLambertMaterial).emissive.set("#ffd04a").multiplyScalar(force);
  };

  function changerVise(id: IdObjet | null) {
    eclairer(vise, 0);
    vise = id;
    eclairer(vise, 0.55);
    demander();
  }

  /** Retourne une rotation si la maison a la tête en bas : elle suit toujours le doigt. */
  const sens = () => (Math.cos(vue.tangage) < 0 ? -1 : 1);

  // Un doigt fait tourner, deux doigts rapprochent et déplacent, un appui bref touche un objet.
  const pointeurs = new Map<number, Vector2>();
  let appui: { quand: number; chemin: number; seul: boolean; quandBouge?: number } = { quand: 0, chemin: 0, seul: true };
  const place = (e: PointerEvent) => new Vector2(e.clientX, e.clientY);

  function appuyer(e: PointerEvent) {
    if (e.button !== 0) return;
    toile.setPointerCapture(e.pointerId);
    pointeurs.set(e.pointerId, place(e));
    arreter();
    if (pointeurs.size === 1) appui = { quand: e.timeStamp, chemin: 0, seul: true };
    else appui.seul = false;
  }

  function bouger(e: PointerEvent) {
    const ancien = pointeurs.get(e.pointerId);
    if (!ancien) return;
    const nouveau = place(e);
    const pas = nouveau.clone().sub(ancien);
    appui.chemin += pas.length();
    if (pointeurs.size === 1) {
      if (appui.chemin > TREMBLEMENT) {
        elan.lacet = pas.x * RADIANS_PAR_PIXEL * sens() / Math.sqrt(vue.zoom);
        elan.tangage = pas.y * RADIANS_PAR_PIXEL / Math.sqrt(vue.zoom);
        vue.lacet += elan.lacet;
        vue.tangage += elan.tangage;
      }
    } else {
      const autre = [...pointeurs].find(([id]) => id !== e.pointerId)![1];
      vue.zoom = borner(vue.zoom * (nouveau.distanceTo(autre) / Math.max(1, ancien.distanceTo(autre))), ZOOM.minimum, ZOOM.maximum);
      const unite = (2 * camera.position.z * Math.tan((CHAMP * Math.PI) / 360)) / (toile.clientHeight * vue.zoom);
      vue.x += (pas.x / 2) * unite;
      vue.y -= (pas.y / 2) * unite;
    }
    pointeurs.set(e.pointerId, nouveau);
    appui.quandBouge = e.timeStamp;
    demander();
  }

  function lacher(e: PointerEvent) {
    if (!pointeurs.delete(e.pointerId)) return;
    // Un doigt immobile avant de se lever ne lance pas la maison.
    if (calme || !appui.seul || e.timeStamp - (appui.quandBouge ?? 0) > 60) elan.lacet = elan.tangage = 0;
    demander();
    if (e.type === "pointerup" && appui.seul && appui.chemin <= TREMBLEMENT && e.timeStamp - appui.quand < APPUI_LONG) toucherIci(e);
  }

  function toucherIci(e: PointerEvent) {
    const cadre = toile.getBoundingClientRect();
    const sous = (dx: number, dy: number) =>
      objetSous(new Vector2(((e.clientX + dx - cadre.left) / cadre.width) * 2 - 1, 1 - ((e.clientY + dy - cadre.top) / cadre.height) * 2), camera, maison);
    const direct = sous(0, 0);
    if (direct) return toucher(direct);
    for (const rayon of [DOIGT / 2, DOIGT]) {
      for (let i = 0; i < 8; i++) {
        const proche = sous(Math.cos((i * Math.PI) / 4) * rayon, Math.sin((i * Math.PI) / 4) * rayon);
        // Un objet à garder ne coûte une vie que s'il est vraiment touché.
        if (proche && !aGarder.has(proche)) return toucher(proche);
      }
    }
  }
  const aGarder = new Set(places.filter((p) => p.garder).map((p) => p.objet));

  function rouler(e: WheelEvent) {
    e.preventDefault();
    vue.zoom = borner(vue.zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0012)), ZOOM.minimum, ZOOM.maximum);
    demander();
  }

  function mesurer() {
    const [l, h] = [hote.clientWidth, hote.clientHeight];
    if (!l || !h) return;
    camera.aspect = l / h;
    // La maison doit tenir dans le plus petit côté de l'écran.
    const demi = Math.atan(Math.tan((CHAMP * Math.PI) / 360) * Math.min(1, camera.aspect));
    camera.position.z = RAYON / Math.sin(demi);
    camera.far = camera.position.z + 2 * RAYON;
    rendu.setSize(l, h, false);
    // Redessiner tout de suite évite un éclair blanc : changer la taille efface l'image.
    appliquer();
    rendu.render(scene, camera);
  }

  toile.addEventListener("pointerdown", appuyer);
  toile.addEventListener("pointermove", bouger);
  toile.addEventListener("pointerup", lacher);
  toile.addEventListener("pointercancel", lacher);
  toile.addEventListener("wheel", rouler, { passive: false });
  const observateur = new ResizeObserver(mesurer);
  observateur.observe(hote);

  const fumee = new IcosahedronGeometry(0.09, 0);

  const actions: Rendu = {
    tourner(lacet, tangage) {
      rejoindre(vue.lacet + lacet * sens(), vue.tangage + tangage, vue.zoom);
    },
    zoomer(facteur) {
      vue.zoom = borner(vue.zoom * facteur, ZOOM.minimum, ZOOM.maximum);
      demander();
    },
    redresser() {
      rejoindre(DEPART.lacet, DEPART.tangage, zoomDepart());
    },
    promener(actif) {
      promenade = actif && !calme;
      demander();
    },
    retirer(id) {
      const dessin = maison.objets.get(id);
      if (!dessin) return;
      if (vise === id) changerVise(null);
      maison.objets.delete(id);
      const nuage = new Group();
      nuage.position.copy(dessin.position);
      const matiere = new MeshBasicMaterial({ color: "#ffffff", transparent: true });
      const bouffees = Array.from({ length: 10 }, (_, i) => {
        const bouffee = new Mesh(fumee, matiere);
        const angle = i * 2.4;
        bouffee.userData = { x: Math.cos(angle) * 0.42, y: 0.1 + (i % 4) * 0.13, z: Math.sin(angle) * 0.42 };
        return bouffee;
      });
      nuage.add(...bouffees);
      dessin.parent!.add(nuage);
      const [tour, taille] = [dessin.rotation.y, dessin.scale.x];
      animer(0.75, (t) => {
        const k = adoucir(t);
        dessin.scale.setScalar(taille * Math.max(0.001, t < 0.2 ? 1 + t : 1.2 * (1 - (t - 0.2) / 0.8)));
        dessin.rotation.y = tour + k * 5;
        for (const bouffee of bouffees) {
          bouffee.position.set(bouffee.userData.x * k, bouffee.userData.y + k * 0.25, bouffee.userData.z * k);
          bouffee.scale.setScalar(0.4 + k * 1.5);
        }
        matiere.opacity = 0.9 * (1 - t);
      }, () => {
        nuage.removeFromParent();
        dessin.removeFromParent();
        dessin.geometry.dispose();
        (dessin.material as MeshLambertMaterial).dispose();
        matiere.dispose();
      });
    },
    secouer(id) {
      const dessin = maison.objets.get(id);
      if (!dessin) return;
      const pose = places.find((p) => p.objet === id)!.cachette.dessous ? Math.PI : 0;
      animer(0.5, (t) => { dessin.rotation.z = Math.sin(t * Math.PI * 5) * 0.25 * (1 - t); dessin.rotation.x = pose; });
    },
    montrer(id) {
      // La recherche se fait sans zoom : la position trouvée montre toute la maison.
      Object.assign(vue, { zoom: 1, x: 0, y: 0 });
      appliquer();
      const { lacet, tangage } = meilleureVue(id, camera, maison);
      rejoindre(lacet, tangage, 1);
      if (calme) return changerVise(id);
      animer(4, (t) => eclairer(id, t === 1 ? 0 : 0.35 + 0.35 * Math.sin(t * 38)));
    },
    viser() {
      const visibles = [...maison.objets.keys()].filter((id) => visibilite(id, camera, maison) > 0);
      changerVise(visibles[(visibles.indexOf(vise!) + 1) % visibles.length] ?? null);
      return vise;
    },
    nettoyer(part) {
      peinture.color.copy(FLETRI).lerp(PROPRE, part);
      ciel.intensity = 2.3 + part * 0.45;
      soleil.intensity = 1.6 + part * 1;
      fleurs.forEach((fleur, i) => { fleur.visible = i < Math.round(part * fleurs.length); });
      demander();
    },
    detruire() {
      cancelAnimationFrame(image);
      observateur.disconnect();
      const matieres = [peinture, matiereFleurs, ...[...maison.objets.values()].map((o) => o.material as MeshLambertMaterial)];
      const formes = [fumee, ...massifs, ...[...maison.murs, ...maison.objets.values()].map((o) => o.geometry)];
      for (const chose of [...matieres, ...formes, soleil]) chose.dispose();
      rendu.dispose();
      rendu.forceContextLoss();
      toile.remove();
    },
  };
  actions.nettoyer(0);
  mesurer();
  vue.zoom = zoomDepart();
  return actions;
}
