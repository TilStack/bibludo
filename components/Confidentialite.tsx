"use client";

import { LANGUES } from "@/lib/langues";
import { SITE } from "@/lib/site";
import { EnTete } from "./EnTete";
import { useLangue, useTextes } from "./Langue";

export type Politique = { misAJour: string; introduction: string; sections: { titre: string; texte: string }[] };

/** Politique de confidentialité, demandée par le Play Store. L'adresse e-mail suit la dernière section. */
export function Confidentialite({ politique }: { politique: Politique }) {
  const { pages } = useTextes();
  const region = LANGUES[useLangue()].region.replace("_", "-");
  const date = new Intl.DateTimeFormat(region, { dateStyle: "long", timeZone: "UTC" }).format(new Date(SITE.confidentialite));

  return (
    <div className="page page-reglages">
      <EnTete />
      <main className="contenu contenu-etroit">
        <h1 className="titre">{pages.confidentialite.titre}</h1>
        <p>{politique.misAJour} <time dateTime={SITE.confidentialite}>{date}</time></p>
        <p className="intro">{politique.introduction}</p>
        <div className="panneau">
          {politique.sections.map(({ titre, texte }, i) => (
            <section key={titre}>
              <h2>{titre}</h2>
              <p>{texte}</p>
              {i === politique.sections.length - 1 && (
                <p><a href={`mailto:${SITE.contact.email}`}><strong>{SITE.contact.email}</strong></a></p>
              )}
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
