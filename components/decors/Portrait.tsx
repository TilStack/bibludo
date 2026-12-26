import { PORTRAITS } from "@/lib/portraits";

/** Buste d'un personnage, composé à partir de ses traits. */
export function Portrait({ nom }: { nom: string }) {
  const { peau, cheveux, robe, barbe, longs, voile, bandeau, turban, coiffe } = PORTRAITS[nom];
  return (
    <svg viewBox="50 26 200 214" aria-hidden="true">
      {coiffe === "nemes" && <path d="M66 236Q58 52 150 44Q242 52 234 236L196 226H104Z" fill="#35659b" />}
      {longs && <path d="M78 130Q74 54 150 52Q226 54 222 130L236 262H64Z" fill={cheveux} />}
      <path d="M64 262Q70 222 118 216H182Q230 222 236 262Z" fill={robe} />
      <path d="M132 200h36v22q-18 14-36 0z" fill={peau} />
      <circle cx="84" cy="148" r="13" fill={peau} />
      <circle cx="216" cy="148" r="13" fill={peau} />
      <ellipse cx="150" cy="142" rx="68" ry="72" fill={peau} />
      <g fill="#fff"><ellipse cx="124" cy="146" rx="13" ry="16" /><ellipse cx="176" cy="146" rx="13" ry="16" /></g>
      <g fill="#2a1710"><circle cx="126" cy="149" r="8" /><circle cx="174" cy="149" r="8" /></g>
      {barbe && (
        <path
          d={`M82 150Q86 ${barbe} 150 ${barbe}Q214 ${barbe} 218 150Q204 178 176 170Q150 162 124 170Q96 178 82 150ZM128 180Q150 204 172 180Q150 174 128 180Z`}
          fill={cheveux}
        />
      )}
      <path d="M130 180q20 16 40 0" fill="none" stroke="#2a1710" strokeWidth="6" strokeLinecap="round" />
      <path d="M80 138Q70 62 150 58Q230 62 220 138Q208 104 186 100Q176 112 160 100Q146 114 130 100Q104 102 80 138Z" fill={cheveux} />
      {voile && <path d="M70 200Q56 40 150 40Q244 40 230 200Q226 96 150 84Q74 96 70 200Z" fill={voile} />}
      {bandeau && <path d="M81 118Q150 86 219 118L218 134Q150 102 82 134Z" fill={bandeau} />}
      {turban && (
        <>
          <path d="M76 116Q72 38 150 36Q228 38 224 116Q150 78 76 116Z" fill={turban} />
          <path d="M84 90Q150 48 216 90" fill="none" stroke="#14305f" strokeOpacity=".25" strokeWidth="6" />
        </>
      )}
      {coiffe === "couronne" && (
        <path d="M98 88L92 40L122 62L150 30L178 62L208 40L202 88Q150 72 98 88Z" fill="#ffc629" stroke="#d9961a" strokeWidth="4" strokeLinejoin="round" />
      )}
      {coiffe === "casque" && (
        <>
          <path d="M74 128Q70 42 150 38Q230 42 226 128L208 122Q150 92 92 122Z" fill="#b9c1cf" />
          <path d="M80 112Q150 74 220 112" fill="none" stroke="#7a859a" strokeWidth="7" />
          <path d="M142 28h16v62h-16z" fill="#d23a22" />
        </>
      )}
      {coiffe === "nemes" && (
        <>
          <path d="M72 134Q72 44 150 42Q228 44 228 134Q150 78 72 134Z" fill="#ffc629" />
          <path d="M96 70Q92 86 88 108M122 52Q118 70 116 92M178 52Q182 70 184 92M204 70Q208 86 212 108" fill="none" stroke="#35659b" strokeWidth="8" />
          <path d="M150 40q12 14 0 40q-12-26 0-40z" fill="#d23a22" />
        </>
      )}
      {coiffe === "laurier" && (
        <g fill="#4f8a3a">
          {[-1, 1].flatMap((cote) => [[62, 118, 62], [54, 98, 48], [40, 80, 32], [22, 68, 16]].map(([x, y, angle]) => (
            <ellipse key={`${cote}${x}`} cx={150 + cote * x} cy={y} rx="7" ry="15" transform={`rotate(${cote * (angle - 90)} ${150 + cote * x} ${y})`} />
          )))}
        </g>
      )}
    </svg>
  );
}
