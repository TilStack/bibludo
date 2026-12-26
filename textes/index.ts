import type { Langue } from "../lib/langues.ts";
import { en } from "./en.ts";
import { fr } from "./fr.ts";

/** Le français sert de modèle : TypeScript refuse une langue à qui il manque un texte. */
export type Textes = typeof fr;

export const TEXTES: Record<Langue, Textes> = { fr, en };
