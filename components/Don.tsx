"use client";

import { useState } from "react";
import { CARTE_DON, COMPTES_DON } from "@/lib/site";
import { EnTete } from "./EnTete";
import { Icone } from "./Icones";
import { Tasse } from "./decors/Tasse";
import { useTextes } from "./Langue";
import { Signature } from "./Signature";

/** En FCFA. `null` : le visiteur choisit. */
const MONTANTS = [500, 1000, 2500, null];

export function Don() {
  const t = useTextes().don;
  const fcfa = (n: number) => `${String(n).replace(/\B(?=(\d{3})+$)/g, t.milliers)}\u00a0FCFA`;
  const [montant, setMontant] = useState<number | null>(500);
  const [saisie, setSaisie] = useState("");
  const [indexCompte, setIndexCompte] = useState(0);
  const [parCarte, setParCarte] = useState(false);
  const [copie, setCopie] = useState<"non" | "oui" | "echec">("non");

  const compte = COMPTES_DON[parCarte ? 0 : indexCompte];
  const composer = t.composer(compte.nom);
  const somme = montant ?? Number(saisie);
  const sommeAffichee = <strong>{somme ? fcfa(somme) : t.montantLibre}</strong>;

  function choisir(index: number, carte: boolean) {
    setIndexCompte(index);
    setParCarte(carte);
    setCopie("non");
  }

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
            <h1 className="titre">{t.titre}</h1>
            <p className="intro">{t.intro}</p>
          </div>
          <div role="group" aria-label={t.montant} className="montants">
            {MONTANTS.map((valeur, i) => (
              <button key={valeur} type="button" aria-pressed={valeur === montant} onClick={() => setMontant(valeur)}>
                <b>{valeur ? fcfa(valeur) : t.autre}</b><span>{t.montants[i]}</span>
              </button>
            ))}
          </div>
          {montant === null && (
            <label className="champ">{t.tonMontant}
              <input inputMode="numeric" value={saisie} onChange={(e) => setSaisie(e.target.value.replace(/\D/g, "").slice(0, 7))} />
            </label>
          )}
          <div className="boite">
            <div role="group" aria-label={t.moyen} className="moyens">
              {COMPTES_DON.map((c, i) => (
                <button
                  key={c.id} type="button" data-moyen={c.id} aria-pressed={!parCarte && i === indexCompte}
                  onClick={() => choisir(i, false)}
                >
                  {c.nom}
                </button>
              ))}
              <button type="button" data-moyen="carte" aria-pressed={parCarte} onClick={() => choisir(indexCompte, true)}>{t.carte.bouton}</button>
            </div>
            <div className="numero">
              <div>{t.numero(compte.nom, compte.titulaire)}<b><bdi dir="ltr">{compte.numero}</bdi></b></div>
              <button type="button" className="bouton bouton-bleu" onClick={copier}>
                {t.copier[copie]}
              </button>
            </div>
            {parCarte ? (
              <>
                <ol>
                  {t.carte.etapes.map((etape) => <li key={etape}>{etape}</li>)}
                  <li>{t.carte.payer[0]}{sommeAffichee}{t.carte.payer[1]}</li>
                </ol>
                <a className="bouton bouton-rouge" href={CARTE_DON} target="_blank" rel="noopener">{t.carte.ouvrir}<Icone nom="sortir" /></a>
                <p className="note">{t.carte.note}</p>
              </>
            ) : (
              <ol>
                <li>{composer[0]}<strong><bdi dir="ltr">{compte.code}</bdi></strong>{composer[1]}</li>
                <li>{t.transfert}</li>
                <li>{t.envoyer[0]}{sommeAffichee}{t.envoyer[1]}</li>
              </ol>
            )}
          </div>
          <p className="note">{t.note}</p>
        </div>
      </main>
    </div>
  );
}
