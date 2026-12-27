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
export const sonFaux = () => jouer([262, 208], "sine");
export const sonFin = () => jouer([523, 659, 784, 1047], "triangle");
export const sonTic = () => jouer([880], "sine", 0.08);
/** Une note de trompette. */
export const sonCor = (frequence: number, secondes = 0.38) => jouer([frequence], "sawtooth", secondes, 0.1);
