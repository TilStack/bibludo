import type { Langue } from "./langues.ts";

export interface Traits {
  peau: string;
  cheveux: string;
  robe: string;
  /** Hauteur du bas de la barbe : 205 pour une barbe courte, 270 pour une très longue. */
  barbe?: number;
  /** Cheveux longs. */
  longs?: boolean;
  voile?: string;
  bandeau?: string;
  turban?: string;
  coiffe?: "couronne" | "casque" | "nemes" | "laurier";
}

const CLAIR = "#9a623f";
const MOYEN = "#8d5636";
const BRUN = "#7b472b";
const FONCE = "#6d3e26";
const NOIR = "#2a1710";
const CHATAIN = "#4a2a18";
const ROUX = "#8a3f1c";
const GRIS = "#8b8f99";
const BLANC = "#f1f3f7";

/** Un portrait par personnage cité dans `content/fr/paroles.json`, sous son nom français. */
export const PORTRAITS: Record<string, Traits> = {
  Abraham: { peau: MOYEN, cheveux: BLANC, robe: "#8a4fb8", barbe: 262, voile: "#f2dfb4" },
  Adam: { peau: BRUN, cheveux: NOIR, robe: "#4f8a3a", longs: true, barbe: 208 },
  Agar: { peau: FONCE, cheveux: NOIR, robe: "#d98a3a", longs: true, voile: "#c98a1e" },
  Agrippa: { peau: CLAIR, cheveux: CHATAIN, robe: "#7a2f6e", barbe: 210, coiffe: "couronne" },
  Anne: { peau: MOYEN, cheveux: CHATAIN, robe: "#2f8f9d", longs: true, voile: "#5fa9b8" },
  Caleb: { peau: BRUN, cheveux: NOIR, robe: "#b86d24", barbe: 222, bandeau: "#2f8f9d" },
  "Caïn": { peau: BRUN, cheveux: NOIR, robe: "#6f7f3a", barbe: 205 },
  Dalila: { peau: CLAIR, cheveux: NOIR, robe: "#b3264a", longs: true, bandeau: "#ffc629" },
  Daniel: { peau: BRUN, cheveux: CHATAIN, robe: "#35659b", barbe: 214, turban: "#8a5fb8" },
  David: { peau: MOYEN, cheveux: ROUX, robe: "#d98a3a", bandeau: "#d23a22" },
  "Débora": { peau: FONCE, cheveux: GRIS, robe: "#2f6b52", longs: true, bandeau: "#e8c465" },
  "Élie": { peau: BRUN, cheveux: GRIS, robe: "#7a5230", longs: true, barbe: 266 },
  "Élisabeth": { peau: CLAIR, cheveux: BLANC, robe: "#5d8f6a", longs: true, voile: "#f7c3b2" },
  "Élisée": { peau: CLAIR, cheveux: CHATAIN, robe: "#7a5230", barbe: 240, voile: "#c9b08a" },
  "Ésaïe": { peau: MOYEN, cheveux: BLANC, robe: "#35659b", barbe: 262, turban: "#c98a1e" },
  "Ésaü": { peau: CLAIR, cheveux: ROUX, robe: "#5f7a3a", longs: true, barbe: 246 },
  Esther: { peau: BRUN, cheveux: NOIR, robe: "#8a4fb8", longs: true, coiffe: "couronne" },
  "Étienne": { peau: CLAIR, cheveux: CHATAIN, robe: "#f2efe6" },
  "Ève": { peau: BRUN, cheveux: ROUX, robe: "#4f8a3a", longs: true },
  Gamaliel: { peau: CLAIR, cheveux: BLANC, robe: "#14305f", barbe: 268, voile: "#ffffff" },
  "Gédéon": { peau: MOYEN, cheveux: NOIR, robe: "#a4552d", barbe: 212, bandeau: "#f2efe6" },
  Goliath: { peau: CLAIR, cheveux: NOIR, robe: "#6f7787", barbe: 236, coiffe: "casque" },
  Isaac: { peau: MOYEN, cheveux: CHATAIN, robe: "#e8c465" },
  Jacob: { peau: MOYEN, cheveux: CHATAIN, robe: "#3f86d4", barbe: 216, voile: "#e2f1f6" },
  "Jean-Baptiste": { peau: BRUN, cheveux: CHATAIN, robe: "#9b6a3a", longs: true, barbe: 232 },
  "Jérémie": { peau: CLAIR, cheveux: NOIR, robe: "#5d6b86", voile: "#a9b4c8" },
  Job: { peau: MOYEN, cheveux: GRIS, robe: "#8f8577", barbe: 252 },
  Jonas: { peau: BRUN, cheveux: CHATAIN, robe: "#2f8f9d", barbe: 230, bandeau: "#f2efe6" },
  Jonathan: { peau: CLAIR, cheveux: CHATAIN, robe: "#1f7a4d", bandeau: "#ffc629" },
  Joseph: { peau: BRUN, cheveux: NOIR, robe: "#c9476b", bandeau: "#3f86d4" },
  "Josué": { peau: MOYEN, cheveux: NOIR, robe: "#b3301c", barbe: 226, coiffe: "casque" },
  "Mardochée": { peau: MOYEN, cheveux: GRIS, robe: "#4a4a78", barbe: 246, turban: "#c9476b" },
  Marie: { peau: MOYEN, cheveux: CHATAIN, robe: "#3f86d4", longs: true, voile: "#2f6fb8" },
  Marthe: { peau: CLAIR, cheveux: ROUX, robe: "#d98a3a", longs: true, voile: "#f2efe6" },
  "Moïse": { peau: FONCE, cheveux: BLANC, robe: "#a4552d", barbe: 270 },
  Naaman: { peau: BRUN, cheveux: NOIR, robe: "#2f4f8f", barbe: 208, coiffe: "casque" },
  Naomi: { peau: BRUN, cheveux: GRIS, robe: "#5d6b86", longs: true, voile: "#8a4fb8" },
  Nathan: { peau: FONCE, cheveux: GRIS, robe: "#1f7a4d", barbe: 256, turban: "#f2efe6" },
  "Nathanaël": { peau: MOYEN, cheveux: NOIR, robe: "#7fae4a", barbe: 214 },
  Nebucadnetsar: { peau: BRUN, cheveux: NOIR, robe: "#14305f", longs: true, barbe: 268, coiffe: "couronne" },
  "Néhémie": { peau: CLAIR, cheveux: CHATAIN, robe: "#c08a12", barbe: 228, turban: "#7fd0dc" },
  "Nicodème": { peau: MOYEN, cheveux: GRIS, robe: "#5a3a78", barbe: 250, voile: "#8f6fc0" },
  Paul: { peau: CLAIR, cheveux: CHATAIN, robe: "#c23b5e", barbe: 240, turban: "#ffffff" },
  Pharaon: { peau: BRUN, cheveux: NOIR, robe: "#f2efe6", coiffe: "nemes" },
  Pierre: { peau: MOYEN, cheveux: GRIS, robe: "#b86d24", barbe: 228 },
  Pilate: { peau: CLAIR, cheveux: GRIS, robe: "#ffffff", coiffe: "laurier" },
  Rahab: { peau: BRUN, cheveux: NOIR, robe: "#1f7a4d", longs: true, voile: "#d23a22" },
  Ruth: { peau: CLAIR, cheveux: CHATAIN, robe: "#c9476b", longs: true, voile: "#fff1dc" },
  Salomon: { peau: MOYEN, cheveux: NOIR, robe: "#8a4fb8", barbe: 224, coiffe: "couronne" },
  Samson: { peau: MOYEN, cheveux: NOIR, robe: "#d23a22", longs: true, barbe: 236 },
  Samuel: { peau: BRUN, cheveux: NOIR, robe: "#f2efe6" },
  Sara: { peau: MOYEN, cheveux: BLANC, robe: "#c23b5e", longs: true, voile: "#e08a5a" },
  "Saül": { peau: CLAIR, cheveux: ROUX, robe: "#4a5a2a", barbe: 244, coiffe: "couronne" },
  "Siméon": { peau: FONCE, cheveux: BLANC, robe: "#3f86d4", barbe: 270, voile: "#ffffff" },
  Thomas: { peau: CLAIR, cheveux: CHATAIN, robe: "#2f8f9d", barbe: 225 },
  "Zachée": { peau: MOYEN, cheveux: CHATAIN, robe: "#d9961a", barbe: 208, turban: "#1f7a4d" },
};

