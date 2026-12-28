import {
  BoxGeometry, BufferAttribute, type BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, IcosahedronGeometry,
  Matrix4, Quaternion, Shape, TorusGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

type Trio = readonly [number, number, number];
interface Options { tourne?: Trio; echelle?: number | Trio }

const rad = (degres: number) => (degres * Math.PI) / 180;

/**
 * Assemble des formes simples de couleur unie en un seul dessin à facettes.
 * Un seul dessin par objet, et un seul pour toute la maison : un petit téléphone suit sans peine.
 */
export class Atelier {
  private pieces: BufferGeometry[] = [];

  forme(geometrie: BufferGeometry, couleur: string, position: Trio, { tourne = [0, 0, 0], echelle = 1 }: Options = {}) {
    const piece = geometrie.index ? geometrie.toNonIndexed() : geometrie;
    piece.deleteAttribute("uv");
    const taille = typeof echelle === "number" ? [echelle, echelle, echelle] as const : echelle;
    piece.applyMatrix4(new Matrix4().compose(
      new Vector3(...position), new Quaternion().setFromEuler(new Euler(rad(tourne[0]), rad(tourne[1]), rad(tourne[2]))), new Vector3(...taille),
    ));
    // Recalculées sans sommets partagés, les normales donnent un aspect de papier plié.
    piece.computeVertexNormals();
    const { r, g, b } = new Color(couleur);
    const nombre = piece.getAttribute("position").count;
    const couleurs = new Float32Array(nombre * 3);
    for (let i = 0; i < nombre; i++) couleurs.set([r, g, b], i * 3);
    piece.setAttribute("color", new BufferAttribute(couleurs, 3));
    this.pieces.push(piece);
    return this;
  }

  /** `y` est le bas de la boîte. */
  boite(l: number, h: number, p: number, couleur: string, [x, y, z]: Trio, options?: Options) {
    return this.forme(new BoxGeometry(l, h, p), couleur, [x, y + h / 2, z], options);
  }

  /** `y` est le bas du cylindre. */
  cylindre(haut: number, bas: number, h: number, couleur: string, [x, y, z]: Trio, options?: Options, cotes = 12) {
    return this.forme(new CylinderGeometry(haut, bas, h, cotes), couleur, [x, y + h / 2, z], options);
  }

  /** `y` est le bas du cône. */
  cone(rayon: number, h: number, couleur: string, [x, y, z]: Trio, options?: Options, cotes = 8) {
    return this.forme(new ConeGeometry(rayon, h, cotes), couleur, [x, y + h / 2, z], options);
  }

  boule(rayon: number, couleur: string, position: Trio, options?: Options, detail = 1) {
    return this.forme(new IcosahedronGeometry(rayon, detail), couleur, position, options);
  }

  anneau(rayon: number, epaisseur: number, couleur: string, position: Trio, options?: Options, cotes = 14) {
    return this.forme(new TorusGeometry(rayon, epaisseur, 5, cotes), couleur, position, options);
  }

  /** Un trait droit entre deux points. */
  trait(de: Trio, a: Trio, epaisseur: number, couleur: string) {
    const [debut, fin] = [new Vector3(...de), new Vector3(...a)];
    const sens = fin.clone().sub(debut);
    const geometrie = new BoxGeometry(epaisseur, sens.length(), epaisseur);
    geometrie.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), sens.clone().normalize()));
    const milieu = debut.add(fin).multiplyScalar(0.5);
    return this.forme(geometrie, couleur, [milieu.x, milieu.y, milieu.z]);
  }

  /** Un contour plat, avec des trous, épaissi vers les z positifs. */
  decoupe(contour: Shape, epaisseur: number, couleur: string, position: Trio, options?: Options) {
    return this.forme(new ExtrudeGeometry(contour, { depth: epaisseur, bevelEnabled: false, curveSegments: 8 }), couleur, position, options);
  }

  assembler() {
    return mergeGeometries(this.pieces);
  }
}

/** Un contour fermé. */
export function contour(...points: readonly (readonly [number, number])[]) {
  const forme = new Shape();
  points.forEach(([x, y], i) => (i === 0 ? forme.moveTo(x, y) : forme.lineTo(x, y)));
  return forme;
}
