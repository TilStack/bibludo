"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SITE } from "@/lib/site";
import { lireReglages } from "@/lib/reglages";
import { sonMontee, sonOuverture, sonPermis } from "@/lib/son";
import { Logo } from "./Icones";
import { useTextes } from "./Langue";

/** Le temps de voir l'arc-en-ciel se lever, compté depuis l'ouverture de la page. */
const MINIMUM = 2000;
/** Sur un réseau trop lent, on entre quand même. */
const MAXIMUM = 6000;
/** Si le navigateur attend un geste pour jouer un son, on l'attend un peu, jamais longtemps. */
const ATTENTE_GESTE = 3000;
const REMPLISSAGE = 320;
const FERMETURE = 420;

const pause = (ms: number) => new Promise<void>((fini) => setTimeout(fini, ms));
const pageChargee = () =>
  new Promise<void>((fini) => {
    if (document.readyState === "complete") fini();
    else addEventListener("load", () => fini(), { once: true });
  });

const abonnes = new Set<() => void>();
const abonner = (prevenir: () => void) => {
  abonnes.add(prevenir);
  return () => void abonnes.delete(prevenir);
};
const enCours = () => document.documentElement.dataset.lancement !== undefined;
function terminer() {
  delete document.documentElement.dataset.lancement;
  abonnes.forEach((prevenir) => prevenir());
}

/**
 * L'écran de chargement, comme au lancement d'un jeu : l'arche traverse la pluie, l'arc-en-ciel se lève.
 *
 * Il est dans la page dès le départ, caché. `lib/script-initial.ts` le montre avant le premier affichage,
 * une fois par visite et seulement à l'accueil. L'accueil est déjà complet derrière : les moteurs de
 * recherche et les lecteurs d'écran le lisent sans attendre.
 */
export function Lancement() {
  // Sur le serveur et pendant l'hydratation, il est là : le CSS décide s'il se voit.
  const present = useSyncExternalStore(abonner, enCours, () => true);
  return present ? <Ecran /> : null;
}

