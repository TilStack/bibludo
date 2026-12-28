import {
  BackSide, type BufferGeometry, CircleGeometry, Color, DirectionalLight, DynamicDrawUsage, Fog, Group, HemisphereLight, InstancedMesh, MathUtils, Matrix4, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderer,
} from "three";
import {
  agneau, battant, BORDS, caisse, couronne, croix, DEMI_PORTE, fardeau, lumiere, PASSAGE_ETROIT, placer, porteEtroite, porteLarge, rocher, roue, ruban,
  teinteCiel, teinteZenith, terrain, ville,
} from "./couronne-decor.ts";
import { APRES_ARRIVEE, type Coureur, type Course, type Evenement, FARDEAUX_MAXIMUM, horsRoute, REGLES } from "./couronne.ts";

export interface Rendu {
  /** Montre la course. `part` : où l'on en est entre l'état `avant` et l'état actuel du coureur. */
  peindre(vue: { coureur: Coureur; avant: Pick<Coureur, "s" | "d" | "angle">; part: number; direction: number; maintenant: number; depart: boolean }): void;
  reagir(evenement: Evenement): void;
  detruire(): void;
}

/** Au-delà, tout se perd dans la brume. */
const VUE = 230;
const GRAINS = 60;
const HAUT = new Vector3(0, 1, 0);

/** Un hasard qui redonne toujours le même paysage. */
function graine(n: number) {
  return () => {
    n = (n * 1664525 + 1013904223) % 4294967296;
    return n / 4294967296;
  };
}

