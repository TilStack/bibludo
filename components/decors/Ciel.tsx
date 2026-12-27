/** Un nuage de 200 × 90, posé sur son coin haut gauche. */
const NUAGE = "M34 86a30 30 0 0 1-2-60 44 44 0 0 1 80-10 34 34 0 0 1 52 22 24 24 0 0 1 2 48z";

export const Collines = () => (
  <svg className="ballons-collines" viewBox="0 0 1120 90" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 50Q200 0 460 40T1120 20V90H0z" fill="#8fcf9f" />
    <path d="M0 72Q300 30 640 66T1120 56V90H0z" fill="#5cae74" />
  </svg>
);

/** Le banc de nuages du niveau difficile : il cache les mots un instant. */
export const Nuages = () => (
  <div className="ballons-nuages" aria-hidden="true">
    {Array.from({ length: 8 }, (_, i) => <svg key={i} viewBox="0 0 200 90"><path d={NUAGE} /></svg>)}
  </div>
);

/** La couleur vient de la feuille de style. */
export const Ballon = ({ coeur }: { coeur?: boolean }) => (
  <svg viewBox="0 0 104 144" aria-hidden="true">
    <path className="ballon-fil" d="M52 116q-9 9 0 15t0 13" />
    <path className="ballon-corps" d="M52 2c28 0 50 21 50 50 0 30-26 50-43 57l5 8H40l5-8C28 102 2 82 2 52 2 23 24 2 52 2z" />
    <path className="ballon-reflet" d="M18 42q4-20 22-27" />
    {coeur && <path className="ballon-coeur" d="M52 82C20 60 28 32 42 32q8 0 10 9 2-9 10-9c14 0 22 28-10 50z" />}
  </svg>
);

/** Ce qui reste d'un ballon éclaté. */
export const Eclat = () => (
  <svg viewBox="0 0 104 144" aria-hidden="true">
    <path className="ballon-corps" d="M52 0l9 20 19-13-2 23 24-3-13 20 15 9-18 10 11 21-24-3-1 24-18-15-13 18-7-22-23 7 7-22L-1 67l17-12L2 36l23-2-2-23 20 11z" />
  </svg>
);

export const IconeCoeur = ({ perdu }: { perdu: boolean }) => (
  <svg width="30" height="30" viewBox="0 0 30 30" data-perdu={perdu || undefined}>
    <path d="M15 26C0 16 3 4 9.5 4Q14 4 15 9q1-5 5.5-5C27 4 30 16 15 26z" />
  </svg>
);
