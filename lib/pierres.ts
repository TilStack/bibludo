import type { Langue } from "./langues.ts";
import { ALPHABETS, enLettres } from "./mots-meles.ts";
import { melanger, type Niveau } from "./quiz.ts";

/** Une pierre à poser. La pierre blanche n'a pas de lettre tant qu'on ne lui en a pas donné une. */
export interface Pierre {
  id: number;
  lettre: string;
  blanche?: true;
}

export interface Tresor {
  mot: string;
  indice: string;
  reference: string;
}

/** 0 : absent de la Bible. 1 à 3 : de plus en plus courant dans la Bible, ce qui règle la force de l'agneau. */
export type Frequence = 0 | 1 | 2 | 3;
export type Dictionnaire = ReadonlyMap<string, Frequence>;

/** 0 : la personne qui commence. 1 : l'agneau, ou la deuxième personne. */
export type Joueur = 0 | 1;

export interface Partie {
  cases: (Pierre | null)[];
  sac: Pierre[];
  mains: [Pierre[], Pierre[]];
  scores: [number, number];
  tour: Joueur;
  /** Tours passés de suite, sans mot posé. */
  passes: number;
  finie: boolean;
}

/** Des pierres de la main, chacune avec la case où elle va. */
export type Pose = { case: number; pierre: Pierre }[];

export interface MotPose {
  mot: string;
  cases: number[];
  points: number;
  tresor: boolean;
}

export type Erreur = "aligne" | "angulaire" | "touche" | "court" | "inconnu";
export type Coup = { erreur: Erreur; mots: string[] } | { erreur?: undefined; mots: MotPose[]; points: number; maison: boolean };

type Hasard = () => number;

export const COTE = 11;
export const CASES = COTE * COTE;
/** La pierre angulaire, au milieu : le premier mot passe dessus. */
export const ANGULAIRE = (CASES - 1) / 2;
export const MAIN = 7;
/** Les dictionnaires de `public/mots/` s'arrêtent à cette longueur. */
export const LONGUEUR_MAXIMUM = 8;
export const POINTS_TRESOR = 10;
/** Prime pour qui pose ses sept pierres d'un coup. */
export const POINTS_MAISON = 30;
export const PRIX_CONSEIL = 5;
export const PIERRES_BLANCHES = 2;
/** Quatre tours passés de suite, deux par joueur : la partie s'arrête. */
export const PASSES_MAXIMUM = 4;

/**
 * En chinois, presque tous les mots ont deux caractères : exiger un mot partout où deux pierres se touchent
 * bloquerait vite le plateau. Seul le mot posé doit exister, et les mots croisés par chance comptent aussi.
 */
const VOISINS_LIBRES: readonly Langue[] = ["zh"];

export type Prime = "L2" | "L3" | "M2" | "M3";

/** Un quart du plateau, avec la colonne et la ligne du milieu. Le reste est symétrique. */
const QUART = [
  "..T..l",
  ".L..M.",
  "T..l..",
  "..l..L",
  ".M..l.",
  "l..L.M",
];
const PRIMES: Record<string, Prime | undefined> = { l: "L2", L: "L3", M: "M2", T: "M3" };
const replier = (n: number) => Math.min(n, COTE - 1 - n);

export const PLATEAU: readonly (Prime | undefined)[] = Array.from({ length: CASES }, (_, c) =>
  PRIMES[QUART[replier(Math.floor(c / COTE))][replier(c % COTE)]]);

/**
 * Les pierres du sac de chaque langue, rangées par points. Les quantités suivent les lettres des mots
 * courants de la Bible de cette langue. Le chinois a des caractères choisis pour se combiner entre eux.
 */