function Ecran() {
  const t = useTextes().accueil;
  const [etape, setEtape] = useState<"charge" | "pret" | "geste" | "ferme">("charge");
  const toucher = useRef(() => {});

  useEffect(() => {
    if (!enCours()) return;
    let parti = false;
    const geste = new Promise<true>((fini) => { toucher.current = () => fini(true); });
    const auClavier = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.key === "Tab") return;
      e.preventDefault();
      toucher.current();
    };
    addEventListener("keydown", auClavier);
    // Un geste fait avant que le JavaScript soit prêt compte aussi.
    if (navigator.userActivation?.hasBeenActive) toucher.current();

    void (async () => {
      const permis = sonPermis().then((oui) => {
        if (oui && !parti) sonMontee();
        return oui;
      });
      const charge = Promise.all([permis, pageChargee(), pause(MINIMUM - performance.now())]);
      // Un geste abrège l'attente.
      let touche = await Promise.race([geste, charge.then(() => false), pause(MAXIMUM).then(() => false)]);
      if (parti) return;
      setEtape("pret");
      await pause(REMPLISSAGE);
      const muet = !lireReglages().son || touche || (await permis);
      if (parti) return;
      if (!muet) {
        setEtape("geste");
        touche = await Promise.race([geste, pause(ATTENTE_GESTE).then(() => false)]);
        if (parti) return;
      }
      if (touche || (await permis)) sonOuverture();
      setEtape("ferme");
      await pause(FERMETURE);
      if (!parti) terminer();
    })();

    return () => {
      parti = true;
      removeEventListener("keydown", auClavier);
    };
  }, []);

  return (
    <div className="lancement" data-etape={etape} aria-hidden="true" onClick={() => toucher.current()}>
      <div className="lancement-jour" />
      <div className="lancement-pluie" />
      <div className="lancement-marque"><Logo taille={72} /><span>{SITE.nom}</span></div>
      <svg className="lancement-scene" viewBox="615 236 900 474" preserveAspectRatio="xMidYMax meet">
        <defs>
          <clipPath id="lancement-coque"><path d="M790 520 Q1060 560 1340 505 Q1322 660 1235 690 H885 Q808 650 790 520Z" /></clipPath>
        </defs>
        <g className="lancement-arc" fill="none" strokeWidth="19">
          {["#ee5a45", "#f99b3d", "#fdd44f", "#62bf7c", "#4a8fd8"].map((couleur, i) => (
            <path key={couleur} pathLength="1" stroke={couleur} d={`M${645 + i * 18} 700 a${420 - i * 18} ${420 - i * 18} 0 0 1 ${840 - i * 36} 0`} />
          ))}
        </g>
        <g className="lancement-nuages" fill="#fff">
          <path d="M1290 330 q8-44 54-38 q22-46 72-24 q46-6 48 34 q36 2 36 28 z" />
          <path d="M640 400 q6-30 38-26 q18-34 54-14 q36-4 38 26 q20 2 22 14 z" />
        </g>
        <g className="lancement-arche"><g transform="translate(362 221) scale(.68)">
          <path d="M952 340 l-10-150 q-2-26 18-28 l34 4 q14 4 10 16 l-28 8 6 150z" fill="#f7b33c" /><path d="M944 163 l-4-20 M960 160 l2-20" stroke="#8a4b25" strokeWidth="6" strokeLinecap="round" /><circle cx="968" cy="176" r="4.500" fill="#14305f" />
          <g fill="#b8651f"><circle cx="958" cy="215" r="8" /><circle cx="966" cy="248" r="9" /><circle cx="957" cy="282" r="8" /><circle cx="970" cy="310" r="8" /></g>
          <path d="M880 400 H1250 V540 H880Z" fill="#e79a55" /><path d="M1120 400 H1250 V540 H1120Z" fill="#cf7f3e" />
          <path d="M850 405 L905 325 H1225 L1282 405Z" fill="#c4452f" /><path d="M1100 325 H1225 L1282 405 H1128Z" fill="#a33623" />
          <g fill="#5e2f1c"><rect x="920" y="432" width="62" height="62" rx="31" /><rect x="1034" y="432" width="62" height="62" rx="31" /><rect x="1150" y="432" width="62" height="62" rx="31" /></g>
          <circle cx="951" cy="468" r="25" fill="#e58a2c" /><circle cx="951" cy="471" r="16" fill="#fbcf74" /><circle cx="945" cy="468" r="2.500" fill="#14305f" /><circle cx="957" cy="468" r="2.500" fill="#14305f" /><path d="M947 476h8l-4 5z" fill="#7a3a1c" />
          <circle cx="1050" cy="453" r="11" fill="#7f93a8" /><circle cx="1080" cy="453" r="11" fill="#7f93a8" /><circle cx="1065" cy="468" r="20" fill="#9fb2c4" /><path d="M1065 470 v22" stroke="#9fb2c4" strokeWidth="10" strokeLinecap="round" /><circle cx="1057" cy="464" r="2.500" fill="#14305f" /><circle cx="1073" cy="464" r="2.500" fill="#14305f" />
          <circle cx="1181" cy="468" r="22" fill="#fff" /><ellipse cx="1181" cy="473" rx="12" ry="14" fill="#4b4660" /><circle cx="1176" cy="469" r="2.500" fill="#fff" /><circle cx="1186" cy="469" r="2.500" fill="#fff" />
          <image className="lancement-agneau" href="/mascotte/saluer.webp" x="1045" y="118" width="177" height="210" />
          <g clipPath="url(#lancement-coque)"><rect x="780" y="490" width="570" height="210" fill="#a85a2c" /><path d="M1150 490 H1350 V700 H1090Z" fill="#8b4522" /><g fill="none" stroke="#75391b" strokeWidth="5"><path d="M780 572 Q1060 606 1350 558" /><path d="M780 622 Q1060 652 1350 610" /></g><path d="M780 520 Q1060 560 1350 505" fill="none" stroke="#dc8a49" strokeWidth="22" /></g>
        </g></g>
      </svg>
      <div className="lancement-mer">
        <svg viewBox="0 0 1440 40" preserveAspectRatio="none"><path d="M-90 26 Q-45 2 0 26 T90 26 T180 26 T270 26 T360 26 T450 26 T540 26 T630 26 T720 26 T810 26 T900 26 T990 26 T1080 26 T1170 26 T1260 26 T1350 26 T1440 26 T1530 26 V41 H-90Z" fill="#2fa9b8" /></svg>
        <div className="lancement-barre"><span /></div>
        <p>{t.toucher}</p>
      </div>
    </div>
  );
}
