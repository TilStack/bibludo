import { useTextes } from "../Langue";

export function Creche() {
  const t = useTextes().decors;
  return (
    <svg className="creche" viewBox="0 0 1440 810" preserveAspectRatio="xMaxYMax slice" role="img" aria-label={t.creche}>
    <defs><linearGradient id="c4" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="810"><stop offset="0" stopColor="#9fcbef" /><stop offset=".75" stopColor="#ffe9c9" /></linearGradient></defs>
    <rect y="-400" width="1440" height="1210" fill="url(#c4)" />
    <path d="M0 600 Q240 500 520 580 T1000 560 T1440 530 V810 H0Z" fill="#d9c79a" />
    <g className="ville"><path d="M596 590v-44h40v44zM640 590v-66h34v66zM678 590v-40h44v40z" fill="#fff4dd" /><path d="M640 524a17 17 0 0 1 34 0z" fill="#fff4dd" /><path d="M610 590v-22h12v22zM651 556h10v14h-10zM694 590v-20h12v20z" fill="#b98a4e" /></g>
    <path d="M0 660 Q300 610 700 650 T1440 630 V810 H0Z" fill="#8fae6b" />
    <rect y="-400" width="1440" height="1210" fill="#0b1b4d" className="voile" />
    <path d="M888 440 L1105 336 L1322 440 V672 H888Z" fill="#7a4a2a" /><path d="M888 500H1322M888 560H1322M888 620H1322" stroke="#63391f" strokeWidth="5" />
    <ellipse cx="1105" cy="676" rx="290" ry="30" fill="#e8c465" />
    <path d="M872 430h26v248h-26zM1312 430h26v248h-26z" fill="#5a331b" />
    <path d="M826 452 L1105 302 L1384 452 L1366 480 L1105 344 L844 480Z" fill="#b5703a" /><path d="M1105 302 L1384 452 L1366 480 L1105 344Z" fill="#955827" />
    <g><path d="M938 676 Q944 560 1000 540 Q1052 560 1050 676Z" fill="#2f6fb8" /><path d="M960 560 Q956 470 1002 468 Q1046 470 1042 560 Q1002 584 960 560Z" fill="#3f86d4" /><ellipse cx="1004" cy="518" rx="25" ry="29" fill="#8d5636" /><path d="M993 518h.1M1014 518h.1" stroke="#2a1710" strokeWidth="7" strokeLinecap="round" /><path d="M997 532q7 6 14 0" fill="none" stroke="#2a1710" strokeWidth="3.500" strokeLinecap="round" /><path d="M1012 610q26-8 38 10l-8 16q-18-6-34 0z" fill="#8d5636" /></g>
    <g><path d="M1164 676 Q1158 530 1214 510 Q1276 530 1272 676Z" fill="#a4552d" /><path d="M1200 530h34l8 146h-50z" fill="#e6c79a" /><path d="M1180 470q34-34 70 0l-4 30h-62z" fill="#3a2318" /><ellipse cx="1215" cy="488" rx="26" ry="29" fill="#7b472b" /><path d="M1189 492q4 46 26 46t26-46q-12 16-26 14-14 2-26-14z" fill="#3a2318" /><path d="M1205 484h.1M1225 484h.1" stroke="#2a1710" strokeWidth="7" strokeLinecap="round" /><path d="M1284 676V480q0-24-20-20" fill="none" stroke="#5a331b" strokeWidth="9" strokeLinecap="round" /><circle cx="1282" cy="580" r="12" fill="#7b472b" /></g>
    <g><path d="M1058 690 L1140 616M1152 690 L1070 616" stroke="#5a331b" strokeWidth="11" strokeLinecap="round" /><path d="M1046 610h118l-16 42h-86z" fill="#c98a4b" /><path d="M1042 612q20-24 62-20 44-6 64 20z" fill="#f2d47a" /><path d="M1074 604q12-24 44-20 32 4 30 22-36 10-74-2z" fill="#ffffff" /><circle cx="1078" cy="592" r="16" fill="#8d5636" /><path d="M1073 593h.1M1083 593h.1" stroke="#2a1710" strokeWidth="4" strokeLinecap="round" /></g>
    <g transform="translate(822 628) scale(0.72)"><path d="M10 60v30M34 62v28M82 62v28M104 60v30" stroke="#4b3b52" strokeWidth="10" strokeLinecap="round" /><path d="M0 60q-26-14-10-40q0-30 34-28q16-24 44-8q32-12 42 16q30 10 14 38q-4 28-34 26q-46 12-90-4z" fill="#fff" /><ellipse cx="132" cy="16" rx="24" ry="19" fill="#4b3b52" /><circle cx="138" cy="12" r="3.500" fill="#fff" /></g>
    <path d="M0 744 Q360 700 760 738 T1440 716 V810 H0Z" fill="#6f9455" /><path d="M0 744 Q360 700 760 738 T1440 716 V810 H0Z" fill="#0b1b4d" className="voile" />
    <rect y="-400" width="1440" height="1210" fill="#0b1b4d" className="lueur" />
    <path d="M1105 210 L1084 330 L1126 330Z" fill="#fff3b8" opacity=".75" /><path className="astre" d="M1105 112l12 58 38-20-20 38 58 12-58 12 20 38-38-20-12 58-12-58-38 20 20-38-58-12 58-12-20-38 38 20z" fill="#ffc629" stroke="#ffffff" strokeWidth="5" strokeLinejoin="round" />
    </svg>
  );
}
