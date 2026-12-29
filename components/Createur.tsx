"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { SITE } from "@/lib/site";
import { Icone, Logo } from "./Icones";
import { useTextes } from "./Langue";
import { Mascotte } from "./Mascotte";

/** Fenêtre qui présente le créateur. `<dialog>` garde le clavier dedans et se ferme avec Échap. */
export function Createur({ fermer }: { fermer: () => void }) {
  const textes = useTextes();
  const t = textes.site.presentation;
  const fenetre = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!fenetre.current?.open) fenetre.current?.showModal();
  }, []);

  return createPortal(
    <dialog
      ref={fenetre} className="presentation" aria-labelledby="presentation-nom" onClose={fermer}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
    >
      <div className="presentation-carte">
        <div className="presentation-decor">
          <svg viewBox="0 0 560 190" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
            <g fill="#fff">
              <circle cx="250" cy="34" r="2.5" /><circle cx="318" cy="70" r="2" /><circle cx="196" cy="64" r="2" />
              <circle cx="532" cy="58" r="2.5" /><circle cx="372" cy="24" r="2" /><circle cx="60" cy="108" r="2" />
            </g>
            <path d="M0 150Q110 96 250 138T560 112V190H0Z" fill="#1f7a4d" />
            <path d="M0 174Q150 132 320 166T560 150V190H0Z" fill="#17603c" />
            <path className="presentation-chemin" d="M34 178C120 176 96 134 176 132S236 158 282 128S262 86 334 72" fill="none" stroke="#ffd04a" strokeWidth="4" strokeLinecap="round" strokeDasharray="2 11" />
            <path className="presentation-etoile" d="M356 38l6.500 14.500 15.800 1.700-11.800 10.600 3.300 15.500L356 72.400l-13.800 7.900 3.300-15.500-11.800-10.600 15.800-1.700z" fill="#ffd04a" />
          </svg>
          <div className="presentation-marque"><Logo taille={44} /><span>{SITE.nom}</span></div>
          <Mascotte pose="saluer" />
        </div>
        <div className="presentation-texte">
          <div>
            <p>{t.par}</p>
            <h2 id="presentation-nom">{SITE.createur.nom}</h2>
            <p className="presentation-vrai-nom">{SITE.createur.vraiNom}</p>
          </div>
          <p>{t.texte}</p>
          <div className="presentation-actions">
            <a className="bouton bouton-rouge" href={SITE.createur.portfolio} target="_blank" rel="noopener">{t.portfolio}<Icone nom="sortir" /></a>
            <a className="bouton bouton-doux" href={SITE.createur.realisations} target="_blank" rel="noopener">{t.realisations}<Icone nom="sortir" taille={20} /></a>
            <button type="button" className="bouton bouton-doux" onClick={() => fenetre.current?.close()}>{textes.site.retour}</button>
          </div>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
