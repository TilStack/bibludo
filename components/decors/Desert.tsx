/** Dessins du labyrinthe, dans une boîte de 60 × 60. */
export function Cruche() {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <path d="M22 8h16v8q12 8 12 22q0 16-20 16T10 38q0-14 12-22z" fill="#1f7d96" />
      <path d="M20 6h20v7H20z" fill="#14505f" />
      <path d="M12 32q18 8 36 0" fill="none" stroke="#7fd0dc" strokeWidth="5" />
    </svg>
  );
}

export function Oasis() {
  return (
    <svg viewBox="0 0 60 60" aria-hidden="true">
      <ellipse cx="30" cy="50" rx="26" ry="8" fill="#2f9fb2" />
      <path d="M29 50Q27 34 31 22" fill="none" stroke="#7a4a2a" strokeWidth="6" strokeLinecap="round" />
      <path d="M31 22Q14 10 5 26Q18 18 31 22Q46 10 56 26Q43 18 31 22Q26 6 12 8Q24 12 31 22Q36 6 50 8Q38 12 31 22Z" fill="#2d8a5b" />
    </svg>
  );
}
