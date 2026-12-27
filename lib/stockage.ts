/**
 * Données du joueur, gardées sur son appareil. Une clé par sujet, toujours préfixée par `bibludo.`.
 *
 * Les écrans lisent et écrivent dans le `localStorage`. Dans l'application mobile, chaque écriture part
 * aussi dans la mémoire native du téléphone : Android enregistre le `localStorage` avec quelques secondes
 * de retard et peut le vider. `scripts/preparer-appli.ts` recopie cette mémoire à chaque ouverture.
 */
export const PREFIXE = "bibludo.";

export type Donnees = Record<string, unknown>;

/** `null` retire la clé. */
function copierDansLeTelephone(cle: string, valeur: string | null) {
  if (!process.env.NEXT_PUBLIC_APPLI) return;
  import("@capacitor/preferences")
    .then(({ Preferences }) => (valeur === null ? Preferences.remove({ key: cle }) : Preferences.set({ key: cle, value: valeur })))
    // Le `localStorage` a déjà la valeur : le jeu continue.
    .catch(() => {});
}

/** Lecture et écriture sans erreur si le stockage est bloqué. */
export function lire<T>(cle: string, defaut: T): T {
  try {
    const brut = localStorage.getItem(cle);
    return brut === null ? defaut : (JSON.parse(brut) as T);
  } catch {
    return defaut;
  }
}

export function ecrire(cle: string, valeur: unknown) {
  const brut = JSON.stringify(valeur);
  copierDansLeTelephone(cle, brut);
  try {
    localStorage.setItem(cle, brut);
  } catch {
    // Navigation privée ou stockage plein : le jeu continue sans mémoire.
  }
}

function cles() {
  try {
    return Object.keys(localStorage).filter((cle) => cle.startsWith(PREFIXE));
  } catch {
    return [];
  }
}

/** Tout ce que Bibludo a gardé sur cet appareil. */
export function toutLire(): Donnees {
  return Object.fromEntries(cles().map((cle) => [cle, lire<unknown>(cle, null)]).filter(([, valeur]) => valeur !== null));
}

/** Remplace tout. Les écrans ouverts gardent leurs anciennes valeurs : recharger la page ensuite. */
export function toutRemplacer(donnees: Donnees) {
  for (const cle of cles()) {
    if (cle in donnees) continue;
    copierDansLeTelephone(cle, null);
    localStorage.removeItem(cle);
  }
  for (const [cle, valeur] of Object.entries(donnees)) if (cle.startsWith(PREFIXE)) ecrire(cle, valeur);
}
