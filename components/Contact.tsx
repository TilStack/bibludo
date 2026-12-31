"use client";

import Image from "next/image";
import { useState } from "react";
import { composerMessage, lienEmail, lienWhatsapp, type Sujet } from "@/lib/contact";
import { decorDe, JEUX } from "@/lib/jeux";
import { SITE } from "@/lib/site";
import { Choix } from "./Choix";
import { EnTete } from "./EnTete";
import { Icone } from "./Icones";
import { Lien, useLangue, useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";

const SUJETS: Sujet[] = ["jeu", "message"];

/** `harpe` peut manquer au catalogue : son nom vient alors de `contact.exemples`. */
const IDEES = [
  { id: "harpe", personne: "Tientcheu Jabiol" },
  { id: "muraille", personne: "Safira" },
];

function Harpe() {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <rect width="60" height="60" fill="#5b4a94" />
      <circle cx="47" cy="13" r="5" fill="#ffd04a" />
      <path d="M21 17v27M27 18v28M33 21v24M39 25v16" stroke="#fff3cf" strokeWidth="1.800" />
      <path d="M15 11v31q0 8 9 8 15 0 22-19M15 13q8-5 14 2t17 7v9" fill="none" stroke="#f0a92e" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Deux idées de joueurs, pour donner envie d'en proposer d'autres. Elles mènent au jeu dès qu'il est dans le catalogue. */
function Exemples() {
  const { contact: { exemples: t }, jeux, catalogue } = useTextes();
  const langue = useLangue();
  return (
    <section className="exemples">
      <h2>{t.titre}</h2>
      <ul>
        {IDEES.map(({ id, personne }) => {
          const jeu = JEUX.find((j) => j.id === id && j.lien);
          const auteur = <>{t.par} <bdi>{personne}</bdi></>;
          return (
            <li key={id}>
              {jeu ? (
                <Lien className="exemple" href={jeu.lien!}>
                  {id === "harpe" ? <Harpe /> : <Image src={decorDe(jeu.id, langue)} alt="" width={60} height={60} unoptimized />}
                  <span><strong>{jeux[jeu.id].nom}</strong>{auteur}</span>
                </Lien>
              ) : (
                <div className="exemple">
                  <Harpe />
                  <span><strong>{t.harpe}</strong>{auteur}</span>
                  <small>{catalogue.bientot}</small>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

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
          <Exemples />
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
