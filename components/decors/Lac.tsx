export const Eau = () => (
  <svg className="peche-eau" viewBox="0 0 1120 480" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 0h1120v92H0z" fill="#cdebf3" />
    <path d="M0 92q40-16 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0V480H0z" fill="#2f8fb8" />
    <path d="M0 260q140-30 280 0t280 0 280 0 280 0V480H0z" fill="#24779d" />
    <path d="M0 400q200-40 420-6t700-14V480H0z" fill="#1c6184" />
  </svg>
);

export const Barque = () => (
  <svg className="peche-barque" viewBox="0 0 260 130" aria-hidden="true">
    <path d="M128 8v74" stroke="#5a3418" strokeWidth="7" strokeLinecap="round" />
    <path d="M134 12q58 20 60 62h-60z" fill="#fff" />
    <circle cx="80" cy="54" r="13" fill="#8a5535" />
    <path d="M64 88q0-22 16-22t16 22z" fill="#d23a22" />
    <path d="M68 50q2-14 14-12t10 10z" fill="#24140d" />
    <path d="M30 82h200q-14 34-44 34H74q-32 0-44-34z" fill="#8b5a2b" />
    <path d="M30 82h200l-4 11H35z" fill="#5a3418" />
  </svg>
);

/** La couleur vient de la feuille de style : elle dit si le poisson est bon ou intrus. */
export const Poisson = () => (
  <svg viewBox="0 0 200 76" aria-hidden="true">
    <path className="peche-nageoire" d="M158 38L196 8q-8 30 0 60zM70 10q26-14 52 2z" />
    <path className="peche-corps" d="M4 38Q40 4 92 4t76 34Q144 72 92 72T4 38Z" />
    <circle cx="26" cy="32" r="5" fill="currentColor" />
  </svg>
);

export const IconeFilet = ({ troue }: { troue: boolean }) => (
  <svg width="30" height="30" viewBox="0 0 30 30" data-troue={troue || undefined}>
    <path d="M3 5h24q0 20-12 22Q3 25 3 5zM9 5q0 14 6 22M21 5q0 14-6 22M4 13h22" />
  </svg>
);
