"use client";

import NextLink from "next/link";
import { adresse, CODES, LANGUES } from "@/lib/langues";
import type { Niveau } from "@/lib/quiz";
import { changerReglages, decorActif, type Theme, useMonte, useReglages } from "@/lib/reglages";
import { APPLI } from "@/lib/site";
import { sonJuste } from "@/lib/son";
import { Choix } from "./Choix";
import { EnTete } from "./EnTete";
import { Icone } from "./Icones";
import { Installation } from "./Installation";
import { Lien, useLangue, useTextes } from "./Langue";
import { Signature } from "./Signature";

const THEMES: Theme[] = ["clair", "sombre", "auto"];

function Interrupteur({ texte, actif, onClick }: { texte: string; actif: boolean; onClick: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={actif} className="interrupteur" onClick={onClick}>
      <span>{texte}</span><span className="piste" aria-hidden="true"><span /></span>
    </button>
  );
}

export function PageReglages() {
  const reglages = useReglages();
  const monte = useMonte();
  const langue = useLangue();
  const { reglages: t, site, niveaux } = useTextes();
  const decor = monte && decorActif(reglages);

  return (
    <div className="page page-reglages">
      <EnTete />
      <main className="contenu contenu-etroit">
        <h1 className="titre">{site.reglages}</h1>
        <div className="panneau">
          <section id="langue">
            <h2><Icone nom="globe" taille={26} />{site.langue}</h2>
            <nav aria-label={site.langue} className="choix choix-langues">
              {CODES.map((code) => (
                <NextLink
                  key={code} href={adresse(code, "/reglages")} lang={code} hrefLang={code} replace
                  aria-current={code === langue ? "true" : undefined} onClick={() => changerReglages({ langue: code })}
                >
                  {LANGUES[code].nom}
                </NextLink>
              ))}
            </nav>
            <p>{t.aideLangue}</p>
          </section>
          <section>
            <h2><Icone nom="barres" taille={26} />{site.niveau}</h2>
            <Choix
              nom={site.niveau} valeur={monte ? reglages.niveau : undefined}
              options={niveaux.map((texte, i) => ({ valeur: i as Niveau, texte }))}
              onChange={(niveau) => changerReglages({ niveau })}
            />
            <p>{t.aideNiveau[reglages.niveau]}</p>
          </section>
          <section>
            <h2><Icone nom="soleil" taille={26} />{t.apparence}</h2>
            <Choix
              nom={t.apparence} valeur={monte ? reglages.theme : undefined}
              options={THEMES.map((valeur) => ({ valeur, texte: t.themes[valeur] }))}
              onChange={(theme) => changerReglages({ theme })}
            />
            <Interrupteur texte={t.decor} actif={decor} onClick={() => changerReglages({ decor: !decor })} />
          </section>
          <section>
            <h2><Icone nom="son" taille={26} />{t.son}</h2>
            <Interrupteur
              texte={t.effets} actif={reglages.son}
              onClick={() => { changerReglages({ son: !reglages.son }); sonJuste(); }}
            />
          </section>
          {!APPLI && (
            <section>
              <h2><Icone nom="mobile" taille={26} />{t.mobile.titre}</h2>
              <Installation />
            </section>
          )}
          <section>
            <h2><Icone nom="bulle" taille={26} />{t.contacter}</h2>
            <div className="actions">
              <Lien href="/contact" className="bouton bouton-rouge">{t.proposer}</Lien>
            </div>
          </section>
          <section>
            <h2>{t.confidentialite}</h2>
            <div className="actions">
              <Lien href="/confidentialite" className="bouton bouton-jaune">{t.lireConfidentialite}</Lien>
            </div>
          </section>
        </div>
        <div className="pied-reglages">
          <Signature />
        </div>
      </main>
    </div>
  );
}