/** Noms des personnages dans les autres langues, quand ils diffèrent du français. */
export const NOMS_TRADUITS: Record<Exclude<Langue, "fr">, Record<string, string>> = {
  en: {
    Cain: "Caïn", Delilah: "Dalila", Deborah: "Débora", Elijah: "Élie", Elisabeth: "Élisabeth", Elisha: "Élisée",
    Esau: "Ésaü", Eve: "Ève", Gideon: "Gédéon", Hagar: "Agar", Hannah: "Anne", Isaiah: "Ésaïe", Jeremiah: "Jérémie",
    "John the Baptist": "Jean-Baptiste", Jonah: "Jonas", Joshua: "Josué", Martha: "Marthe", Mary: "Marie",
    Mordecai: "Mardochée", Moses: "Moïse", Nathanael: "Nathanaël", Nebuchadnezzar: "Nebucadnetsar",
    Nehemiah: "Néhémie", Nicodemus: "Nicodème", Peter: "Pierre", Pharaoh: "Pharaon", Sarah: "Sara", Saul: "Saül",
    Simeon: "Siméon", Solomon: "Salomon", Stephen: "Étienne", Zacchaeus: "Zachée",
  },
};

/** Nom sous lequel trouver le portrait d'un personnage, écrit dans la langue donnée. */
export const clePortrait = (nom: string, langue: Langue) => (langue === "fr" ? nom : NOMS_TRADUITS[langue][nom] ?? nom);