export const SACS: Record<Langue, Record<number, string>> = {
  fr: { 1: "EEEEEEEEEEAAAAAAIIIIISSSSRRRRR", 2: "TTTTNNNNOOOOUUU", 3: "LLLCCPPMM", 4: "DDVGB", 6: "FHZ", 8: "JQ", 9: "XY" },
  en: { 1: "EEEEEEEEAAAAASSSSRRRRTTTT", 2: "IIIIOOOONNNNLLL", 3: "DDDHHUU", 4: "CGPMYWB", 6: "FFVK", 9: "JXQZ" },
  de: { 1: "EEEEEEEEEENNNNNTTTTRRRR", 2: "SSSSAAAAAIIIIHHHLLLUUU", 3: "GGOODDB", 4: "FMMCC", 6: "KWZ", 8: "PVJ" },
  es: { 1: "AAAAAAAAAEEEEEEEOOOOOORRRRRSSSS", 2: "IIIINNNNDDDLLL", 3: "CCTTTUU", 4: "MMPB", 6: "VGH", 8: "JFZ", 9: "YQ" },
  it: { 1: "AAAAAAAAEEEEEEEIIIIIIOOOOOO", 2: "RRRRRTTTTSSSSNNNN", 3: "CCCLLDDPP", 4: "MUUVG", 6: "FB", 8: "ZH", 9: "Q" },
  zh: { 1: "人人人人上上上上下下下来来来出出出不不不前前", 2: "所所得面面过先可可行行为以以地地水水大大心心中有", 3: "分用日天天子主生亚亚利利拉撒", 4: "约伯马拿沙圣光神" },
  ru: { 1: "ОООООООЕЕЕЕЕЕАААААИИИИИ", 2: "ТТТТССССЛЛЛВВВРРРННН", 3: "ДДДМММУУППКК", 4: "ГБЬЯЫЗ", 6: "ЖЙШЧХ", 8: "ЮЦ", 9: "ЩФЭ" },
  ar: { 1: "ااااااااااالللللليييييمممم", 2: "ووووننننبببرررععهه", 3: "سسككتتددفق", 4: "ةجحخش", 6: "ذصطثئء", 8: "ضزىغظ" },
  he: { 1: "ייייייייוווווווממממממההההה", 2: "אאאאאבבבבללללששששררר", 3: "נננתתתעעכככדד", 4: "חחפפק", 6: "צסג", 8: "זט" },
};

const POINTS_LETTRES = Object.fromEntries(Object.entries(SACS).map(([langue, sac]) => [
  langue, new Map(Object.entries(sac).flatMap(([points, lettres]) => [...lettres].map((l) => [l, Number(points)] as const))),
])) as unknown as Record<Langue, Map<string, number>>;

export const pointsPierre = (langue: Langue, { lettre, blanche }: Pierre) => (blanche ? 0 : POINTS_LETTRES[langue].get(lettre) ?? 0);

/** Les lettres que la pierre blanche peut prendre. */
export const lettresPossibles = (langue: Langue) => (langue === "zh" ? [...POINTS_LETTRES.zh.keys()] : [...ALPHABETS[langue]]);

/* Dictionnaire */

/** Chaque mot : un signe pour ce qu'il partage avec le précédent et sa fréquence, puis ses dernières lettres. */
export function lireDictionnaire(texte: string, tresors: Iterable<string>): Dictionnaire {
  const mots = new Map<string, Frequence>();
  let avant = "";
  for (const [, signe, fin] of texte.matchAll(/([0-9a-v])([^0-9a-v]+)/g)) {
    const code = parseInt(signe, 32);
    avant = avant.slice(0, code % 8) + fin;
    mots.set(avant, Math.floor(code / 8) as Frequence);
  }
  for (const mot of tresors) mots.set(mot, 3);
  return mots;
}

/** Les mots de la Bible à trouver, avec leur indice et leur verset. Le premier de chaque mot est gardé. */
export function indexerTresors(listes: readonly (readonly Tresor[])[]) {
  const index = new Map<string, Tresor>();
  for (const tresor of listes.flat()) {
    const mot = enLettres(tresor.mot);
    if (mot.length <= LONGUEUR_MAXIMUM && !index.has(mot)) index.set(mot, tresor);
  }
  return index;
}
export type Tresors = ReadonlyMap<string, Tresor>;

/* Partie */

