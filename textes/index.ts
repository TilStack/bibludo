import type { Langue } from "../lib/langues.ts";
import { de } from "./de.ts";
import { en } from "./en.ts";
import { es } from "./es.ts";
import { fr } from "./fr.ts";
import { it } from "./it.ts";
import { zh } from "./zh.ts";

/** Le français sert de modèle : TypeScript refuse une langue à qui il manque un texte. */
export type Textes = typeof fr;

export const TEXTES: Record<Langue, Textes> = { fr, en, de, es, it, zh };
