import { type Coureur, type Course, REGLES } from "../lib/couronne.ts";

/** Un joueur attentif : il vise le passage étroit, la croix et les lumières, et s'écarte du reste. */
export function piloter(course: Course, c: Coureur) {
  const { demiLargeur } = REGLES[course.niveau];
  let vise = c.d;
  for (const objet of course.objets.slice(c.passes)) {
    if (objet.s > c.s + 38) break;
    if (objet.genre !== "fardeau" && objet.genre !== "pierre") {
      vise = objet.d;
      break;
    }
    if (Math.abs(objet.d - vise) > 2.4) continue;
    const autres = course.objets.filter((o) => Math.abs(o.s - objet.s) < 6 && (o.genre === "fardeau" || o.genre === "pierre"));
    const libres = Array.from({ length: 21 }, (_, i) => (i / 10 - 1) * (demiLargeur - 1)).filter((d) => autres.every((o) => Math.abs(o.d - d) > 2.3));
    vise = libres.sort((a, b) => Math.abs(a - c.d) - Math.abs(b - c.d))[0];
    break;
  }
  if (Math.abs(vise) > demiLargeur - 0.8) vise = Math.sign(vise) * (demiLargeur - 0.8);
  // Où sera le char dans un instant s'il garde cette direction ?
  const ecart = vise - (c.d + c.angle * c.vitesse * 0.35);
  return Math.abs(ecart) < 0.35 ? 0 : Math.sign(ecart);
}
