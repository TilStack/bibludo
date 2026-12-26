"use client";

import Link from "next/link";
import { NIVEAUX, type Niveau } from "@/lib/quiz";
import { changerReglages, decorActif, type Theme, useMonte, useReglages } from "@/lib/reglages";
import { sonJuste } from "@/lib/son";
import { Choix } from "./Choix";
import { EnTete } from "./EnTete";
import { Icone } from "./Icones";
import { Signature } from "./Signature";

const AIDE_NIVEAU = [
  "Surtout de grands récits, pour découvrir la Bible en famille.",
  "Un mélange équilibré, pour ceux qui connaissent déjà les grands récits.",
  "Des pièges et des détails peu connus.",
];
const THEMES: { valeur: Theme; texte: string }[] = [
  { valeur: "clair", texte: "Clair" },
  { valeur: "sombre", texte: "Sombre" },
  { valeur: "auto", texte: "Auto" },
];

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
  const decor = monte && decorActif(reglages);

  return (
    <div className="page page-reglages">
      <EnTete />
      <main className="contenu contenu-etroit">
        <h1 className="titre">Réglages</h1>
        <div className="panneau">
          <section>
            <h2><Icone nom="barres" taille={26} />Niveau</h2>
            <Choix
              nom="Niveau" valeur={monte ? reglages.niveau : undefined}
              options={NIVEAUX.map((texte, i) => ({ valeur: i as Niveau, texte }))}
              onChange={(niveau) => changerReglages({ niveau })}
            />
            <p>{AIDE_NIVEAU[reglages.niveau]}</p>
          </section>
          <section>
            <h2><Icone nom="soleil" taille={26} />Apparence</h2>
            <Choix
              nom="Apparence" valeur={monte ? reglages.theme : undefined} options={THEMES}
              onChange={(theme) => changerReglages({ theme })}
            />
            <Interrupteur texte="Décor de Noël et de fin d'année" actif={decor} onClick={() => changerReglages({ decor: !decor })} />
          </section>
          <section>
            <h2><Icone nom="son" taille={26} />Son</h2>
            <Interrupteur
              texte="Effets sonores" actif={reglages.son}
              onClick={() => { changerReglages({ son: !reglages.son }); sonJuste(); }}
            />
          </section>
          <section>
            <h2><Icone nom="globe" taille={26} />Langue</h2>
            <p>Bibludo est en français. L&apos;anglais arrive bientôt.</p>
          </section>
          <section>
            <h2><Icone nom="mobile" taille={26} />Application mobile</h2>
            <p>Bientôt sur Android et iPhone.</p>
          </section>
          <section>
            <h2><Icone nom="bulle" taille={26} />Contacter le développeur</h2>
            <div className="actions">
              <Link href="/contact" className="bouton bouton-rouge">Proposer un jeu</Link>
            </div>
          </section>
        </div>
        <div className="pied-reglages">
          <Signature />
          <Link href="/don" className="bouton bouton-jaune">Offrir un café</Link>
        </div>
      </main>
    </div>
  );
}
