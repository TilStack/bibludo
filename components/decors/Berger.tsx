import { useLangue, useTextes } from "../Langue";

export function Berger() {
  const t = useTextes().decors;
  const langue = useLangue();
  return (
    <svg viewBox="0 0 1440 810" preserveAspectRatio="xMaxYMax slice" role="img" aria-label={t.berger}>
    <defs><linearGradient id="c3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f7b9b4" /><stop offset=".8" stopColor="#ffe9cf" /></linearGradient></defs>
    <rect width="1440" height="810" fill="url(#c3)" /><circle className="soleil" cx="1120" cy="390" r="270" fill="#ffd25e" /><circle cx="1120" cy="390" r="215" fill="#ffe08b" />
    <path d="M0 620 Q220 520 460 600 T900 580 T1440 540 V810 H0Z" fill="#a9cf9a" />
    <path d="M620 690 Q900 590 1130 620 T1440 640 V810 H0 V700 Q320 640 620 690Z" fill="#5fae72" />
    <g transform="translate(50 0)"><g fill="#3a2358"><path d="M1010 640 L1030 420 Q1036 372 1080 372 Q1126 372 1132 420 L1156 640Z" /><circle cx="1081" cy="322" r="44" /><path d="M1034 330 Q1028 262 1082 262 Q1136 262 1132 330 L1144 392 H1112 L1108 306 H1050 L1048 380 H1022Z" /><path d="M1046 408 L966 470 L978 490 L1056 452Z" /></g>
    <path d="M968 640 V330 Q968 282 928 286 Q896 292 902 326" fill="none" stroke="#3a2358" strokeWidth="13" strokeLinecap="round" />
    {/* Retourné avec le décor, « ? » devient « ؟ » en arabe. L'hébreu garde le sien. */}
    <text transform={`translate(1083 560)${langue === "he" ? " scale(-1 1)" : ""}`} textAnchor="middle" fontFamily="var(--titre)" fontSize="150" fill="#ffd25e">?</text>
    <g className="mouton"><path d="M1190 640 v32 M1214 644 v30 M1262 644 v30 M1284 640 v32" stroke="#4b3b52" strokeWidth="10" strokeLinecap="round" /><path d="M1180 640 q-26-14-10-40 q0-30 34-28 q16-24 44-8 q32-12 42 16 q30 10 14 38 q-4 28-34 26 q-46 12-90-4z" fill="#fff" /><ellipse cx="1312" cy="596" rx="24" ry="19" fill="#4b3b52" /><circle cx="1318" cy="592" r="3.500" fill="#fff" /></g>
    <g className="mouton"><path d="M806 672 v26 M828 674 v26 M862 674 v26 M880 672 v26" stroke="#4b3b52" strokeWidth="9" strokeLinecap="round" /><path d="M798 672 q-22-12-8-34 q0-24 28-22 q14-20 36-6 q28-10 34 14 q24 8 12 30 q-4 24-28 22 q-38 10-74-4z" fill="#fff" /><ellipse cx="788" cy="640" rx="20" ry="16" fill="#4b3b52" /><circle cx="783" cy="637" r="3" fill="#fff" /></g>
    </g>
    <path d="M0 752 Q400 700 800 742 T1440 720 V810 H0Z" fill="#3f8a5a" />
    <rect width="1440" height="810" fill="#0b1b4d" className="voile" />
    </svg>
  );
}
