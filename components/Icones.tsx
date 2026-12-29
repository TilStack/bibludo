export function Logo({ taille = 48 }: { taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 64 64" aria-hidden="true" className="logo">
      <rect width="64" height="64" rx="16" fill="#14305f" />
      <path d="M30 55V31Q22 21 8 21v23Q22 44 30 55Z" fill="#fff" />
      <path d="M34 55V31Q42 21 56 21v23Q42 44 34 55Z" fill="#7fd0dc" />
      <circle cx="32" cy="16" r="8.5" fill="#ffc629" />
    </svg>
  );
}

const TRACES = {
  retour: "M15 5l-7 7l7 7",
  son: "M4 9v6h4l5 4V5L8 9zM17 9q2.5 3 0 6M20 6q5 6 0 12",
  muet: "M4 9v6h4l5 4V5L8 9zM17 9.5l5 5M22 9.5l-5 5",
  soleil: "M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 2v1M12 21v1M2 12h1M21 12h1M5 5l.6.6M18.4 18.4l.6.6M5 19l.6-.6M18.4 5.6l.6-.6",
  lune: "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z",
  curseurs: "M4 7h7M17 7h3M4 17h3M13 17h7M14 4.5v5M10 14.5v5",
  tasse: "M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v2.5M13 3v2.5",
  barres: "M5 20v-5M12 20V10M19 20V4",
  mobile: "M8 2.5h8A1.5 1.5 0 0 1 17.5 4v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5M11 18.5h2",
  sortir: "M6 18L18 6M8.5 6H18v9.5",
  partager: "M12 15V3M8 6.5L12 2.5l4 4M8 10H5.5v11h13V10H16",
  bulle: "M4 5h16v11H11l-5 4v-4H4z",
  globe: "M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M3 12h18M12 3q-8 9 0 18M12 3q8 9 0 18",
  whatsapp: "M4 20l1.3-4A8.5 8.5 0 1 1 8.5 19zM9 8.5q0 6 6.5 6.5l1-2-2.2-1-1 .8q-1.6-.6-2.2-2.2l.9-.9-1-2.2z",
  enveloppe: "M3.5 5.5h17v13h-17zM4 6.5l8 6.5 8-6.5",
} as const;

export function Icone({ nom, taille = 24 }: { nom: keyof typeof TRACES; taille?: number }) {
  return (
    <svg
      width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="icone"
    >
      <path d={TRACES[nom]} />
    </svg>
  );
}
