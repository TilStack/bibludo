import { useTextes } from "../Langue";

export function Tasse() {
  const t = useTextes().decors;
  return (
    <svg className="tasse" viewBox="0 0 420 420" role="img" aria-label={t.tasse}>
      <circle cx="210" cy="215" r="196" fill="#ffd04a" />
      <ellipse cx="205" cy="352" rx="150" ry="22" fill="#e0a51f" />
      <ellipse cx="205" cy="340" rx="150" ry="22" fill="#ffffff" />
      <ellipse cx="205" cy="335" rx="96" ry="12" fill="#d5dde8" />
      <path d="M292 190 h22 a46 46 0 0 1 0 92 h-34" fill="none" stroke="#b8301b" strokeWidth="20" />
      <path d="M104 160 H306 V252 Q306 338 220 338 H190 Q104 338 104 252Z" fill="#d23a22" />
      <path d="M262 160 H306 V252 Q306 338 220 338 H200 Q262 330 262 252Z" fill="#b8301b" />
      <ellipse cx="205" cy="160" rx="101" ry="24" fill="#f3e3d3" />
      <ellipse cx="205" cy="163" rx="86" ry="17" fill="#6b3a1e" />
      <g className="vapeur" fill="none" stroke="#ffffff" strokeWidth="11" strokeLinecap="round">
      <path d="M165 122 q-18-22 0-42 t0-40" />
      <path d="M206 116 q-18-22 0-42 t0-44" />
      <path d="M247 122 q-18-22 0-42 t0-40" />
      </g>
      <g transform="translate(140 206) scale(1.35)">
      <path d="M30 55 V31 Q22 21 8 21 V44 Q22 44 30 55Z" fill="#ffffff" />
      <path d="M34 55 V31 Q42 21 56 21 V44 Q42 44 34 55Z" fill="#7fd0dc" />
      <circle cx="32" cy="16" r="8.500" fill="#ffc629" />
      </g>
      </svg>
  );
}
