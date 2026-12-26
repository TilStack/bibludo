import { FRONDE, FRONT } from "@/lib/david";

/** Les collines, le ciel et le torrent où David a pris ses pierres. Boîte de 800 × 520. */
export const Vallee = () => (
  <>
    <circle cx="400" cy="74" r="36" fill="#ffc629" />
    <path d="M0 300Q120 130 300 260T560 210T800 250V520H0Z" fill="#a9d3a0" />
    <path d="M0 380Q200 300 420 370T800 350V520H0Z" fill="#7cb878" />
    <path d="M0 450H800V520H0Z" fill="#e3bd7c" />
    <path d="M0 450H800" stroke="#c4975a" strokeWidth="6" />
    <g fill="#8a94a6"><ellipse cx="250" cy="462" rx="20" ry="9" /><ellipse cx="420" cy="478" rx="28" ry="11" /><ellipse cx="330" cy="500" rx="14" ry="6" /></g>
  </>
);

/** `x` et `y` : bout de la fronde tendue. */
export const David = ({ x, y, chargee }: { x: number; y: number; chargee: boolean }) => (
  <g>
    <path d="M92 452l10-54h26l12 54h-14l-10-32-10 32z" fill="#8a5535" />
    <path d="M88 420l12-72h32l14 72z" fill="#d98c3a" />
    <path d="M94 394h48v9H94z" fill="#6b3d1f" />
    <circle cx="116" cy="326" r="25" fill="#8a5535" />
    <path d="M90 322q0-30 27-30t25 28l-52 2z" fill="#24140d" />
    <path d="M90 316q26-7 52-1v8q-26-6-52 2z" fill="#d23a22" />
    <circle cx="129" cy="331" r="3.5" fill="#24140d" />
    <path d="M124 341q6 4 10-1" fill="none" stroke="#24140d" strokeWidth="3" strokeLinecap="round" />
    <path d={`M128 362L${FRONDE.x} ${FRONDE.y}`} stroke="#8a5535" strokeWidth="12" strokeLinecap="round" />
    <path d={`M${FRONDE.x} ${FRONDE.y}L${x} ${y}`} stroke="#5a2f14" strokeWidth="4" strokeLinecap="round" />
    {chargee && <circle cx={x} cy={y} r="8" fill="#5b6b86" />}
  </g>
);

export const Goliath = ({ tombe, cible }: { tombe: boolean; /** Taille du cercle à viser. */ cible: number }) => (
  <g className="david-goliath" data-tombe={tombe || undefined}>
    <path d="M722 110V452" stroke="#6b3d1a" strokeWidth="10" strokeLinecap="round" />
    <path d="M722 66l14 44h-28z" fill="#8a94a6" />
    <path d="M618 452v-94h34v94zM668 452v-94h34v94z" fill="#d9a06a" />
    <path d="M614 400h42v52h-42zM664 400h42v52h-42z" fill="#b8862e" />
    <path d="M604 230h112v110l10 40H594l10-40z" fill="#c9962f" />
    <path d="M606 262q14 14 28 0t28 0 28 0 26 0M606 290q14 14 28 0t28 0 28 0 26 0M606 318q14 14 28 0t28 0 28 0 26 0" fill="none" stroke="#8f6716" strokeWidth="4" />
    <path d="M600 340h122v14H600z" fill="#6b3d1a" />
    <path d="M706 244L722 300" stroke="#d9a06a" strokeWidth="26" strokeLinecap="round" />
    <path d="M646 206h30v32h-30z" fill="#c98f58" />
    <path d="M620 160q0-44 40-44t40 44v28q0 32-40 32t-40-32z" fill="#d9a06a" />
    <path d="M628 196q6 32 32 32t34-34q-18 12-34 8-16 4-32-6z" fill="#3a2010" />
    <path d="M614 150q0-54 48-54t44 54v34h-14v-32q-42-10-78-2z" fill="#c9962f" />
    <path d="M640 98q22-34 52-20-10 6-14 24z" fill="#d23a22" />
    <path d="M628 176l14 4" stroke="#3a2010" strokeWidth="5" strokeLinecap="round" />
    <circle cx="636" cy="187" r="4" fill="#24140d" />
    {!tombe && <circle cx={FRONT.x} cy={FRONT.y} r={cible} fill="none" stroke="#d23a22" strokeWidth="4" strokeDasharray="6 5" />}
  </g>
);

export const Bouclier = ({ x, y }: { x: number; y: number }) => (
  <g className="david-bouclier" style={{ translate: `0 ${y}px` }}>
    <circle cx={x} r="48" fill="#8a4f1d" />
    <circle cx={x} r="37" fill="#c4452f" />
    <circle cx={x} r="14" fill="#ffd04a" />
  </g>
);
