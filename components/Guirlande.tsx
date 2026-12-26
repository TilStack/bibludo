const COULEURS = ["#e23b2e", "#ffc629", "#2fa866", "#3f86d4"];

export function Guirlande() {
  return (
    <svg className="guirlande fetes" viewBox="0 0 2560 46" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i} transform={`translate(${i * 160} 0)`}>
          <path d="M0 0Q80 44 160 0" fill="none" stroke="#2d4a3a" strokeWidth="4" />
          {[[34, 24], [80, 33], [126, 24]].map(([x, y], k) => (
            <ellipse key={x} cx={x} cy={y} rx="7" ry="10" fill={COULEURS[(i * 3 + k) % 4]} />
          ))}
        </g>
      ))}
    </svg>
  );
}
