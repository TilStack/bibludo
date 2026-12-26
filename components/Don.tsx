"use client";

import { useState } from "react";
import { COMPTES_DON } from "@/lib/site";
import { EnTete } from "./EnTete";
import { Tasse } from "./decors/Tasse";
import { Signature } from "./Signature";

const MONTANTS = [
  { valeur: 500, texte: "Un café" },
  { valeur: 1000, texte: "Deux cafés" },
  { valeur: 2500, texte: "Un petit déjeuner" },
  { valeur: null, texte: "À toi de choisir" },
];

const fcfa = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0")}\u00a0FCFA`;

export function Don() {
  const [montant, setMontant] = useState<number | null>(500);
  const [saisie, setSaisie] = useState("");
  const [indexCompte, setIndexCompte] = useState(0);
  const [copie, setCopie] = useState<"non" | "oui" | "echec">("non");

  const compte = COMPTES_DON[indexCompte];
  const somme = montant ?? Number(saisie);

  async function copier() {
    try {
      await navigator.clipboard.writeText(compte.numero.replaceAll(" ", ""));
      setCopie("oui");
    } catch {
      setCopie("echec");
    }
  }

  return (
    <div className="page page-don">
      <EnTete cafe={false}><Signature /></EnTete>
      <main className="contenu duo">
        <Tasse />
        <div className="colonne">
          <div>
            <h1 className="titre">Offre-moi un café</h1>
            <p className="intro">Je suis TilStack, le créateur de Bibludo. Le site est gratuit. Si tu l&apos;aimes, un petit don m&apos;encourage à créer d&apos;autres jeux.</p>
          </div>
          <div role="group" aria-label="Montant du don" className="montants">
            {MONTANTS.map((m) => (
              <button key={m.texte} type="button" aria-pressed={m.valeur === montant} onClick={() => setMontant(m.valeur)}>
                <b>{m.valeur ? fcfa(m.valeur) : "Autre"}</b><span>{m.texte}</span>
              </button>
            ))}
          </div>
          {montant === null && (
            <label className="champ">Ton montant en FCFA
              <input inputMode="numeric" value={saisie} onChange={(e) => setSaisie(e.target.value.replace(/\D/g, "").slice(0, 7))} />
            </label>
          )}
          <div className="boite">
            <div role="group" aria-label="Moyen de paiement" className="moyens">
              {COMPTES_DON.map((c, i) => (
                <button
                  key={c.id} type="button" data-moyen={c.id} aria-pressed={i === indexCompte}
                  onClick={() => { setIndexCompte(i); setCopie("non"); }}
                >
                  {c.nom}
                </button>
              ))}
            </div>
            <div className="numero">
              <div>Numéro {compte.nom}, au nom de {compte.titulaire}<b>{compte.numero}</b></div>
              <button type="button" className="bouton bouton-bleu" onClick={copier}>
                {copie === "oui" ? "Copié" : copie === "echec" ? "Copie impossible" : "Copier le numéro"}
              </button>
            </div>
            <ol>
              <li>Compose <strong>{compte.code}</strong> ou ouvre ton application {compte.nom}.</li>
              <li>Choisis le transfert d&apos;argent et entre le numéro.</li>
              <li>Envoie <strong>{somme ? fcfa(somme) : "le montant de ton choix"}</strong> et vérifie le nom avant de valider.</li>
            </ol>
          </div>
          <p className="note">Ce don va au créateur du site. Ce n&apos;est ni une offrande ni une dîme pour l&apos;église.</p>
        </div>
      </main>
    </div>
  );
}
