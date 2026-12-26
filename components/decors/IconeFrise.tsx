/** Dessins au trait des événements de la frise, dans une boîte de 48 × 48. */
export const TRACES_FRISE: Record<string, string> = {
  bateau: "M5 28h38l-6 12H11zM24 28V7M24 9l12 13H24",
  berceau: "M6 22h36q0 14-18 14T6 22zM10 42q14-5 28 0M18 22a6 6 0 0 1 12 0",
  chemin: "M20 42Q8 34 22 27T28 13M34 42Q24 34 34 28T32 13M30 6v.1",
  ciseaux: "M14 40a5 5 0 1 0 0-10a5 5 0 1 0 0 10zM34 40a5 5 0 1 0 0-10a5 5 0 1 0 0 10zM17 31L32 6M31 31L16 6",
  colombe: "M6 28q12 4 16-8Q24 8 36 7q-3 6-1 10 1-4 6-4 3 1 3 4l-5 3q-1 16-17 17-6 0-9 4 0-7-7-13z",
  couronne: "M7 38V14l10 9 7-14 7 14 10-9v24zM7 32h34",
  croix: "M24 5v38M12 17h24",
  cruche: "M18 6h12M20 6v8Q10 20 12 32q1 10 12 10t12-10q2-12-8-18V6M34 20q8 0 5 10",
  echelle: "M15 43L19 5M33 43L29 5M18 13h12M17 22h14M16 31h16M15 40h18",
  epee: "M40 6L18 30M40 6v8L22 33M12 24l12 12M17 31L7 41",
  etoile: "M24 5l5 13 14 1-11 9 4 14-12-8-12 8 4-14L5 19l14-1z",
  feu: "M24 4Q38 18 37 29Q36 42 24 43Q12 42 11 29Q11 22 18 16Q20 24 24 22Q28 14 24 4Z",
  fronde: "M12 42Q8 24 27 17M12 42Q26 36 35 24M25 15Q36 4 42 11Q46 20 35 26ZM12 42v.1",
  lion: "M24 5l7 5 8 1 1 9 4 6-5 7-2 8-9 1-4 2-4-2-9-1-2-8-5-7 4-6 1-9 8-1zM18 22v.1M30 22v.1M21 29h6l-3 3zM24 32v3",
  livre: "M24 12v29M24 12Q15 6 5 9v28q10-3 19 4M24 12q9-6 19-3v28q-10-3-19 4",
  maison: "M6 22L24 7l18 15M11 19v22h26V19M20 41V29h8v12",
  monde: "M24 5a19 19 0 1 0 0 38a19 19 0 1 0 0-38M5 24h38M24 5q-17 19 0 38M24 5q17 19 0 38",
  montagne: "M4 41L19 13l8 14 5-7 12 21zM14 23l5 4 4-5M36 8v.1",
  murs: "M8 40V16h6v5h6v-5h8v5h6v-5h6v24zM8 30h32M20 40v-8h8v8",
  pain: "M5 26q0-13 19-13t19 13q0 4-4 4v8H9v-8q-4 0-4-4zM17 20l-3 6M25 19l-3 6M33 20l-3 6",
  pierres: "M8 40l-3-8 7-7 9 3 2 8-4 4zM26 40l-2-9 8-5 10 5 1 7-4 2zM17 19l2-9 9-2 6 7-4 7-9 1z",
  poisson: "M5 24q15-19 30 0Q20 43 5 24zM35 24l8-9v18zM14 22v.1",
  pyramide: "M4 40L21 11l17 29zM21 11l7 29M34 33l3-5 8 12h-7",
  serpent: "M24 5v38M14 14h20M32 14q8 8-8 10T17 33q3 5 11 2M36 10v.1",
  tables: "M5 42V17q0-9 9-9t9 9v25zM25 42V17q0-9 9-9t9 9v25zM11 21h6M11 28h6M31 21h6M31 28h6",
  temple: "M6 18L24 6l18 12zM10 18v20M20 18v20M28 18v20M38 18v20M6 41h36",
  tombeau: "M5 41q0-31 19-31t19 31zM17 41V31q0-7 7-7t7 7v10",
  tour: "M6 42h36M10 42V32h28v10M15 32v-9h18v9M20 23v-9h8v9",
  tunique: "M17 6L6 14l4 9 5-2v21h18V21l5 2 4-9L31 6q-7 6-14 0zM15 28h18M15 35h18",
  vagues: "M5 16q6-7 12 0t12 0 14 0M5 27q6-7 12 0t12 0 14 0M5 38q6-7 12 0t12 0 14 0",
  veau: "M12 15Q4 14 6 5q3 6 11 6h14q8 0 11-6 2 9-6 10M12 15q0 9 5 16v8q7 6 14 0v-8q5-7 5-16M19 21v.1M29 21v.1M21 37v.1M27 37v.1",
};

export function IconeFrise({ nom, taille }: { nom: string; taille: number }) {
  return (
    <svg
      width={taille} height={taille} viewBox="0 0 48 48" fill="none" stroke="currentColor"
      strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    >
      <path d={TRACES_FRISE[nom]} />
    </svg>
  );
}
