import type { CSSProperties } from "react";
import { PIERRES } from "@/lib/jericho";

const TEINTES = ["#a8672f", "#b97a3f", "#9b5b28"];
const SOL = 272;

/** La muraille de Jéricho. La maison de Rahab, au cordon rouge, reste debout. */
export const Muraille = ({ titre, tours }: { titre: string; /** Tours réussis. */ tours: number }) => (
  <svg viewBox="0 0 1120 330" preserveAspectRatio="xMidYMax slice" role="img" aria-label={titre}>
    <circle cx="760" cy="70" r="34" fill="#ffc629" />
    <path d="M0 220Q200 120 420 190T860 160T1120 200V330H0Z" fill="#e9c78c" />
    <path d="M250 90h90v110h-90zM800 110h110v90h-110zM400 60h70v140h-70zM640 100h120v90h-120z" fill="#c98f4e" />
    <path d="M280 115h26v34h-26zM424 85h22v32h-22zM690 125h24v32h-24zM842 135h24v30h-24z" fill="#7a4a22" />
    <path d="M0 290h1120v40H0z" fill="#d9a862" />
    {PIERRES.map(({ x, y, teinte, tombe, angle }, i) => (
      <rect
        key={i} className="jericho-pierre" data-tombe={tours >= tombe || undefined} x={x} y={y} width="76" height="40" rx="7" fill={TEINTES[teinte]}
        style={{ "--dx": `${angle / 2}px`, "--dy": `${SOL - y + (angle + 35) / 3}px`, "--angle": `${angle}deg` } as CSSProperties}
      />
    ))}
    <path d="M508 92h104v200H508z" fill="#b9743a" />
    <path d="M500 76h120v22H500z" fill="#8a4f1d" />
    <path d="M538 128h44v52h-44z" fill="#4a2a12" />
    <path d="M560 172q-10 34 4 62t-4 52" fill="none" stroke="#d23a22" strokeWidth="8" strokeLinecap="round" />
  </svg>
);

export const Cor = () => (
  <svg width="92" height="60" viewBox="0 0 92 60" aria-hidden="true">
    <path className="jericho-corne" d="M6 44Q40 50 58 30Q68 18 70 4L90 14Q86 42 62 52Q38 62 8 52Z" />
    <path className="jericho-bagues" d="M70 4L90 14M28 47l2 9M44 41l6 11" />
  </svg>
);
