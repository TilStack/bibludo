import {
  type Camera, Group, Mesh, MeshLambertMaterial, type Object3D, Quaternion, Raycaster, Vector2, Vector3,
} from "three";
import { dessinerMaison } from "./maison-decor.ts";
import { dessinerObjet } from "./maison-objets.ts";
import type { IdObjet, Place } from "./maison.ts";

/** Centre de la maison : elle tourne autour de ce point. */
export const CENTRE = new Vector3(0, 1.75, 0);
/** Rayon d'une sphère qui contient toute la maison, dans tous les sens. */
export const RAYON = 4.75;
export const CHAMP = 30;

export interface Maison {
  /** Ce qui tourne. */
  pivot: Group;
  murs: Mesh[];
  objets: Map<IdObjet, Mesh>;
}

/** Monte la maison et ses objets, sans rien afficher : les tests s'en servent aussi. */
export function construireMaison(places: readonly Place[]): Maison {
  const matiere = () => new MeshLambertMaterial({ vertexColors: true });
  const peinture = matiere();
  const pivot = new Group();
  const contenu = new Group();
  contenu.position.copy(CENTRE).negate();
  pivot.add(contenu);
  const murs = dessinerMaison().map((partie) => new Mesh(partie, peinture));
  contenu.add(...murs);
  const objets = new Map<IdObjet, Mesh>();
  for (const { objet, cachette } of places) {
    const dessin = new Mesh(dessinerObjet(objet), matiere());
    dessin.name = objet;
    dessin.position.set(...cachette.position);
    dessin.rotation.set(cachette.dessous ? Math.PI : 0, ((cachette.angle ?? 0) * Math.PI) / 180, 0);
    objets.set(objet, dessin);
    contenu.add(dessin);
  }
  return { pivot, murs, objets };
}

const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);

/** `lacet` fait le tour de la maison, `tangage` la bascule. Les deux font un tour complet. */
export const orientation = (lacet: number, tangage: number) =>
  new Quaternion().setFromAxisAngle(X, tangage).multiply(new Quaternion().setFromAxisAngle(Y, lacet));

const viseur = new Raycaster();

/** L'objet sous ce point de l'écran (de -1 à 1), ou `null` si c'est un mur, un meuble ou le vide. */
export function objetSous(point: Vector2, camera: Camera, { murs, objets }: Maison): IdObjet | null {
  viseur.setFromCamera(point, camera);
  const [premier] = viseur.intersectObjects<Object3D>([...murs, ...objets.values()], false);
  return (premier?.object.name || null) as IdObjet | null;
}

/** Points repères d'un objet : son centre et le milieu de ses faces, un peu rentrés. */
function reperes(dessin: Mesh) {
  dessin.geometry.computeBoundingBox();
  const boite = dessin.geometry.boundingBox!;
  const centre = boite.getCenter(new Vector3());
  const demi = boite.getSize(new Vector3()).multiplyScalar(0.3);
  return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => new Vector3(centre.x + x * demi.x, centre.y + y * demi.y, centre.z));
}

/** Combien de points repères de cet objet le joueur peut toucher dans cette position, de 0 à 5. */
export function visibilite(id: IdObjet, camera: Camera, maison: Maison) {
  const dessin = maison.objets.get(id);
  if (!dessin) return 0;
  maison.pivot.updateMatrixWorld(true);
  return reperes(dessin).filter((repere) => {
    const ecran = dessin.localToWorld(repere).project(camera);
    return Math.abs(ecran.x) < 1 && Math.abs(ecran.y) < 1 && objetSous(new Vector2(ecran.x, ecran.y), camera, maison) === id;
  }).length;
}

/** Cherche la position d'où l'objet se voit le mieux, en basculant le moins possible. */
export function meilleureVue(id: IdObjet, camera: Camera, maison: Maison) {
  const depart = maison.pivot.quaternion.clone();
  let meilleure = { lacet: 0, tangage: 0, points: 0 };
  for (const degres of [15, 35, 0, -20, -50, 60, 90, -90]) {
    for (let i = 0; i < 24; i++) {
      const [lacet, tangage] = [(i * Math.PI) / 12, (degres * Math.PI) / 180];
      maison.pivot.quaternion.copy(orientation(lacet, tangage));
      const points = visibilite(id, camera, maison);
      if (points > meilleure.points) meilleure = { lacet, tangage, points };
      if (points === 5) break;
    }
    if (meilleure.points >= 4) break;
  }
  maison.pivot.quaternion.copy(depart);
  maison.pivot.updateMatrixWorld(true);
  return meilleure;
}
