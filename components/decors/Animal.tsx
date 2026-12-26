import type { NomAnimal } from "@/lib/memory";

const NOIR = "#24140d";

interface Forme { x: number; y: number; r: number; c: string; /** Rayon vertical, si l'ovale n'est pas un cercle. */ h?: number }
const Rond = ({ x, y, r, c, h = r }: Forme) => <ellipse cx={x} cy={y} rx={r} ry={h} fill={c} />;

/** Deux ronds placés de part et d'autre de l'axe : yeux, oreilles, joues. */
const Paire = ({ x, e, ...forme }: Forme & { /** Écart entre l'axe et chaque rond. */ e: number }) => (
  <><Rond {...forme} x={x - e} /><Rond {...forme} x={x + e} /></>
);
const Yeux = ({ y, e = 11, r = 4.5 }: { y: number; e?: number; r?: number }) => <Paire x={50} e={e} y={y} r={r} c={NOIR} />;

const Trait = ({ d, c = NOIR, l = 4 }: { d: string; c?: string; l?: number }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={l} strokeLinecap="round" strokeLinejoin="round" />
);

const DESSINS: Record<NomAnimal, React.ReactNode> = {
  Lion: (
    <>
      <Rond x={50} y={50} r={44} c="#b9651b" />
      <Paire x={50} e={26} y={24} r={10} c="#e79a35" />
      <Rond x={50} y={54} r={30} c="#f4b84f" />
      <Yeux y={48} />
      <path d="M43 58h14l-7 8z" fill={NOIR} />
      <Trait d="M50 66v5M40 74q5 4 10-3q5 7 10 3" l={3.5} />
    </>
  ),
  Éléphant: (
    <>
      <Paire x={50} e={31} y={44} r={18} h={25} c="#6f8197" />
      <Rond x={50} y={44} r={29} h={31} c="#93a6bb" />
      <Trait d="M50 54v24q0 13 14 10" c="#93a6bb" l={15} />
      <Yeux y={41} e={12} />
      <Trait d="M34 66l-5 12M66 66l3 6" c="#fff" l={6} />
    </>
  ),
  Girafe: (
    <>
      <Trait d="M39 24V9M61 24V9" c="#8a4f1d" l={6} />
      <Paire x={50} e={11} y={9} r={6} c="#8a4f1d" />
      <Paire x={50} e={30} y={34} r={13} h={7} c="#e0a02e" />
      <Rond x={50} y={46} r={27} h={29} c="#f6c445" />
      <Rond x={50} y={76} r={23} h={18} c="#fbe3a6" />
      <Rond x={34} y={30} r={6} c="#b8702a" />
      <Rond x={63} y={28} r={7} c="#b8702a" />
      <Yeux y={46} e={12} />
      <Yeux y={73} e={7} r={3} />
      <Trait d="M43 84q7 4 14 0" l={3.5} />
    </>
  ),
  Mouton: (
    <>
      <Rond x={50} y={22} r={19} c="#fff" />
      <Paire x={50} e={22} y={30} r={19} c="#fff" />
      <Paire x={50} e={32} y={50} r={19} c="#fff" />
      <Paire x={50} e={22} y={72} r={19} c="#fff" />
      <Rond x={50} y={50} r={30} c="#fff" />
      <Paire x={50} e={28} y={50} r={12} h={7} c="#4b3b52" />
      <Rond x={50} y={58} r={22} h={27} c="#4b3b52" />
      <Paire x={50} e={9} y={52} r={6} c="#fff" />
      <Yeux y={53} e={9} r={3} />
    </>
  ),
  Colombe: (
    <>
      <path d="M8 56Q30 60 40 40Q46 24 64 26Q80 28 80 42L94 47L80 53Q74 82 44 82Q18 80 8 56Z" fill="#fff" />
      <path d="M38 52Q24 20 44 6Q66 26 60 56Z" fill="#c9dbe8" />
      <path d="M80 42L94 47L80 53Z" fill="#f09a2c" />
      <Rond x={70} y={40} r={4} c={NOIR} />
      <Trait d="M88 48q8 6 5 18" c="#3d8a4a" />
      <Rond x={88} y={62} r={7} h={4} c="#4fa65d" />
    </>
  ),
  Tortue: (
    <>
      <Paire x={46} e={22} y={78} r={12} h={9} c="#5c9a4d" />
      <Rond x={84} y={54} r={14} h={13} c="#7dbb69" />
      <path d="M8 72Q10 26 46 26Q80 26 80 72Z" fill="#2f7a4b" />
      <path d="M8 66h72v9H8z" fill="#c9a24a" />
      <Trait d="M46 28v36M28 34l8 14h20l8-13M36 48l-12 16M56 48l10 16" c="#7dbb69" />
      <Rond x={87} y={51} r={3.5} c={NOIR} />
      <Trait d="M86 61q5 1 8-3" l={3} />
    </>
  ),
  Singe: (
    <>
      <Paire x={50} e={34} y={48} r={14} c="#a5683c" />
      <Paire x={50} e={34} y={48} r={8} c="#f0c79c" />
      <Rond x={50} y={48} r={35} h={37} c="#7a4526" />
      <Paire x={50} e={12} y={44} r={15} c="#f0c79c" />
      <Rond x={50} y={65} r={24} h={17} c="#f0c79c" />
      <Yeux y={45} />
      <Yeux y={58} e={4} r={2} />
      <Trait d="M39 68q11 10 22 0" />
    </>
  ),
  Hibou: (
    <>
      <path d="M18 14Q34 22 50 20Q66 22 82 14Q88 34 84 60Q78 92 50 92Q22 92 16 60Q12 34 18 14Z" fill="#7a5aa0" />
      <Rond x={50} y={72} r={21} h={18} c="#d9c6f0" />
      <Paire x={50} e={16} y={42} r={17} c="#fff" />
      <Yeux y={43} e={14} r={8} />
      <path d="M43 52h14l-7 12z" fill="#f6a62c" />
      <Trait d="M40 72l4 4 4-4M52 72l4 4 4-4M46 81l4 4 4-4" c="#7a5aa0" l={3} />
    </>
  ),
  Corbeau: (
    <>
      <Trait d="M44 78v14M58 78v14" c="#e08a24" />
      <path d="M92 60Q78 88 48 82Q24 76 24 48Q22 22 42 20Q60 20 62 38Q66 56 92 60Z" fill="#2b2f45" />
      <path d="M26 30L4 40L26 46Z" fill="#e08a24" />
      <path d="M46 48Q66 50 82 64Q64 78 50 70Q42 62 46 48Z" fill="#4a5276" />
      <Rond x={38} y={34} r={6} c="#fff" />
      <Rond x={37} y={35} r={3} c={NOIR} />
    </>
  ),
  Ours: (
    <>
      <Paire x={50} e={28} y={24} r={14} c="#6b4430" />
      <Paire x={50} e={28} y={24} r={7} c="#c89b78" />
      <Rond x={50} y={54} r={38} h={36} c="#6b4430" />
      <Rond x={50} y={66} r={20} h={16} c="#e6c7a6" />
      <Yeux y={46} e={15} />
      <Rond x={50} y={59} r={7} h={5} c={NOIR} />
      <Trait d="M50 64v5M42 72q4 3 8-3q4 6 8 3" l={3} />
    </>
  ),
  Lapin: (
    <>
      <Paire x={50} e={15} y={27} r={11} h={24} c="#e9dff0" />
      <Paire x={50} e={15} y={28} r={5} h={16} c="#f2a3b3" />
      <Rond x={50} y={64} r={31} h={28} c="#e9dff0" />
      <Yeux y={59} e={13} />
      <path d="M44 67h12l-6 7z" fill="#e0708a" />
      <path d="M44 78h12v9H44z" fill="#fff" stroke={NOIR} strokeWidth="2" />
      <Trait d="M50 78v9M22 70l-12-2M22 77l-11 4M78 70l12-2M78 77l11 4" l={2.5} />
    </>
  ),
  Renard: (
    <>
      <path d="M12 10L42 28L16 50ZM88 10L58 28L84 50Z" fill="#c9501f" />
      <path d="M18 19L34 29L20 40ZM82 19L66 29L80 40Z" fill="#3a2433" />
      <path d="M12 46Q26 22 50 24Q74 22 88 46Q80 74 50 92Q20 74 12 46Z" fill="#ec7a2e" />
      <path d="M12 46Q38 50 50 78Q62 50 88 46Q80 74 50 92Q20 74 12 46Z" fill="#fff" />
      <Yeux y={48} e={16} />
      <Rond x={50} y={82} r={7} h={5.5} c={NOIR} />
    </>
  ),
};

export function Animal({ nom }: { nom: NomAnimal }) {
  return <svg viewBox="0 0 100 100" aria-hidden="true">{DESSINS[nom]}</svg>;
}

/** Le livre et le pion du logo, au dos des cartes. */
export function DosCarte() {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M46 86V46Q34 32 10 32V70Q34 70 46 86Z" fill="#fff" />
      <path d="M54 86V46Q66 32 90 32V70Q66 70 54 86Z" fill="#7fd0dc" />
      <Rond x={50} y={22} r={13} c="#ffc629" />
    </svg>
  );
}