export function creerPartie(langue: Langue, hasard: Hasard = Math.random): Partie {
  const lettres = [...Object.values(SACS[langue]).join("")];
  const sac: Pierre[] = melanger([
    ...lettres.map((lettre, id): Pierre => ({ id, lettre })),
    ...Array.from({ length: PIERRES_BLANCHES }, (_, i): Pierre => ({ id: lettres.length + i, lettre: "", blanche: true })),
  ], hasard);
  return {
    cases: Array<Pierre | null>(CASES).fill(null), sac: sac.slice(2 * MAIN), mains: [sac.slice(0, MAIN), sac.slice(MAIN, 2 * MAIN)],
    scores: [0, 0], tour: 0, passes: 0, finie: false,
  };
}

/** Le mot qui passe par cette case, dans un sens donné. */
function motPar(lettre: (c: number) => string, c: number, vertical: boolean) {
  const pas = vertical ? COTE : 1;
  const rang = vertical ? Math.floor(c / COTE) : c % COTE;
  let debut = rang;
  let fin = rang;
  while (debut > 0 && lettre(c + (debut - 1 - rang) * pas)) debut--;
  while (fin < COTE - 1 && lettre(c + (fin + 1 - rang) * pas)) fin++;
  return Array.from({ length: fin - debut + 1 }, (_, i) => c + (debut + i - rang) * pas);
}

/** Vérifie et compte un coup, sans le jouer. `dico` absent : seules les règles de pose comptent. */
export function evaluer(langue: Langue, cases: Partie["cases"], pose: Pose, dico: Dictionnaire | null, tresors: Tresors): Coup {
  const refus = (erreur: Erreur, mots: string[] = []): Coup => ({ erreur, mots });
  const posees = new Map(pose.map((p) => [p.case, p.pierre]));
  const pierre = (c: number) => posees.get(c) ?? cases[c];
  const lettre = (c: number) => pierre(c)?.lettre ?? "";
  const premier = pose[0].case;
  const surLigne = pose.every((p) => Math.floor(p.case / COTE) === Math.floor(premier / COTE));
  const surColonne = pose.every((p) => p.case % COTE === premier % COTE);
  if (!surLigne && !surColonne) return refus("aligne");

  // Une pierre seule peut former un mot dans les deux sens : le plus long est le mot principal.
  const seule = pose.length === 1;
  const vertical = seule ? motPar(lettre, premier, true).length > motPar(lettre, premier, false).length : surColonne;
  const principal = motPar(lettre, premier, vertical);
  if (pose.some((p) => !principal.includes(p.case))) return refus("aligne");
  const croises = pose.map((p) => motPar(lettre, p.case, !vertical)).filter((mot) => mot.length > 1);
  if (cases.every((c) => c === null)) {
    if (!posees.has(ANGULAIRE)) return refus("angulaire");
    if (principal.length < 2) return refus("court");
  } else if (principal.length === pose.length && croises.length === 0) return refus("touche");

  const ecrire = (mot: number[]) => mot.map(lettre).join("");
  const connu = (mot: number[]) => !dico || dico.has(ecrire(mot));
  let formes = principal.length > 1 ? [principal, ...croises] : croises;
  // Une pierre seule n'a pas de mot principal : un des deux mots suffit.
  if (VOISINS_LIBRES.includes(langue) && (seule ? formes.some(connu) : connu(principal))) formes = formes.filter(connu);
  const ecrits = formes.map(ecrire);
  const inconnus = ecrits.filter((_, i) => !connu(formes[i]));
  if (inconnus.length > 0) return refus("inconnu", [...new Set(inconnus)]);

  const mots = formes.map((mot, i): MotPose => {
    let points = 0;
    let fois = 1;
    for (const c of mot) {
      const valeur = pointsPierre(langue, pierre(c)!);
      // Une prime ne sert qu'une fois, pour la pierre qui la couvre.
      const prime = posees.has(c) ? PLATEAU[c] : undefined;
      points += valeur * (prime === "L2" ? 2 : prime === "L3" ? 3 : 1);
      fois *= prime === "M2" ? 2 : prime === "M3" ? 3 : 1;
    }
    const tresor = tresors.has(ecrits[i]);
    return { mot: ecrits[i], cases: mot, points: points * fois + (tresor ? POINTS_TRESOR : 0), tresor };
  });
  const maison = pose.length === MAIN;
  return { mots, maison, points: mots.reduce((total, m) => total + m.points, 0) + (maison ? POINTS_MAISON : 0) };
}

