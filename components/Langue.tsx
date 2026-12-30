"use client";

import dynamic from "next/dynamic";
import NextLink from "next/link";
import { type ComponentProps, type ComponentType, createContext, type ReactNode, useContext } from "react";
import { adresse, type Langue } from "@/lib/langues";
import type { Textes } from "@/textes";

const Contexte = createContext<{ langue: Langue; textes: Textes } | null>(null);

const fournisseur = (langue: Langue, textes: Textes) => ({
  default: function Fournisseur({ children }: { children: ReactNode }) {
    return <Contexte value={{ langue, textes }}>{children}</Contexte>;
  },
});

/**
 * Chaque langue est un fichier à part : le joueur ne télécharge que la sienne.
 * Ne pas importer `TEXTES` dans un composant : les neuf langues partiraient alors avec chaque page.
 * `dynamic` veut des adresses écrites en entier.
 */
const FOURNISSEURS: Record<Langue, ComponentType<{ children: ReactNode }>> = {
  fr: dynamic(() => import("@/textes/fr").then((m) => fournisseur("fr", m.fr))),
  en: dynamic(() => import("@/textes/en").then((m) => fournisseur("en", m.en))),
  de: dynamic(() => import("@/textes/de").then((m) => fournisseur("de", m.de))),
  es: dynamic(() => import("@/textes/es").then((m) => fournisseur("es", m.es))),
  it: dynamic(() => import("@/textes/it").then((m) => fournisseur("it", m.it))),
  zh: dynamic(() => import("@/textes/zh").then((m) => fournisseur("zh", m.zh))),
  ru: dynamic(() => import("@/textes/ru").then((m) => fournisseur("ru", m.ru))),
  ar: dynamic(() => import("@/textes/ar").then((m) => fournisseur("ar", m.ar))),
  he: dynamic(() => import("@/textes/he").then((m) => fournisseur("he", m.he))),
};

export function FournisseurLangue({ langue, children }: { langue: Langue; children: ReactNode }) {
  const Fournisseur = FOURNISSEURS[langue];
  return <Fournisseur>{children}</Fournisseur>;
}

function useContexte() {
  const contexte = useContext(Contexte);
  if (!contexte) throw new Error("FournisseurLangue manque autour de ce composant");
  return contexte;
}

export const useLangue = () => useContexte().langue;
export const useTextes = () => useContexte().textes;

/** Lien interne qui reste dans la langue de la page. `href` s'écrit sans préfixe : `/jeux`. */
export function Lien({ href, ...reste }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={adresse(useLangue(), href)} {...reste} />;
}
