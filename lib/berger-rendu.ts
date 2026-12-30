import {
  type BufferGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Fog, GreaterDepth, Group, HemisphereLight, InstancedMesh, MathUtils,
  Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry, PointLight, Scene, SphereGeometry, Vector3, WebGLRenderer,
} from "three";
import {
  alerte, BETES, bras, BREBIS, david, fleche, fronde, galet, garnir, houlette, jambe, NIVEAU_EAU, oeil, remplir, sol, tas, THEMES,
} from "./berger-decor.ts";
import { type Evenement, guide, type Partie, RAYON_BERGERIE, type Zone } from "./berger.ts";

export interface Rendu {
  /** `presente` : avant de jouer, la caméra regarde David de près. */
  peindre(vue: { partie: Partie; maintenant: number; presente: boolean }): void;
  reagir(evenement: Evenement, partie: Partie): void;
  detruire(): void;
}

const GRAINS = 50;
const TIRS = 5;

/** Affiche une zone dans `hote`. Lève une erreur si l'appareil n'affiche pas la 3D. */
export function afficherZone(hote: HTMLElement, zone: Zone, calme: boolean): Rendu {
  const rendu = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const toile = rendu.domElement;
  rendu.setPixelRatio(Math.min(devicePixelRatio, 2));
  toile.setAttribute("aria-hidden", "true");
  hote.append(toile);

  const theme = THEMES[zone.id];
  const scene = new Scene();
  scene.background = new Color(theme.ciel);
  scene.fog = new Fog(theme.ciel, ...theme.brume);
  const camera = new PerspectiveCamera(46, 1, 0.5, 90);
  const matiere = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const eclat = new MeshBasicMaterial({ vertexColors: true, fog: false });

  scene.add(new HemisphereLight(theme.ambiance.ciel, theme.ambiance.sol, theme.ambiance.force));
  const soleil = new DirectionalLight("#fff0cf", theme.ambiance.soleil);
  soleil.position.set(-0.6, 1, 0.5);
  scene.add(soleil);
  const lampe = new PointLight("#ffdcae", theme.lampe, 17, 1.2);
  if (theme.lampe > 0) scene.add(lampe);

  scene.add(new Mesh(sol(zone), matiere));
  for (const { forme, poses } of garnir(zone)) scene.add(remplir(new InstancedMesh(forme(), matiere, poses.length), poses));
  if (zone.carte.some((ligne) => ligne.includes("~"))) {
    const [l, p] = [zone.carte[0].length * 2, zone.carte.length * 2];
    const eau = new Mesh(new PlaneGeometry(l, p).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: "#5cc0e8" }));
    eau.position.set(l / 2, NIVEAU_EAU, p / 2);
    scene.add(eau);
  }

  const halo = (rayon: number, couleur: string, opacite: number, y: number) => {
    const mesh = new Mesh(new CircleGeometry(rayon, 28).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: couleur, transparent: true, opacity: opacite, depthWrite: false }));
    mesh.position.y = y;
    return mesh;
  };

  // La bergerie : de la paille, et une colonne de lumière quand il est temps de rentrer.
  const paille = halo(RAYON_BERGERIE + 0.3, "#ffe08a", 0.8, 0.02);
  paille.position.set(zone.bergerie.x, 0.02, zone.bergerie.z);
  const colonne = new Mesh(
    new CylinderGeometry(RAYON_BERGERIE, RAYON_BERGERIE, 7, 24, 1, true),
    new MeshBasicMaterial({ color: "#ffe88a", transparent: true, opacity: 0, depthWrite: false, side: DoubleSide, fog: false }),
  );
  colonne.position.set(zone.bergerie.x, 3.5, zone.bergerie.z);
  scene.add(paille, colonne);

  // Les reflets de l'eau : de petits traits clairs qui dérivent.
  const eaux = zone.carte.flatMap((ligne, r) => [...ligne].flatMap((c, i) => (c === "~" ? [{ x: i * 2 + 1, z: r * 2 + 1 }] : [])));
  const reflets = new InstancedMesh(new PlaneGeometry(0.7, 0.07).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: "#d6f3ff", transparent: true, opacity: 0.8 }), Math.max(1, eaux.length));
  reflets.frustumCulled = false;
  reflets.visible = eaux.length > 0;
  scene.add(reflets);

  // Derrière un arbre ou un rocher, on devine encore les personnages : leur ombre d'abord, eux ensuite.
  const vivante = new MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true });
  const silhouette = (couleur: string) => new MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.45, depthFunc: GreaterDepth, depthWrite: false, fog: false });
  const ombres = { david: silhouette("#1f4f9a"), bete: silhouette("#a02a1a"), brebis: silhouette("#ffffff") };
  const partie = (forme: BufferGeometry, qui: keyof typeof ombres) => {
    const mesh = new Mesh(forme, vivante);
    mesh.renderOrder = 3;
    const cachee = new Mesh(forme, ombres[qui]);
    cachee.renderOrder = 2;
    mesh.add(cachee);
    return mesh;
  };

  const heros = new Group();
  const corps = new Group();
  corps.add(partie(david(), "david"));
  const formeJambe = jambe();
  const formeBras = bras();
  const jambes = [-1, 1].map((cote) => {
    const une = partie(formeJambe, "david");
    une.position.set(cote * 0.16, 0.46, 0);
    corps.add(une);
    return une;
  });
  const [gauche, droit] = [-1, 1].map((cote) => {
    const un = partie(formeBras, "david");
    un.position.set(cote * 0.31, 1.1, 0);
    un.rotation.z = cote * 0.28;
    corps.add(un);
    return un;
  });
  // Il regarde vers nous : sa main gauche est du côté des x positifs.
  const baton = partie(houlette(), "david");
  baton.position.set(0, -0.48, 0.06);
  baton.rotation.z = -0.42;
  droit.add(baton);
  const lanceur = partie(fronde(), "david");
  lanceur.position.set(0, -0.5, 0);
  gauche.add(lanceur);
  heros.add(corps, halo(0.5, "#1d2a18", 0.3, 0.03));
  scene.add(heros);

  const formesPattes = { brebis: BREBIS.patte(), loup: BETES.loup.patte(), ours: BETES.ours.patte(), lion: BETES.lion.patte() };
  const formesCorps = { brebis: BREBIS.corps(), loup: BETES.loup.corps(), ours: BETES.ours.corps(), lion: BETES.lion.corps() };
  const formeOeil = oeil();
  // Transparente pour passer après les silhouettes, qui la couvriraient.
  const regards = new MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false });
  const animal = (genre: keyof typeof formesCorps) => {
    const modele = genre === "brebis" ? BREBIS : BETES[genre];
    const qui = genre === "brebis" ? "brebis" : "bete";
    const groupe = new Group();
    const buste = new Group();
    buste.add(partie(formesCorps[genre], qui));
    const [cote, haut, avant, arriere] = modele.pattes;
    const pattes = [[-cote, avant], [cote, avant], [-cote, arriere], [cote, arriere]].map(([x, z]) => {
      const une = partie(formesPattes[genre], qui);
      une.position.set(x, haut, z);
      buste.add(une);
      return une;
    });
    if (genre !== "brebis") {
      for (const c of [-1, 1]) {
        const un = new Mesh(formeOeil, regards);
        un.position.set(c * modele.yeux[0], modele.yeux[1], modele.yeux[2]);
        un.scale.setScalar(genre === "ours" ? 1.2 : 1);
        un.renderOrder = 4;
        buste.add(un);
      }
    }
    groupe.add(buste, halo(genre === "ours" ? 0.95 : 0.6, "#1d2a18", 0.3, 0.03));
    scene.add(groupe);
    return { groupe, buste, pattes, haut };
  };
  const brebis = zone.brebis.map(() => animal("brebis"));
  const formeAlerte = alerte();
  const betes = zone.betes.map(({ genre }) => {
    const signe = new Mesh(formeAlerte, eclat);
    signe.visible = false;
    scene.add(signe);
    return { ...animal(genre), signe };
  });

  const formeTas = tas();
  const reserves = zone.tas.map(({ x, z }) => {
    const un = new Mesh(formeTas, matiere);
    un.position.set(x, 0, z);
    const cercle = halo(0.85, "#ffffff", 0.45, 0.025);
    cercle.position.set(x, 0.025, z);
    scene.add(un, cercle);
    return { un, cercle };
  });
  const formeGalet = galet();
  const tirs = Array.from({ length: TIRS }, () => {
    const un = new Mesh(formeGalet, eclat);
    scene.add(un);
    return un;
  });
  const pointe = new Mesh(fleche(), new MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, fog: false }));
  pointe.renderOrder = 5;
  scene.add(pointe);

  const grains = new InstancedMesh(new SphereGeometry(0.1, 5, 4), new MeshBasicMaterial({ fog: false }), GRAINS);
  grains.instanceMatrix.setUsage(DynamicDrawUsage);
  grains.frustumCulled = false;
  scene.add(grains);
  const vols = Array.from({ length: GRAINS }, () => ({ position: new Vector3(), vitesse: new Vector3(), vie: 0 }));
  let prochain = 0;
  const gerbe = ({ x, z }: { x: number; z: number }, couleur: string, nombre: number) => {
    if (calme) return;
    for (let i = 0; i < nombre; i++) {
      const vol = vols[prochain];
      vol.position.set(x, 0.9, z);
      vol.vitesse.set((Math.random() - 0.5) * 6, 1.5 + Math.random() * 3, (Math.random() - 0.5) * 6);
      vol.vie = 1;
      grains.setColorAt(prochain, new Color(couleur));
      if (grains.instanceColor) grains.instanceColor.needsUpdate = true;
      prochain = (prochain + 1) % GRAINS;
    }
  };

  const taille = () => {
    const [largeur, hauteur] = [hote.clientWidth, hote.clientHeight];
    if (largeur === 0 || hauteur === 0) return;
    rendu.setSize(largeur, hauteur, false);
    camera.aspect = largeur / hauteur;
    camera.updateProjectionMatrix();
  };
  taille();
  const surTaille = new ResizeObserver(taille);
  surTaille.observe(hote);

  const matrice = new Matrix4();
  const regard = new Vector3();
  const but = new Vector3();
  let suivi = false;
  let precedent = 0;
  /** De 1 à 0 : la fronde tourne et part. */
  let lancer = 0;

  return {
    peindre({ partie: p, maintenant, presente }) {
      const dt = Math.min(0.05, maintenant - precedent);
      precedent = maintenant;
      const part = (rythme: number) => 1 - Math.exp(-dt * rythme);
      const tourner = (objet: Group, dx: number, dz: number) => {
        const angle = Math.atan2(dx, dz) - objet.rotation.y;
        objet.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * part(14);
      };

      const { david: d } = p;
      heros.position.set(d.x, 0, d.z);
      tourner(heros, d.dx, d.dz);
      const pas = d.bouge ? Math.sin(d.pas * 3.4) : 0;
      jambes.forEach((une, i) => { une.rotation.x = MathUtils.lerp(une.rotation.x, pas * (i ? 0.85 : -0.85), part(20)); });
      lancer = Math.max(0, lancer - dt * 3);
      gauche.rotation.x = lancer > 0 ? -2.6 + Math.sin(lancer * 12) * 0.5 : -pas * 0.6;
      lanceur.rotation.x = lancer > 0 ? lancer * 22 : 0;
      droit.rotation.x = -0.35 + pas * 0.2;
      baton.rotation.x = 0.35 - pas * 0.2;
      corps.position.y = calme || !d.bouge ? 0 : Math.abs(pas) * 0.06;
      // Blessé, il clignote ; vaincu, il s'assoit.
      corps.visible = calme || d.invincible === 0 || p.etat !== "jeu" || Math.floor(maintenant * 11) % 2 === 0;
      if (p.etat === "perdu") corps.position.y = MathUtils.lerp(corps.position.y, -0.35, 0.9);
      if (p.etat === "gagne" && !calme) corps.position.y = Math.abs(Math.sin(maintenant * 7)) * 0.35;
      lampe.position.set(d.x, 3.4, d.z + 1.4);

      const animer = ({ pattes }: { pattes: Mesh[] }, avance: number) => pattes.forEach((une, i) => { une.rotation.x = Math.sin(avance * 5 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.6; });
      p.brebis.forEach((b, i) => {
        const dessin = brebis[i];
        dessin.groupe.position.set(b.x, 0, b.z);
        tourner(dessin.groupe, b.etat === "rentree" ? 0 : b.dx, b.etat === "rentree" ? 1 : b.dz);
        animer(dessin, b.pas);
        dessin.buste.position.y = calme ? 0 : b.etat === "perdue" || p.etat === "gagne" ? Math.max(0, Math.sin(maintenant * 5 + i * 2)) * 0.14 : 0;
      });
      p.betes.forEach((b, i) => {
        const dessin = betes[i];
        dessin.groupe.position.set(b.x, 0, b.z);
        tourner(dessin.groupe, b.dx, b.dz);
        animer(dessin, b.pas * (b.genre === "ours" ? 0.55 : 0.75));
        const couche = b.etat === "dort";
        const dresse = b.etat === "annonce";
        const vers = part(10);
        const { buste } = dessin;
        buste.position.y = MathUtils.lerp(buste.position.y, couche ? -dessin.haut * 0.75 : dresse && b.genre === "lion" ? -0.16 : 0, vers);
        buste.rotation.x = MathUtils.lerp(buste.rotation.x, dresse && b.genre === "ours" ? -0.5 : 0, vers);
        buste.scale.setScalar(b.touchee > 0 ? 1.12 : 1);
        if (couche) dessin.pattes.forEach((une, n) => { une.rotation.x = n < 2 ? -1.4 : 1.4; });
        dessin.signe.visible = dresse;
        dessin.signe.position.set(b.x, (b.genre === "ours" ? 2.5 : 2) + (calme ? 0 : Math.sin(maintenant * 16) * 0.08), b.z);
      });

      reserves.forEach(({ un, cercle }, i) => {
        const pret = p.tas[i].reste === 0;
        un.scale.setScalar(MathUtils.lerp(un.scale.x, pret ? 1 : 0.35, part(9)));
        cercle.visible = pret;
      });
      tirs.forEach((un, i) => {
        const tir = p.tirs[i];
        un.visible = tir !== undefined;
        if (tir) un.position.set(tir.x, 0.95, tir.z);
      });
      eaux.forEach(({ x, z }, i) => {
        const derive = ((calme ? 0 : maintenant * 0.35) + i * 0.37) % 1;
        const largeur = Math.sin(derive * Math.PI);
        reflets.setMatrixAt(i, matrice.makeScale(largeur, 1, 1).setPosition(x + Math.sin(i * 5.3) * 0.5, NIVEAU_EAU + 0.02, z - 1 + derive * 2));
      });
      reflets.instanceMatrix.needsUpdate = true;

      // La flèche tourne autour de David. Près du but, elle s'efface.
      const ou = presente ? null : guide(p, zone);
      const loin = ou ? Math.hypot(ou.x - d.x, ou.z - d.z) : 0;
      pointe.visible = ou !== null && loin > 3.2;
      if (ou && pointe.visible) {
        const angle = Math.atan2(ou.x - d.x, ou.z - d.z);
        const rayon = 1.55 + (calme ? 0 : Math.sin(maintenant * 6) * 0.12);
        pointe.position.set(d.x + Math.sin(angle) * rayon, 0.12, d.z + Math.cos(angle) * rayon);
        pointe.rotation.y = angle;
      }
      const lumiere = colonne.material;
      lumiere.opacity = MathUtils.lerp(lumiere.opacity, p.brebis.some((b) => b.etat === "suit") ? 0.3 : 0, part(4));
      colonne.visible = lumiere.opacity > 0.01;

      vols.forEach((vol, i) => {
        vol.vie = Math.max(0, vol.vie - dt * 1.8);
        vol.position.addScaledVector(vol.vitesse, dt);
        vol.vitesse.y -= dt * 8;
        grains.setMatrixAt(i, matrice.makeScale(vol.vie, vol.vie, vol.vie).setPosition(vol.position));
      });
      grains.instanceMatrix.needsUpdate = true;

      // Sur un écran étroit, on recule pour voir venir les bêtes de côté.
      const etroit = MathUtils.clamp(1.5 - camera.aspect, 0, 1);
      if (presente) {
        const tour = calme ? 0.3 : Math.sin(maintenant * 0.5) * 0.45;
        but.set(d.x + Math.sin(tour) * (5.4 + etroit * 2), 2.5, d.z + Math.cos(tour) * (5.4 + etroit * 2));
        camera.position.copy(but);
        // Le bas de l'écran est pris par les repères.
        regard.set(d.x, 0.15 - etroit * 0.5, d.z);
        suivi = false;
      } else {
        const lie = suivi ? part(6) : part(3.5);
        const recul = 0.92 + etroit * 0.28;
        but.set(d.x + d.dx * 0.5, 11 * recul, d.z + 8.2 * recul);
        camera.position.lerp(but, lie);
        but.set(d.x + d.dx * 0.5, 0.4, d.z - 0.4);
        regard.lerp(but, lie);
        suivi ||= camera.position.distanceTo(but) > 9;
      }
      camera.lookAt(regard);
      rendu.render(scene, camera);
    },

    reagir(evenement, p) {
      switch (evenement.genre) {
        case "tir": lancer = 1; break;
        case "trouvee": gerbe(p.brebis[evenement.brebis], "#ffffff", 10); break;
        case "rentree": gerbe(p.brebis[evenement.brebis], "#ffd84a", 14); break;
        case "apeuree": gerbe(p.brebis[evenement.brebis], "#b9a6ff", 8); break;
        case "touchee": gerbe(p.betes[evenement.bete], "#e6e2ec", 6); break;
        case "chassee": gerbe(p.betes[evenement.bete], "#ffe27a", 12); break;
        case "pierres": gerbe(p.david, "#e6e2ec", 8); break;
        case "blesse": gerbe(p.david, "#ff7a6b", 10); break;
        case "gagne": gerbe(p.david, "#ffd84a", 24);
      }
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
