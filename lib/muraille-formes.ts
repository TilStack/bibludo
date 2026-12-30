import { type BufferGeometry, Group, type Material, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Object3D } from "three";
import { Atelier, contour } from "./maison-formes.ts";

/** L'atelier de la maison sainte, avec de quoi poser directement un dessin dans la scène de la muraille. */
export class Chantier extends Atelier {
  /** Une plaque épaisse, d'après les points de son contour. */
  plaque(points: readonly (readonly [number, number])[], epaisseur: number, couleur: string, position: readonly [number, number, number], options?: Parameters<Atelier["decoupe"]>[4]) {
    return this.decoupe(contour(...points), epaisseur, couleur, position, options);
  }

  mesh(matiere: Material = MATIERE) {
    const mesh = new Mesh<BufferGeometry, Material>(this.assembler(), matiere);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

export const MATIERE = new MeshLambertMaterial({ vertexColors: true });
/** Sans ombre ni brume : les flammes et les fenêtres éclairées. */
export const LUISANT = new MeshBasicMaterial({ vertexColors: true, fog: false });

/** Un hasard fixe : le décor ne change pas d'une partie à l'autre. */
export const alea = (n: number) => {
  const v = Math.sin(n * 127.1 + 74.7) * 43758.5453;
  return v - Math.floor(v);
};

export function place<O extends Object3D>(objet: O, x = 0, y = 0, z = 0, tour = 0, taille = 1) {
  objet.position.set(x, y, z);
  objet.rotation.y = (tour * Math.PI) / 180;
  objet.scale.setScalar(taille);
  return objet;
}

export const groupe = (...objets: Object3D[]) => new Group().add(...objets);
