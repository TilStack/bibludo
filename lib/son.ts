import { lireReglages } from "./reglages";

let contexte: AudioContext | null = null;

function jouer(notes: number[], forme: OscillatorType) {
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
      volume.gain.exponentialRampToValueAtTime(0.16, t + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      source.connect(volume).connect(contexte!.destination);
      source.start(t);
      source.stop(t + 0.22);
    });
  } catch {
    // Pas d'audio disponible : le jeu reste jouable en silence.
  }
}

export const sonJuste = () => jouer([523, 659, 784], "triangle");
export const sonFaux = () => jouer([262, 208], "sine");
export const sonFin = () => jouer([523, 659, 784, 1047], "triangle");
