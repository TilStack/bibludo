"use client";

import Link from "next/link";
import { useState } from "react";
import { composerMessage, lienEmail, lienWhatsapp, type Sujet } from "@/lib/contact";
import { SITE } from "@/lib/site";
import { Choix } from "./Choix";
import { EnTete } from "./EnTete";
import { Icone } from "./Icones";

const SUJETS: { valeur: Sujet; texte: string }[] = [
  { valeur: "jeu", texte: "Proposer un jeu" },
  { valeur: "message", texte: "Écrire un message" },
];
const GENRES = ["Quiz", "Mots", "Réflexion", "Mémoire", "Action", "Autre"];

export function Contact() {
  const [sujet, setSujet] = useState<Sujet>("jeu");
  const [prenom, setPrenom] = useState("");
  const [titre, setTitre] = useState("");
  const [genre, setGenre] = useState(GENRES[0]);
  const [message, setMessage] = useState("");

  const pret = message.trim() !== "";
  const contenu = composerMessage({ sujet, prenom, titre, genre, message });

  return (
    <div className="page page-contact">
      <EnTete><Link href="/reglages" className="bouton bouton-clair">Réglages</Link></EnTete>
      <main className="contenu duo">
        <div className="colonne">
          <div>
            <h1 className="titre">Une idée de jeu&nbsp;? Écris-moi</h1>
            <p className="intro">Bibludo grandit avec vos idées. Je lis chaque message, et les meilleures propositions rejoindront le catalogue.</p>
            <p><strong>TilStack, créateur de Bibludo</strong></p>
          </div>
          <a className="canal" href={`https://wa.me/${SITE.contact.whatsapp}`} target="_blank" rel="noopener">
            <Icone nom="whatsapp" taille={28} /><span>WhatsApp<strong>{SITE.contact.whatsappAffiche}</strong></span>
          </a>
          <a className="canal" href={`mailto:${SITE.contact.email}`}>
            <Icone nom="enveloppe" taille={28} /><span>E-mail<strong>{SITE.contact.email}</strong></span>
          </a>
        </div>
        <div className="boite">
          <Choix nom="Sujet" options={SUJETS} valeur={sujet} onChange={setSujet} />
          <label className="champ">Ton prénom<input autoComplete="given-name" value={prenom} onChange={(e) => setPrenom(e.target.value)} /></label>
          {sujet === "jeu" && (
            <>
              <label className="champ">Nom du jeu<input value={titre} onChange={(e) => setTitre(e.target.value)} /></label>
              <label className="champ">Type de jeu
                <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                  {GENRES.map((g) => <option key={g}>{g}</option>)}
                </select>
              </label>
            </>
          )}
          <label className="champ">{sujet === "jeu" ? "Comment y joue-t-on\u00a0?" : "Ton message"}
            <textarea rows={4} maxLength={1500} value={message} onChange={(e) => setMessage(e.target.value)} />
          </label>
          {pret ? (
            <div className="actions">
              <a className="bouton bouton-rouge" href={lienWhatsapp(contenu)} target="_blank" rel="noopener">Par WhatsApp</a>
              <a className="bouton bouton-doux" href={lienEmail(contenu)}>Par e-mail</a>
            </div>
          ) : (
            <div className="actions">
              <button type="button" className="bouton bouton-rouge" disabled>Par WhatsApp</button>
              <button type="button" className="bouton bouton-doux" disabled>Par e-mail</button>
            </div>
          )}
          <p className="note">Ton application s&apos;ouvre avec le message déjà écrit. Il te reste à l&apos;envoyer.</p>
        </div>
      </main>
    </div>
  );
}
