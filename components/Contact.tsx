"use client";

import { useState } from "react";
import { composerMessage, lienEmail, lienWhatsapp, type Sujet } from "@/lib/contact";
import { SITE } from "@/lib/site";
import { Choix } from "./Choix";
import { EnTete } from "./EnTete";
import { Icone } from "./Icones";
import { Lien, useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";

const SUJETS: Sujet[] = ["jeu", "message"];

export function Contact() {
  const { contact: t, site } = useTextes();
  const [sujet, setSujet] = useState<Sujet>("jeu");
  const [prenom, setPrenom] = useState("");
  const [titre, setTitre] = useState("");
  const [genre, setGenre] = useState(t.genres[0]);
  const [message, setMessage] = useState("");

  const pret = message.trim() !== "";
  const contenu = composerMessage({ sujet, prenom, titre, genre, message }, t.envoi);

  return (
    <div className="page page-contact">
      <EnTete><Lien href="/reglages" className="bouton bouton-clair">{site.reglages}</Lien></EnTete>
      <main className="contenu duo">
        <div className="colonne">
          <Mascotte pose="montrer" />
          <div>
            <h1 className="titre">{t.titre}</h1>
            <p className="intro">{t.intro}</p>
            <p><strong>{t.createur}</strong></p>
          </div>
          <a className="canal" href={`https://wa.me/${SITE.contact.whatsapp}`} target="_blank" rel="noopener">
            <Icone nom="whatsapp" taille={28} /><span>WhatsApp<strong>{SITE.contact.whatsappAffiche}</strong></span>
          </a>
          <a className="canal" href={`mailto:${SITE.contact.email}`}>
            <Icone nom="enveloppe" taille={28} /><span>{t.email}<strong>{SITE.contact.email}</strong></span>
          </a>
        </div>
        <div className="boite">
          <Choix nom={t.sujet} options={SUJETS.map((valeur) => ({ valeur, texte: t.sujets[valeur] }))} valeur={sujet} onChange={setSujet} />
          <label className="champ">{t.prenom}<input autoComplete="given-name" value={prenom} onChange={(e) => setPrenom(e.target.value)} /></label>
          {sujet === "jeu" && (
            <>
              <label className="champ">{t.nomJeu}<input value={titre} onChange={(e) => setTitre(e.target.value)} /></label>
              <label className="champ">{t.typeJeu}
                <select value={genre} onChange={(e) => setGenre(e.target.value)}>
                  {t.genres.map((g) => <option key={g}>{g}</option>)}
                </select>
              </label>
            </>
          )}
          <label className="champ">{sujet === "jeu" ? t.regles : t.message}
            <textarea rows={4} maxLength={1500} value={message} onChange={(e) => setMessage(e.target.value)} />
          </label>
          {pret ? (
            <div className="actions">
              <a className="bouton bouton-rouge" href={lienWhatsapp(contenu)} target="_blank" rel="noopener">{t.parWhatsapp}</a>
              <a className="bouton bouton-doux" href={lienEmail(contenu)}>{t.parEmail}</a>
            </div>
          ) : (
            <div className="actions">
              <button type="button" className="bouton bouton-rouge" disabled>{t.parWhatsapp}</button>
              <button type="button" className="bouton bouton-doux" disabled>{t.parEmail}</button>
            </div>
          )}
          <p className="note">{t.note}</p>
        </div>
      </main>
    </div>
  );
}
