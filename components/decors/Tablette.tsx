import { deDroiteAGauche } from "@/lib/langues";
import { useLangue, useTextes } from "../Langue";

const COLONNES = [938, 994, 1050, 1106, 1162];

/** De droite à gauche, tout le décor est retourné : chaque lettre l'est une seconde fois, pour rester lisible. */
export function Tablette() {
  const inverse = deDroiteAGauche(useLangue());
  const t = useTextes().decors;
  return (
    <svg viewBox="0 0 1440 810" preserveAspectRatio="xMaxYMax slice" role="img" aria-label={t.tablette}>
    <defs><linearGradient id="c2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffd98a" /><stop offset=".8" stopColor="#fff1d3" /></linearGradient></defs>
    <rect width="1440" height="810" fill="url(#c2)" /><circle cx="1290" cy="170" r="74" fill="#fff6dd" />
    <path d="M0 640 L170 520 L300 590 L470 470 L640 600 L800 380 L960 520 L1120 340 L1290 500 L1440 420 V810 H0Z" fill="#f3b978" />
    <path d="M800 380 L960 520 L1020 700 H890Z M1120 340 L1290 500 L1345 700 H1200Z M470 470 L640 600 L665 700 H540Z" fill="#e29c5c" />
    <path d="M0 670 Q300 590 640 650 T1440 620 V810 H0Z" fill="#e58f4b" />
    <g transform="translate(200 106) scale(.85)"><ellipse cx="1090" cy="712" rx="260" ry="24" fill="#b9602b" />
    <path d="M900 710 V330 Q900 190 1070 190 Q1240 190 1240 330 V710Z" fill="#8d93a6" />
    <path d="M880 710 V330 Q880 190 1050 190 Q1220 190 1220 330 V710Z" fill="#d5d9e2" />
    <path d="M902 700 V332 Q902 212 1050 212" fill="none" stroke="#f3f5f9" strokeWidth="8" />
    <rect x="912" y="409" width="276" height="54" rx="27" fill="#fbc02d" /><rect x="912" y="289" width="164" height="54" rx="27" fill="#7fd0c0" /><rect x="911" y="350" width="54" height="236" rx="27" fill="none" stroke="#d8432c" strokeWidth="7" />
    <g fill="#14305f" fontFamily="var(--titre)" fontSize="40" textAnchor="middle">
    {t.lettresTablette.map((ligne, i) => [...ligne].map((lettre, j) => (
      <text key={`${i}-${j}`} transform={`translate(${COLONNES[j]} ${330 + 60 * i})${inverse ? " scale(-1 1)" : ""}`}>{lettre}</text>
    )))}</g>
    </g>
    <g className="palme"><path d="M1352 706 Q1376 600 1350 492 L1364 490 Q1396 600 1376 706Z" fill="#a4632f" /><g fill="#3f8a4d"><path d="M1356 494 Q1300 446 1262 510 Q1312 488 1356 494Z" /><path d="M1356 494 Q1410 440 1440 506 Q1402 486 1356 494Z" /><path d="M1356 494 Q1284 494 1282 566 Q1314 516 1356 494Z" /><path d="M1356 494 Q1424 496 1430 566 Q1396 518 1356 494Z" /></g><path d="M1356 494 Q1326 424 1290 440 Q1330 456 1356 494Z M1356 494 Q1384 420 1422 442 Q1378 456 1356 494Z" fill="#5fae5a" /></g>
    <path d="M0 730 Q360 680 760 725 T1440 700 V810 H0Z" fill="#c96f35" />
    <rect width="1440" height="810" fill="#0b1b4d" className="voile" />
    </svg>
  );
}