/** Affiche la course dans `hote`. Lève une erreur si l'appareil n'affiche pas la 3D. */
export function afficherCourse(hote: HTMLElement, course: Course, calme: boolean): Rendu {
  const rendu = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const toile = rendu.domElement;
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  toile.setAttribute("aria-hidden", "true");
  hote.append(toile);

  const { demiLargeur } = REGLES[course.niveau];
  const scene = new Scene();
  const brume = new Fog("#ffe2ae", 70, VUE);
  scene.fog = brume;
  const camera = new PerspectiveCamera(58, 1, 0.5, VUE + 80);
  const matiere = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const lisse = new MeshLambertMaterial({ vertexColors: true });
  const eclat = new MeshBasicMaterial({ vertexColors: true });

  scene.add(new HemisphereLight("#ffffff", "#e8cfa8", 2.1));
  const soleil = new DirectionalLight("#fff0cf", 2);
  soleil.position.set(-0.5, 1, 0.45);
  scene.add(soleil);

  const ciel = new Mesh(new SphereGeometry(VUE + 40, 16, 12), new ShaderMaterial({
    side: BackSide, depthWrite: false, fog: false,
    uniforms: { bas: { value: new Color() }, haut: { value: new Color() } },
    vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform vec3 bas; uniform vec3 haut; varying float h; void main(){ gl_FragColor = vec4(mix(bas, haut, smoothstep(.0, .42, h)), 1.);\n#include <colorspace_fragment>\n}",
  }));
  ciel.renderOrder = -1;
  scene.add(ciel);

  scene.add(new Mesh(terrain(course), matiere), new Mesh(ruban(course), lisse));

  const poser = (objet: Mesh | Group, s: number, d: number, hauteur = 0) => {
    const { position, cap } = placer(course, s, d, hauteur);
    objet.position.copy(position);
    objet.rotation.y = -cap;
    scene.add(objet);
    return objet;
  };

  // Le bord de la route : une seule forme répétée à chaque fois.
  const hasard = graine(7 + course.niveau);
  const matrice = new Matrix4();
  for (const { forme, nombre, de, a, ecart, taille } of BORDS) {
    const instances = new InstancedMesh(forme(), matiere, nombre);
    for (let i = 0; i < nombre; i++) {
      const s = MathUtils.lerp(de, a, (i + hasard()) / nombre) * course.longueur;
      const d = (i % 2 ? 1 : -1) * (demiLargeur + 5 + MathUtils.lerp(ecart[0], ecart[1], hasard() ** 1.6));
      const { position } = placer(course, s, d, de > 0.7 ? -Math.max(0, Math.abs(d) - demiLargeur - 8) * 0.16 : 0);
      const echelle = MathUtils.lerp(taille[0], taille[1], hasard());
      instances.setMatrixAt(i, matrice.compose(position, new Quaternion().setFromAxisAngle(HAUT, hasard() * Math.PI * 2), new Vector3(echelle, echelle, echelle)));
    }
    scene.add(instances);
  }

  // Les objets de la course, dans le même ordre qu'elle.
  const formes = { lumiere: lumiere(), fardeau: fardeau(), pierre: rocher(), croix: croix(), etroite: porteEtroite() };
  const halo = (rayon: number, couleur: string, opacite: number) =>
    new Mesh(new CircleGeometry(rayon, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: couleur, transparent: true, opacity: opacite, depthWrite: false }));
  const objets = course.objets.map((objet) => {
    if (objet.genre === "lumiere") return poser(new Mesh(formes.lumiere, eclat), objet.s, objet.d, 1.25);
    if (objet.genre === "fardeau" || objet.genre === "pierre") {
      const mesh = poser(new Mesh(formes[objet.genre], matiere), objet.s, objet.d, 0.05);
      mesh.rotation.y += objet.d * 2;
      return mesh;
    }
    if (objet.genre === "croix") {
      const cote = Math.sign(objet.d);
      poser(new Mesh(formes.croix, matiere), objet.s, cote * (demiLargeur + 2.6));
      const cercle = halo(2.7, "#fffbe0", 0.75);
      return poser(cercle, objet.s, objet.d, 0.12);
    }
    const porte = new Group();
    const cote = Math.sign(objet.d);
    porte.add(new Mesh(formes.etroite, matiere));
    const tapis = new Mesh(new PlaneGeometry(PASSAGE_ETROIT * 2, 9).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#fff6c4", transparent: true, opacity: 0.7, depthWrite: false }));
    tapis.position.set(0, 0.09, 4.5);
    porte.add(tapis);
    // La porte large va du passage étroit jusqu'à l'autre bord.
    const debut = PASSAGE_ETROIT + 0.7;
    const large = new Mesh(porteLarge(Math.abs(objet.d) + demiLargeur + 0.8 - debut), matiere);
    large.position.x = -cote * debut;
    if (cote > 0) large.rotation.y = Math.PI;
    porte.add(large);
    return poser(porte, objet.s, objet.d);
  });

  // La ville et sa porte de perle, qui se referme peu à peu.
  const cite = new Group();
  const battants = [-1, 1].map((cote) => {
    const pivot = new Mesh(battant(-cote), matiere);
    pivot.position.set(cote * DEMI_PORTE, 0, -1);
    cite.add(pivot);
    return { pivot, cote };
  });
  cite.add(new Mesh(ville(), matiere));
  // Derrière la porte, la lumière : des disques posés l'un sur l'autre.
  for (const [i, rayon] of [34, 26, 19, 13, 8].entries()) {
    const gloire = new Mesh(new CircleGeometry(rayon, 40), new MeshBasicMaterial({ color: "#fffbe2", transparent: true, opacity: 0.4, fog: false, depthWrite: false }));
    gloire.position.set(0, 8, -APRES_ARRIVEE + i * 0.1);
    cite.add(gloire);
  }
  poser(cite, course.longueur + 4, 0);

  // Le char et l'agneau.
  const char = new Group();
  const formeRoue = roue();
  const roues = ([[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]] as const).map(([x, z]) => {
    const une = new Mesh(formeRoue, matiere);
    une.position.set(x, 0.5, z);
    char.add(une);
    return une;
  });
  const pilote = new Mesh(agneau(), matiere);
  pilote.scale.setScalar(0.88);
  pilote.position.y = 0.05;
  const coiffe = new Mesh(couronne(), matiere);
  coiffe.visible = false;
  const sacs = Array.from({ length: FARDEAUX_MAXIMUM }, (_, i) => {
    const sac = new Mesh(formes.fardeau, matiere);
    sac.position.set(i % 2 ? 0.42 : -0.42, 0.75 + Math.floor(i / 2) * 0.72, 1.05);
    sac.rotation.y = i * 1.7;
    sac.scale.setScalar(0);
    char.add(sac);
    return sac;
  });
  char.add(new Mesh(caisse(), matiere), pilote, coiffe);
  const ombre = halo(1.75, "#3a2412", 0.28);
  ombre.scale.z = 1.35;
  // Sur une bosse, l'ombre se dessine quand même par-dessus la route.
  Object.assign(ombre.material, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  scene.add(char, ombre);

  // Des grains : poussière derrière les roues, éclats quand on ramasse.
  const grains = new InstancedMesh(new SphereGeometry(0.16, 5, 4), new MeshBasicMaterial(), GRAINS);
  grains.instanceMatrix.setUsage(DynamicDrawUsage);
  grains.frustumCulled = false;
  scene.add(grains);
  const vols = Array.from({ length: GRAINS }, () => ({ position: new Vector3(), vitesse: new Vector3(), vie: 0, taille: 1 }));
  let prochain = 0;
  const semer = (position: Vector3, couleur: string, elan: number, taille: number) => {
    const vol = vols[prochain];
    vol.position.copy(position);
    vol.vitesse.set((Math.random() - 0.5) * elan, Math.random() * elan * 0.7 + 0.6, (Math.random() - 0.5) * elan);
    vol.vie = 1;
    vol.taille = taille;
    grains.setColorAt(prochain, new Color(couleur));
    if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
    prochain = (prochain + 1) % GRAINS;
  };
  const gerbe = (couleur: string, nombre: number) => {
    if (!calme) for (let i = 0; i < nombre; i++) semer(char.position.clone().setY(char.position.y + 1.2), couleur, 9, 1.3);
  };

  const taille = () => {
    const [largeur, hauteur] = [hote.clientWidth, hote.clientHeight];
    if (largeur === 0 || hauteur === 0) return;
    rendu.setSize(largeur, hauteur, false);
    camera.aspect = largeur / hauteur;
  };
  taille();
  const surTaille = new ResizeObserver(taille);
  surTaille.observe(hote);

  const regard = new Vector3();
  const cible = new Vector3();
  let fov = 58;
  /** La caméra suit déjà le char. */
  let suivi = false;
  let penche = 0;
  let precedent = 0;
  let ouverture = 1;
  /** De 0 à 1 : la couronne descend sur la tête de l'agneau. */
  let coiffee = 0;

  return {
    peindre({ coureur: c, avant, part, direction, maintenant, depart }) {
      const dt = Math.min(0.05, maintenant - precedent);
      precedent = maintenant;
      const vers = (valeur: number, but: number, rythme: number) => but + (valeur - but) * Math.exp(-dt * rythme);
      const [s, d, angle] = (["s", "d", "angle"] as const).map((cle) => MathUtils.lerp(avant[cle], c[cle], part));
      const { position, cap } = placer(course, s, d);
      const devant = placer(course, s + 3, d);

      const secousse = calme ? 0 : Math.sin(s * 1.9) * 0.03 * Math.min(1, c.vitesse / 12) + (horsRoute(c, course.niveau) ? Math.sin(s * 3.1) * 0.09 : 0);
      char.position.copy(position).y += 0.06 + secousse + (c.choc > 0 && !calme ? Math.sin((c.choc / 0.7) * Math.PI) * 0.7 : 0);
      penche = vers(penche, direction, 8);
      char.rotation.set(Math.atan2(devant.position.y - position.y, 3) + (c.choc > 0 && !calme ? c.choc * 0.25 : 0), -(cap + angle), -penche * 0.07, "YXZ");
      ombre.position.copy(position).y += 0.12;
      ombre.rotation.set(Math.atan2(devant.position.y - position.y, 3), char.rotation.y, 0, "YXZ");
      roues.forEach((une) => { une.rotation.x = -s / 0.5; });
      pilote.rotation.z = -penche * 0.16;
      pilote.rotation.y = -penche * 0.2;
      sacs.forEach((sac, i) => sac.scale.setScalar(vers(sac.scale.x, i < c.fardeaux ? 0.62 : 0, 10)));

      // Les lumières dansent, et ce qui est pris s'en va.
      objets.forEach((objet, i) => {
        const { genre, s: place } = course.objets[i];
        objet.visible = place > s - 25 && place < s + VUE;
        if (!objet.visible) return;
        if (genre === "lumiere") {
          objet.rotation.y = maintenant * 2.6 + i;
          if (c.pris.has(i)) objet.scale.setScalar(vers(objet.scale.x, 0, 16));
        } else if (genre === "fardeau" && c.pris.has(i)) objet.visible = false;
        else if (genre === "croix") objet.scale.setScalar(1 + Math.sin(maintenant * 4) * 0.07);
      });

      const fini = c.etat === "arrive";
      ouverture = vers(ouverture, c.etat === "ferme" ? 0 : fini || depart ? 1 : 0.12 + 0.88 * Math.max(0, 1 - (c.temps / REGLES[course.niveau].temps) ** 3), 5);
      battants.forEach(({ pivot, cote }) => { pivot.rotation.y = cote * ouverture * 1.5; });
      if (fini) {
        coiffee = vers(coiffee, 1, 3);
        coiffe.visible = true;
        coiffe.position.set(0, 2.62 + (1 - coiffee) * 5, 0);
        coiffe.rotation.y = calme ? 0 : (1 - coiffee) * 9;
      }

      if (!calme && c.vitesse > 8 && Math.random() < (horsRoute(c, course.niveau) ? 0.7 : 0.25)) {
        semer(char.position.clone().addScaledVector(new Vector3(Math.sin(cap), 0, -Math.cos(cap)), -1.6), s / course.longueur > 0.74 ? "#ffffff" : "#f3ddb8", 2.4, 1.6);
      }
      if (c.elan > 0 && !calme) semer(char.position.clone().setY(char.position.y + 0.8), "#ffe27a", 4, 1);
      vols.forEach((vol, i) => {
        vol.vie = Math.max(0, vol.vie - dt * 1.7);
        vol.position.addScaledVector(vol.vitesse, dt);
        vol.vitesse.y -= dt * 5;
        grains.setMatrixAt(i, matrice.makeScale(vol.taille * vol.vie, vol.taille * vol.vie, vol.taille * vol.vie).setPosition(vol.position));
      });
      grains.instanceMatrix.needsUpdate = true;

      // Sur un écran étroit, on recule pour garder toute la route en vue.
      const etroit = MathUtils.clamp(1.25 - camera.aspect, 0, 0.8);
      const derriere = placer(course, s - 1, d * 0.72);
      const recul = new Vector3(Math.sin(cap + angle * 0.35), 0, -Math.cos(cap + angle * 0.35));
      if (depart) {
        // Avant le départ, on fait connaissance avec l'agneau.
        const tour = calme ? 0.55 : 0.55 + Math.sin(maintenant * 0.4) * 0.35;
        camera.position.set(position.x + Math.sin(tour) * (8 + etroit * 5), position.y + 3.2, position.z - Math.cos(tour) * (8 + etroit * 5));
        // Le bas de l'écran est pris par les repères.
        regard.set(position.x, position.y - 0.3 - etroit * 1.2, position.z);
        suivi = false;
      } else {
        const lie = !suivi ? 1 : 1 - Math.exp(-dt * 9);
        cible.copy(derriere.position).addScaledVector(recul, -(8.6 + etroit * 5));
        cible.y += 5.2 + etroit * 3.4;
        camera.position.lerp(cible, lie);
        cible.copy(derriere.position).addScaledVector(recul, 9);
        cible.y += 1.4;
        regard.lerp(cible, lie);
        suivi = true;
      }
      fov = vers(fov, 56 + (c.elan > 0 && !calme ? 9 : 0), 4);
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.lookAt(regard);

      const ou = depart ? 0 : s / course.longueur;
      const { bas, haut } = (ciel.material as ShaderMaterial).uniforms;
      teinteCiel(ou, bas.value);
      teinteZenith(ou, haut.value);
      brume.color.copy(bas.value);
      ciel.position.copy(camera.position);
      rendu.render(scene, camera);
    },

    reagir({ genre }) {
      if (genre === "lumiere") gerbe("#ffd84a", 5);
      else if (genre === "porte" || genre === "croix" || genre === "arrive") gerbe("#fff3b0", 16);
      else if (genre === "pierre") gerbe("#b1abbd", 10);
      else if (genre === "fardeau" || genre === "large") gerbe("#8d6b8a", 7);
    },

    detruire() {
      surTaille.disconnect();
      scene.traverse((objet) => {
        if (!(objet instanceof Mesh)) return;
        (objet.geometry as BufferGeometry).dispose();
        [objet.material].flat().forEach((une) => une.dispose());
      });
      rendu.dispose();
      rendu.forceContextLoss();
      toile.remove();
    },
  };
}
