import type { Donnees } from "./stockage.ts";

/**
 * Réunit les données de deux appareils, ou d'un appareil et d'un compte, sans rien faire perdre au joueur.
 * L'ordre des appareils ne change ni les records, ni la série, ni la partie du jour.
 */

type Objet = Record<string, unknown>;

const estObjet = (valeur: unknown): valeur is Objet => typeof valeur === "object" && valeur !== null && !Array.isArray(valeur);
const nombre = (valeur: unknown) => (typeof valeur === "number" && Number.isFinite(valeur) ? valeur : 0);

/** Le meilleur score de chaque niveau. */
function records(ici: unknown, ailleurs: unknown) {
  const [a, b] = [ici, ailleurs].map((valeur) => (estObjet(valeur) ? valeur : {}));
  return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((niveau) => [niveau, Math.max(nombre(a[niveau]), nombre(b[niveau]))]));
}

/** Du plus ancien au plus récent : ce qui a été vu ici compte comme le plus récent. */
function vues(ici: unknown, ailleurs: unknown) {
  const [a, b] = [ici, ailleurs].map((valeur) => (Array.isArray(valeur) ? valeur : []));
  return [...b.filter((id) => !a.includes(id)), ...a];
}

/** Mot du jour et série : le jour le plus récent, puis la partie la plus avancée. */
function plusAvance(ici: unknown, ailleurs: unknown) {
  if (!estObjet(ici) || !estObjet(ailleurs)) return estObjet(ici) ? ici : ailleurs;
  const avance = (partie: Objet) => (Array.isArray(partie.essais) ? partie.essais.length : nombre(partie.longueur));
  const ecart = nombre(ailleurs.jour) - nombre(ici.jour) || avance(ailleurs) - avance(ici);
  return ecart > 0 ? ailleurs : ici;
}

/** Chantiers de la muraille : à chaque niveau, celui qui a le plus de portes, puis le plus de points. */
function chantiers(ici: unknown, ailleurs: unknown) {
  const [a, b] = [ici, ailleurs].map((valeur) => (estObjet(valeur) ? valeur : {}));
  const avance = (chantier: unknown) => (estObjet(chantier) ? nombre(chantier.portes) * 1e4 + nombre(chantier.points) : -1);
  return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((niveau) => [niveau, avance(b[niveau]) > avance(a[niveau]) ? b[niveau] : a[niveau]]));
}

/** Les réglages (`bibludo.reglages`) restent ceux de cet appareil. */
export function fusionner(ici: Donnees, ailleurs: Donnees): Donnees {
  return Object.fromEntries(
    [...new Set([...Object.keys(ailleurs), ...Object.keys(ici)])].map((cle) => {
      const [a, b] = [ici[cle], ailleurs[cle]];
      if (a === undefined || b === undefined) return [cle, a ?? b];
      if (cle.endsWith(".records")) return [cle, records(a, b)];
      if (cle.endsWith(".vues")) return [cle, vues(a, b)];
      if (cle.endsWith(".chantier")) return [cle, chantiers(a, b)];
      if (cle.startsWith("bibludo.mot-du-jour.")) return [cle, plusAvance(a, b)];
      return [cle, a];
    }),
  );
}
