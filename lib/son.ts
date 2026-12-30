import { lireReglages } from "./reglages";

let contexte: AudioContext | null = null;

function jouer(notes: number[], forme: OscillatorType, duree = 0.2, force = 0.16) {
  if (!lireReglages().son) return;
  try {
    contexte ??= new AudioContext();
    void contexte.resume();
    const debut = contexte.currentTime;
    notes.forEach((frequence, i) => {
      const t = debut + i * 0.11;
      const source = contexte!.createOscillator();
      const volume = contexte!.createGain();
      source.type = forme;
      source.frequency.value = frequence;
      volume.gain.setValueAtTime(0.0001, t);
      volume.gain.exponentialRampToValueAtTime(force, t + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      source.connect(volume).connect(contexte!.destination);
      source.start(t);
      source.stop(t + duree + 0.02);
    });
  } catch {
    // Pas d'audio disponible : le jeu reste jouable en silence.
  }
}

export const sonJuste = () => jouer([523, 659, 784], "triangle");
/** Un ballon qui éclate, de plus en plus aigu au fil de la série. */
export const sonEclat = (serie: number) => jouer([150, 440 * 2 ** (Math.min(serie, 12) / 12)], "triangle", 0.12, 0.2);
/** Des sons brefs, pour les gestes qui reviennent souvent. */
export const sonSaut = () => jouer([330, 440], "triangle", 0.1, 0.07);
export const sonLumiere = () => jouer([988, 1319], "triangle", 0.14, 0.09);
export const sonBoue = () => jouer([150, 110], "sine", 0.18, 0.2);
/** Une brebis bêle : une voix qui tremble. */
export const sonBele = () => jouer([466, 440, 466, 440, 415], "sawtooth", 0.13, 0.045);
/** Une bête a vu le joueur. */
export const sonGronde = () => jouer([98, 87, 78], "sawtooth", 0.24, 0.09);
/** Une pierre part de la fronde. */
export const sonFronde = () => jouer([587, 392], "triangle", 0.09, 0.09);
/** Le fardeau tombe. */
export const sonLibre = () => jouer([392, 523, 659, 784, 1047, 1319], "triangle", 0.5, 0.13);
export const sonFaux = () => jouer([262, 208], "sine");
export const sonFin = () => jouer([523, 659, 784, 1047], "triangle");
export const sonTic = () => jouer([880], "sine", 0.08);
/** Une note de trompette. */
export const sonCor = (frequence: number, secondes = 0.38) => jouer([frequence], "sawtooth", secondes, 0.1);

/* --- L'écran de chargement --- */

/** Vrai si le son est voulu et permis. Un navigateur le refuse souvent avant le premier geste, l'application jamais. */
export async function sonPermis() {
  if (!lireReglages().son) return false;
  try {
    contexte ??= new AudioContext();
    if (contexte.state === "running") return true;
    // Sans geste, cette promesse peut rester en attente.
    void contexte.resume().catch(() => {});
    await new Promise((fini) => setTimeout(fini, 250));
    return (contexte.state as AudioContextState) === "running";
  } catch {
    return false;
  }
}

interface Note {
  /** En secondes, depuis le début du morceau. */
  a: number;
  frequence: number;
  duree: number;
  force: number;
  forme?: OscillatorType;
  /** Fréquence d'arrivée, pour un tambour. */
  vers?: number;
  /** Une attaque plus lente, pour les accords. */
  attaque?: number;
}

/** Joue un morceau avec un peu d'écho. Renvoie de quoi l'éteindre en douceur. */
function morceau(ctx: BaseAudioContext, notes: Note[]) {
  const debut = ctx.currentTime + 0.03;
  const sortie = ctx.createGain();
  const filtre = ctx.createBiquadFilter();
  const echo = ctx.createDelay(1);
  const retour = ctx.createGain();
  filtre.type = "lowpass";
  filtre.frequency.value = 3200;
  echo.delayTime.value = 0.19;
  retour.gain.value = 0.26;
  sortie.connect(filtre).connect(ctx.destination);
  filtre.connect(echo).connect(retour).connect(echo);
  retour.connect(ctx.destination);
  for (const { a, frequence, duree, force, forme = "triangle", vers, attaque = 0.012 } of notes) {
    const t = debut + a;
    const source = ctx.createOscillator();
    const volume = ctx.createGain();
    source.type = forme;
    source.frequency.setValueAtTime(frequence, t);
    if (vers) source.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.6);
    volume.gain.setValueAtTime(0.0001, t);
    volume.gain.exponentialRampToValueAtTime(force, t + attaque);
    volume.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    source.connect(volume).connect(sortie);
    source.start(t);
    source.stop(t + duree + 0.05);
  }
  return () => sortie.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
}

const RE = 293.66;
/** Une note, en demi-tons au-dessus du ré. */
const ton = (demi: number) => RE * 2 ** (demi / 12);

/** La harpe qui monte pendant le chargement, comme l'arc-en-ciel. */
export const MONTEE: Note[] = [-12, -5, 0, 4, 7, 12, 9, 12, 16, 19, 16, 19, 24].map((demi, i) => ({
  a: i * 0.145, frequence: ton(demi), duree: 0.75, force: 0.13 + i * 0.006,
}));

const cuivre = (a: number, demi: number, duree: number, force = 0.075): Note[] => [
  { a, frequence: ton(demi), duree, force, forme: "sawtooth", attaque: 0.03 },
  { a, frequence: ton(demi) * 1.004, duree, force: force * 0.7, forme: "sawtooth", attaque: 0.04 },
];
const tambour = (a: number, force = 0.34): Note => ({ a, frequence: 150, vers: 52, duree: 0.42, force, forme: "sine" });

/** La fanfare de l'ouverture : un appel, une réponse, puis l'accord et ses clochettes. */
export const OUVERTURE: Note[] = [
  tambour(0), tambour(0.42, 0.24), tambour(0.84, 0.4), tambour(0.98, 0.2),
  ...cuivre(0, 7, 0.16), ...cuivre(0.14, 7, 0.16), ...cuivre(0.28, 12, 0.3), ...cuivre(0.56, 11, 0.16), ...cuivre(0.7, 14, 0.18),
  ...cuivre(0.84, 16, 1.7, 0.08), ...cuivre(0.84, 12, 1.7, 0.05), ...cuivre(0.84, 7, 1.7, 0.05), ...cuivre(0.84, 0, 1.8, 0.05),
  ...[24, 28, 31, 36].map((demi, i): Note => ({ a: 0.94 + i * 0.09, frequence: ton(demi), duree: 0.9, force: 0.06, forme: "sine" })),
];

let eteindre = () => {};

function lancer(notes: Note[]) {
  eteindre();
  if (!lireReglages().son) return;
  try {
    contexte ??= new AudioContext();
    void contexte.resume();
    eteindre = morceau(contexte, notes);
  } catch {
    // Pas d'audio disponible : l'écran s'ouvre en silence.
  }
}

export const sonMontee = () => lancer(MONTEE);
export const sonOuverture = () => lancer(OUVERTURE);
