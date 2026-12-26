"use client";

import NextLink from "next/link";
import { type ComponentProps, createContext, useContext } from "react";
import { adresse, type Langue, LANGUE_PAR_DEFAUT } from "@/lib/langues";
import { TEXTES } from "@/textes";

const Contexte = createContext<Langue>(LANGUE_PAR_DEFAUT);

export function FournisseurLangue({ langue, children }: { langue: Langue; children: React.ReactNode }) {
  return <Contexte value={langue}>{children}</Contexte>;
}

export const useLangue = () => useContext(Contexte);
export const useTextes = () => TEXTES[useLangue()];

/** Lien interne qui reste dans la langue de la page. `href` s'écrit sans préfixe : `/jeux`. */
export function Lien({ href, ...reste }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={adresse(useLangue(), href)} {...reste} />;
}
