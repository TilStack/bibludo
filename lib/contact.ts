import type { Textes } from "../textes/index.ts";
import { SITE } from "./site.ts";

export type Sujet = "jeu" | "message";

export interface Message {
  sujet: Sujet;
  prenom: string;
  titre: string;
  genre: string;
  message: string;
}

export function composerMessage({ sujet, prenom, titre, genre, message }: Message, textes: Textes["contact"]["envoi"]) {
  const lignes = [message.trim()];
  if (sujet === "jeu") lignes.unshift(textes.jeu(titre.trim(), genre));
  if (prenom.trim()) lignes.push(prenom.trim());
  return {
    objet: textes.objets[sujet],
    texte: lignes.join("\n\n"),
  };
}

type Contenu = ReturnType<typeof composerMessage>;

export const lienWhatsapp = ({ objet, texte }: Contenu) =>
  `https://wa.me/${SITE.contact.whatsapp}?text=${encodeURIComponent(`${objet}\n\n${texte}`)}`;

export const lienEmail = ({ objet, texte }: Contenu) =>
  `mailto:${SITE.contact.email}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(texte.replace(/\n/g, "\r\n"))}`;
