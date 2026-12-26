import { useTextes } from "../Langue";

export function Arche() {
  const t = useTextes().decors;
  return (
    <svg viewBox="0 0 1440 810" preserveAspectRatio="xMaxYMax slice" role="img" aria-label={t.arche}>
    <defs><linearGradient id="c1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd6ee" /><stop offset=".75" stopColor="#e2f6f1" /></linearGradient>
    <linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2fa9b8" /><stop offset="1" stopColor="#14748f" /></linearGradient>
    <clipPath id="k1"><path d="M790 520 Q1060 560 1340 505 Q1322 660 1235 690 H885 Q808 650 790 520Z" /></clipPath></defs>
    <rect width="1440" height="810" fill="url(#c1)" />
    <g fill="none" strokeWidth="20.500"><circle cx="1130" cy="640" r="334" stroke="#ee5a45" /><circle cx="1130" cy="640" r="314" stroke="#f99b3d" /><circle cx="1130" cy="640" r="294" stroke="#fdd44f" /><circle cx="1130" cy="640" r="274" stroke="#62bf7c" /><circle cx="1130" cy="640" r="254" stroke="#4a8fd8" /></g>
    <g className="nuages" fill="#fff"><path d="M1230 200 q8-44 54-38 q22-46 72-24 q46-6 48 34 q36 2 36 28 z" /><path d="M690 150 q6-30 38-26 q18-34 54-14 q36-4 38 26 q20 2 22 14 z" opacity=".85" /></g>
    <path d="M0 640 Q180 560 380 610 T760 600 T1130 610 T1440 585 V810 H0Z" fill="#8ccfd0" />
    <path d="M0 655 Q120 635 240 655 T480 655 T720 655 T960 655 T1200 655 T1440 655 V810 H0Z" fill="#54bcc6" />
    <g className="flotte"><g transform="translate(274 144) scale(.8)"><g><path d="M952 340 l-10-150 q-2-26 18-28 l34 4 q14 4 10 16 l-28 8 6 150z" fill="#f7b33c" /><path d="M944 163 l-4-20 M960 160 l2-20" stroke="#8a4b25" strokeWidth="6" strokeLinecap="round" /><circle cx="968" cy="176" r="4.500" fill="#14305f" /><g fill="#b8651f"><circle cx="958" cy="215" r="8" /><circle cx="966" cy="248" r="9" /><circle cx="957" cy="282" r="8" /><circle cx="970" cy="310" r="8" /></g>
    <path d="M1168 340 l10-120 q2-24 -16-26 l-32 4 q-14 4-10 16 l26 8 -8 120z" fill="#fbc65b" /><path d="M1176 196 l4-20 M1160 193 l-2-20" stroke="#8a4b25" strokeWidth="6" strokeLinecap="round" /><circle cx="1152" cy="208" r="4.500" fill="#14305f" /><g fill="#b8651f"><circle cx="1164" cy="244" r="8" /><circle cx="1155" cy="272" r="8" /><circle cx="1163" cy="302" r="8" /></g></g>
    <path d="M880 400 H1250 V540 H880Z" fill="#e79a55" /><path d="M1120 400 H1250 V540 H1120Z" fill="#cf7f3e" />
    <path d="M850 405 L905 325 H1225 L1282 405Z" fill="#c4452f" /><path d="M1100 325 H1225 L1282 405 H1128Z" fill="#a33623" />
    <g fill="#5e2f1c"><rect x="920" y="432" width="62" height="62" rx="31" /><rect x="1034" y="432" width="62" height="62" rx="31" /><rect x="1150" y="432" width="62" height="62" rx="31" /></g>
    <g><circle cx="951" cy="468" r="25" fill="#e58a2c" /><circle cx="951" cy="471" r="16" fill="#fbcf74" /><circle cx="945" cy="468" r="2.500" fill="#14305f" /><circle cx="957" cy="468" r="2.500" fill="#14305f" /><path d="M947 476h8l-4 5z" fill="#7a3a1c" />
    <circle cx="1050" cy="453" r="11" fill="#7f93a8" /><circle cx="1080" cy="453" r="11" fill="#7f93a8" /><circle cx="1065" cy="468" r="20" fill="#9fb2c4" /><path d="M1065 470 v22" stroke="#9fb2c4" strokeWidth="10" strokeLinecap="round" /><circle cx="1057" cy="464" r="2.500" fill="#14305f" /><circle cx="1073" cy="464" r="2.500" fill="#14305f" />
    <circle cx="1181" cy="468" r="22" fill="#fff" /><ellipse cx="1181" cy="473" rx="12" ry="14" fill="#4b4660" /><circle cx="1176" cy="469" r="2.500" fill="#fff" /><circle cx="1186" cy="469" r="2.500" fill="#fff" /></g>
    <g clipPath="url(#k1)"><rect x="780" y="490" width="570" height="210" fill="#a85a2c" /><path d="M1150 490 H1350 V700 H1090Z" fill="#8b4522" /><g fill="none" stroke="#75391b" strokeWidth="5"><path d="M780 572 Q1060 606 1350 558" /><path d="M780 622 Q1060 652 1350 610" /></g><path d="M780 520 Q1060 560 1350 505" fill="none" stroke="#dc8a49" strokeWidth="22" /></g>
    </g></g>
    <path className="houle" d="M0 690 Q90 664 180 690 T360 690 T540 690 T720 690 T900 690 T1080 690 T1260 690 T1440 690 V810 H0Z" fill="url(#m1)" />
    <g className="reflets" fill="none" stroke="#bfeeee" strokeWidth="6" strokeLinecap="round" opacity=".7"><path d="M830 722 q30-14 60 0 M1190 736 q34-16 68 0 M1010 760 q30-14 60 0 M250 752 q30-14 60 0 M560 738 q30-14 60 0" /></g>
    <g className="vole"><g className="colombe" transform="translate(110 -120)"><path d="M742 330 q34-34 60-10 l24-6 -14 18 q-16 34-58 20 l-26 10z" fill="#fff" /><path d="M758 326 q-8-46 -40-56 q2 44 24 62z" fill="#dcebf2" /><circle cx="806" cy="322" r="3" fill="#14305f" /><path d="M826 316 q18 2 24 18" fill="none" stroke="#3f8a4d" strokeWidth="4" /><ellipse cx="842" cy="318" rx="9" ry="5" fill="#4ea65e" /><ellipse cx="846" cy="336" rx="9" ry="5" fill="#4ea65e" /></g></g>
    <rect width="1440" height="810" fill="#0b1b4d" className="voile" />
    </svg>
  );
}