const autre = (joueur: Joueur): Joueur => (joueur === 0 ? 1 : 0);
/** Une pierre blanche qui revient dans une main ou dans le sac perd sa lettre. */
export const rendre = (pierre: Pierre): Pierre => (pierre.blanche ? { ...pierre, lettre: "" } : pierre);

/** Chacun perd les points des pierres qui lui restent. Celui qui a tout posé gagne celles de l'autre. */
function cloturer(langue: Langue, partie: Partie): Partie {
  const reste = partie.mains.map((main) => main.reduce((total, p) => total + pointsPierre(langue, p), 0));
  const scores = partie.scores.map((score, i) =>
    Math.max(0, score - reste[i]) + (partie.mains[i].length === 0 ? reste[1 - i] : 0)) as Partie["scores"];
  return { ...partie, scores, finie: true };
}

const remplacer = <T,>(paire: [T, T], joueur: Joueur, valeur: T): [T, T] => (joueur === 0 ? [valeur, paire[1]] : [paire[0], valeur]);

/** Joue un coup déjà vérifié par `evaluer`. */
export function poser(langue: Langue, partie: Partie, pose: Pose, points: number): Partie {
  const { tour, sac } = partie;
  const cases = [...partie.cases];
  for (const p of pose) cases[p.case] = p.pierre;
  const jouees = new Set(pose.map((p) => p.pierre.id));
  const main = [...partie.mains[tour].filter((p) => !jouees.has(p.id)), ...sac.slice(0, pose.length)];
  const suite: Partie = {
    cases, sac: sac.slice(pose.length), mains: remplacer(partie.mains, tour, main),
    scores: remplacer(partie.scores, tour, partie.scores[tour] + points), tour: autre(tour), passes: 0, finie: false,
  };
  return main.length === 0 ? cloturer(langue, suite) : suite;
}

/** Échange des pierres contre celles du sac, ou passe si la liste est vide. Dans les deux cas, le tour est fini. */
export function echanger(langue: Langue, partie: Partie, ids: readonly number[], hasard: Hasard = Math.random): Partie {
  const { tour, sac, mains } = partie;
  const n = Math.min(ids.length, sac.length);
  const rendues = mains[tour].filter((p) => ids.slice(0, n).includes(p.id));
  const main = [...mains[tour].filter((p) => !rendues.includes(p)), ...sac.slice(0, n)];
  const suite: Partie = {
    ...partie, sac: melanger([...sac.slice(n), ...rendues.map(rendre)], hasard), mains: remplacer(mains, tour, main),
    tour: autre(tour), passes: partie.passes + 1,
  };
  return suite.passes >= PASSES_MAXIMUM ? cloturer(langue, suite) : suite;
}

/* L'agneau */

export interface CoupTrouve {
  pose: Pose;
  mots: MotPose[];
  points: number;
}

/** Mots connus de l'agneau, et la place qu'il choisit parmi ses coups, du plus faible (0) au meilleur (1). */
export const AGNEAU: Record<Niveau, { frequence: Frequence; force: number }> = {
  0: { frequence: 3, force: 0.45 },
  1: { frequence: 2, force: 0.8 },
  2: { frequence: 1, force: 1 },
};

