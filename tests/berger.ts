import { calculerChemins, cible, type Commande, compter, ligneLibre, type Partie, type Point, suivre, type Zone } from "../lib/berger.ts";

/** Un joueur attentif : il va chercher les brebis une à une, tire sur ce qui approche et refait sa réserve de pierres. */
export function piloter(p: Partie, zone: Zone): Commande {
  const { david } = p;
  const ecart = (a: Point) => Math.hypot(a.x - david.x, a.z - david.z);
  const proche = (points: Point[]) => [...points].sort((a, b) => ecart(a) - ecart(b))[0];
  const perdues = p.brebis.filter((b) => b.etat === "perdue");
  const tas = zone.tas.filter((_, i) => p.tas[i].reste === 0);
  const but = p.pierres === 0 && tas.length > 0 ? proche(tas) : compter(p, "suit") > 0 || perdues.length === 0 ? zone.bergerie : proche(perdues);
  const vers = ligneLibre(zone.carte, david, but, 0.45) ? but : suivre(calculerChemins(zone.carte, but), david);
  const n = ecart(vers) || 1;
  const vise = cible(p, zone);
  return { x: (vers.x - david.x) / n, z: (vers.z - david.z) / n, tir: p.pierres > 0 && vise !== undefined && ecart(vise) < 6.5 };
}

/** Un joueur ordinaire : il réagit en retard, et ne tire que sur ce qu'il voit déjà venir de près. */
export function piloterEnRetard(retard = 0.45) {
  let tenue: Commande = { x: 0, z: 0, tir: false };
  let suite = 0;
  return (p: Partie, zone: Zone): Commande => {
    if (p.temps < suite) return { ...tenue, tir: false };
    suite = p.temps + retard;
    return (tenue = piloter(p, zone));
  };
}