/** Les pierres de la main qui écrivent ces lettres, ou `null`. Les pierres blanches passent en dernier. */
function piocher(main: readonly Pierre[], lettres: readonly string[]) {
  const reste = [...main];
  const choix: Pierre[] = [];
  for (const lettre of lettres) {
    let i = reste.findIndex((p) => !p.blanche && p.lettre === lettre);
    if (i < 0) i = reste.findIndex((p) => p.blanche);
    if (i < 0) return null;
    const [pierre] = reste.splice(i, 1);
    choix.push(pierre.blanche ? { ...pierre, lettre } : pierre);
  }
  return choix;
}

/**
 * Tous les coups possibles avec des mots assez courants, du plus faible au plus fort.
 * Ligne par ligne : on ne garde que les mots écrits avec la main et les lettres déjà sur la ligne,
 * puis on essaie chaque place. Les mots croisés se vérifient dans tout le dictionnaire.
 */
export function chercherCoups(langue: Langue, partie: Partie, dico: Dictionnaire, tresors: Tresors, frequence: Frequence): CoupTrouve[] {
  const { cases } = partie;
  const main = partie.mains[partie.tour];
  const blanches = main.filter((p) => p.blanche).length;
  const enMain = main.map((p) => p.lettre).join("");
  const vide = cases.every((c) => c === null);
  const connus: string[] = [];
  for (const [mot, f] of dico) if (f >= frequence) connus.push(mot);

  const coups: CoupTrouve[] = [];
  for (let ligne = 0; ligne < 2 * COTE; ligne++) {
    const vertical = ligne >= COTE;
    const numero = ligne % COTE;
    if (vide && numero !== (COTE - 1) / 2) continue;
    const suite = Array.from({ length: COTE }, (_, i) => (vertical ? i * COTE + numero : numero * COTE + i));
    const surLigne = suite.map((c) => cases[c]?.lettre ?? "");
    // Une ligne sans pierre, ni sur elle ni à côté, ne touche rien.
    const voisine = (n: number) => n >= 0 && n < COTE && suite.some((c) => cases[c + (n - numero) * (vertical ? 1 : COTE)]);
    if (!vide && !voisine(numero) && !voisine(numero - 1) && !voisine(numero + 1)) continue;
    const disponibles = enMain + surLigne.join("");
    for (const mot of connus) {
      let manque = 0;
      for (const l of mot) if (!disponibles.includes(l) && ++manque > blanches) break;
      if (manque > blanches) continue;
      const lettres = [...mot];
      placer: for (let debut = 0; debut + lettres.length <= COTE; debut++) {
        if (surLigne[debut - 1] || surLigne[debut + lettres.length]) continue;
        const libres: number[] = [];
        for (let i = 0; i < lettres.length; i++) {
          const deja = surLigne[debut + i];
          if (!deja) libres.push(i);
          else if (deja !== lettres[i]) continue placer;
        }
        if (libres.length === 0 || libres.length > main.length) continue;
        const pierres = piocher(main, libres.map((i) => lettres[i]));
        if (!pierres) continue;
        const pose = libres.map((i, n) => ({ case: suite[debut + i], pierre: pierres[n] }));
        const coup = evaluer(langue, cases, pose, dico, tresors);
        if (coup.erreur === undefined) coups.push({ pose, mots: coup.mots, points: coup.points });
      }
    }
  }
  return coups.sort((a, b) => a.points - b.points);
}

/** Le coup de l'agneau, ou `null` s'il ne trouve rien. */
export function coupAgneau(langue: Langue, partie: Partie, dico: Dictionnaire, tresors: Tresors, niveau: Niveau): CoupTrouve | null {
  const { frequence, force } = AGNEAU[niveau];
  const coups = chercherCoups(langue, partie, dico, tresors, frequence);
  return coups[Math.round((coups.length - 1) * force)] ?? null;
}

/** Le conseil donné au joueur : le meilleur coup parmi les mots les plus courants de la Bible, sinon parmi tous. */
export function conseil(langue: Langue, partie: Partie, dico: Dictionnaire, tresors: Tresors): CoupTrouve | null {
  for (const frequence of [3, 1, 0] as const) {
    const trouve = chercherCoups(langue, partie, dico, tresors, frequence).at(-1);
    if (trouve) return trouve;
  }
  return null;
}
