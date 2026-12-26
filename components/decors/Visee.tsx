import {
  ARBRE, BARQUE, basRideau, BOUCLIER, boutCheveu, CHEVEU, type Epreuve, FENETRE, FRONT, hautFenetre, type IdScene, LAC, MAIN, placeBouclier, placeFleche, placeGarcon,
  placePoisson, type Point, POISSON, ROCHER, sens, SOL, taille, type Visee,
} from "@/lib/visee";
import type { Niveau } from "@/lib/quiz";

/** Toutes les scènes sont dessinées dans une boîte de 800 × 520. */
const Prairie = ({ ciel = "#cdebf3" }: { ciel?: string }) => (
  <>
    <path d="M0 0H800V520H0Z" fill={ciel} />
    <circle cx="400" cy="74" r="36" fill="#ffc629" />
    <path d="M0 300Q120 130 300 260T560 210T800 250V520H0Z" fill="#a9d3a0" />
    <path d="M0 380Q200 300 420 370T800 350V520H0Z" fill="#7cb878" />
    <path d="M0 450H800V520H0Z" fill="#e3bd7c" />
    <path d="M0 450H800" stroke="#c4975a" strokeWidth="6" />
    <g fill="#8a94a6"><ellipse cx="250" cy="462" rx="20" ry="9" /><ellipse cx="420" cy="478" rx="28" ry="11" /><ellipse cx="330" cy="500" rx="14" ry="6" /></g>
  </>
);

const Rivage = () => (
  <>
    <path d="M0 0H800V520H0Z" fill="#fde7c4" />
    <circle cx="690" cy="90" r="38" fill="#ffc629" />
    <path d="M220 400Q340 300 470 350T700 320T800 350V410H220Z" fill="#b9a7c9" />
    <path d={`M200 ${LAC.y}q25-10 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0 50 0V520H200Z`} fill="#2f8fb8" />
    <path d="M200 470q150-16 300 0t300-4V520H200Z" fill="#24779d" />
    <path d="M0 450H190Q230 455 262 520H0Z" fill="#e3bd7c" />
    <path d="M0 450H190Q230 455 262 520" fill="none" stroke="#c4975a" strokeWidth="6" />
  </>
);

const Chambre = ({ niveau, rideau }: { niveau: Niveau; rideau: number }) => {
  const haut = hautFenetre(niveau);
  return (
    <>
      <path d="M0 0H800V520H0Z" fill="#bfe6f2" />
      <circle cx="752" cy="190" r="30" fill="#ffc629" />
      <path d="M690 260Q740 220 800 250V520H690Z" fill="#a9d3a0" />
      <path d="M0 0H640V520H0Z" fill="#f3dcb2" />
      <path d="M0 0H800V24H0Z" fill="#8a4f1d" />
      <path d="M0 450H640V520H0Z" fill="#c98f58" />
      <path d="M0 450H640" stroke="#8a4f1d" strokeWidth="6" />
      <path d={`M${FENETRE.x} 24h54V${haut}h-54zM${FENETRE.x} ${FENETRE.bas}h54V520h-54z`} fill="#c9a063" stroke="#8a6a3a" strokeWidth="4" />
      <path d={`M${FENETRE.x - 10} ${haut}h74M${FENETRE.x - 10} ${FENETRE.bas}h74`} stroke="#6b3d1a" strokeWidth="9" strokeLinecap="round" />
      {/* Élisée, malade, sur son lit. */}
      <path d="M330 396h200v54h-14v-24H344v24h-14z" fill="#6b3d1a" />
      <path d="M340 398q0-20 22-20h30v20z" fill="#fff" />
      <circle cx="378" cy="362" r="22" fill="#a86f48" />
      <path d="M358 366q2 34 24 34t20-30q-12 8-22 6t-22-10z" fill="#f4f1ea" />
      <path d="M356 360q0-24 22-24t22 20z" fill="#f4f1ea" />
      <circle cx="388" cy="360" r="3" fill="#24140d" />
      <path d="M392 398q40-26 128-12v12z" fill="#3f6fb0" />
      {/* Le rideau */}
      <path d={`M${FENETRE.x - 22} ${FENETRE.haut - 14}h40`} stroke="#6b3d1a" strokeWidth="7" strokeLinecap="round" />
      <path d={`M${FENETRE.x - 16} ${FENETRE.haut - 12}h26V${Math.round(rideau)}q-6 7-13 0t-13 0z`} fill="#b5301c" />
    </>
  );
};

const TIREURS: Record<IdScene, { habit: string; ceinture: string; cheveux: string; bandeau: string; peau: string; barbe: boolean }> = {
  jonathan: { habit: "#3f6fb0", ceinture: "#ffc629", cheveux: "#24140d", bandeau: "#ffc629", peau: "#8a5535", barbe: true },
  fenetre: { habit: "#7a3d8f", ceinture: "#ffc629", cheveux: "#24140d", bandeau: "#ffc629", peau: "#a86f48", barbe: true },
  hamecon: { habit: "#4a7d5c", ceinture: "#6b3d1f", cheveux: "#5a4636", bandeau: "#e8d9b8", peau: "#a86f48", barbe: true },
  cheveu: { habit: "#a34a2a", ceinture: "#3a2010", cheveux: "#3a2010", bandeau: "#4a7d5c", peau: "#8a5535", barbe: true },
  goliath: { habit: "#d98c3a", ceinture: "#6b3d1f", cheveux: "#24140d", bandeau: "#d23a22", peau: "#8a5535", barbe: false },
};

const Pierre = ({ x, y }: Point) => <circle cx={x} cy={y} r="9" fill="#5b6b86" stroke="#14305f" strokeWidth="3" />;

/** La pointe est à l'origine, tournée vers la droite. */
const Fleche = ({ x, y, angle }: Point & { angle: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <path d="M-62 0H-6" stroke="#6b3d1a" strokeWidth="5" />
    <path d="M0 0l-15-7v14z" fill="#14305f" />
    <path d="M-62 0l-10-8h13l9 8-9 8h-13z" fill="#d23a22" />
  </g>
);

const Hamecon = ({ x, y }: Point) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke="#14305f" strokeWidth="4" strokeLinecap="round">
    <circle cy="-11" r="3" /><path d="M0-8V5q0 9-8 9t-8-9l5 4" />
  </g>
);

export const Projectile = ({ scene, x, y, angle }: Point & { scene: IdScene; angle: number }) => {
  if (scene === "jonathan" || scene === "fenetre") return <Fleche x={x} y={y} angle={angle} />;
  if (scene !== "hamecon") return <Pierre x={x} y={y} />;
  return (
    <>
      <path d={`M${MAIN.x} ${MAIN.y}Q${(MAIN.x + x) / 2} ${Math.max(MAIN.y, y) - 20} ${x} ${y - 11}`} fill="none" stroke="#14305f" strokeWidth="2" />
      <Hamecon x={x} y={y} />
    </>
  );
};

/** Celui qui tire, et son arme tendue selon l'angle et la force. */
export function Tireur({ scene, visee: { angle, force }, charge }: { scene: IdScene; visee: Visee; charge: boolean }) {
  const { habit, ceinture, cheveux, bandeau, peau, barbe } = TIREURS[scene];
  const arc = scene === "jonathan" || scene === "fenetre";
  const tension = charge || !arc ? 18 + force * 0.32 : 0;
  const radians = (angle * Math.PI) / 180;
  const x = Math.round(MAIN.x - tension * Math.cos(radians));
  const y = Math.round(MAIN.y + tension * Math.sin(radians));
  return (
    <g>
      <path d="M92 452l10-54h26l12 54h-14l-10-32-10 32z" fill={peau} />
      <path d="M88 420l12-72h32l14 72z" fill={habit} />
      <path d="M94 394h48v9H94z" fill={ceinture} />
      <circle cx="116" cy="326" r="25" fill={peau} />
      {barbe && <path d="M97 334q4 25 22 25t22-24q-9 6-15 3-14 4-29-4z" fill={cheveux} />}
      <path d="M90 322q0-30 27-30t25 28l-52 2z" fill={cheveux} />
      <path d="M90 316q26-7 52-1v8q-26-6-52 2z" fill={bandeau} />
      <circle cx="129" cy="331" r="3.5" fill="#24140d" />
      <path d="M124 341q6 4 10-1" fill="none" stroke={barbe ? "#e9c9a8" : "#24140d"} strokeWidth="3" strokeLinecap="round" />
      <path d={`M128 362L${MAIN.x} ${MAIN.y}`} stroke={peau} strokeWidth="12" strokeLinecap="round" />
      {arc ? (
        <g transform={`translate(${MAIN.x} ${MAIN.y}) rotate(${-angle})`}>
          <path d="M-8-56Q26 0-8 56" fill="none" stroke="#6b3d1a" strokeWidth="7" strokeLinecap="round" />
          <path d={`M-8-56L${-8 - tension} 0L-8 56`} fill="none" stroke="#f4f1ea" strokeWidth="2.5" />
          {charge && <Fleche x={62 - tension} y={0} angle={0} />}
        </g>
      ) : (
        <>
          <path d={`M${MAIN.x} ${MAIN.y}L${x} ${y}`} stroke={scene === "hamecon" ? "#14305f" : "#5a2f14"} strokeWidth={scene === "hamecon" ? 2.5 : 4} strokeLinecap="round" />
          {charge && (scene === "hamecon" ? <Hamecon x={x} y={y + 8} /> : <Pierre x={x} y={y} />)}
        </>
      )}
    </g>
  );
}

const Goliath = ({ tombe }: { tombe: boolean }) => (
  <g className="visee-goliath" data-tombe={tombe || undefined}>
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
  </g>
);

const Bouclier = ({ y }: { y: number }) => (
  <g transform={`translate(${BOUCLIER.x} ${y})`}>
    <circle r="48" fill="#8a4f1d" /><circle r="37" fill="#c4452f" /><circle r="14" fill="#ffd04a" />
  </g>
);

/** Le garçon qui court ramasser les flèches, ses pieds au sol. */
const Garcon = ({ x, vers }: { x: number; vers: number }) => (
  <g transform={`translate(${x} ${SOL}) scale(${vers} 1)`}>
    <path d="M-4-40L-22-14l-14 6M4-40L18-20l2 20" fill="none" stroke="#a86f48" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-15-34l6-40h20l8 40z" fill="#ffd04a" />
    <path d="M6-66l18 12M-4-66l-16 14" stroke="#a86f48" strokeWidth="8" strokeLinecap="round" />
    <circle cx="4" cy="-90" r="18" fill="#a86f48" />
    <path d="M-15-92q0-20 19-20t18 16q-18-4-24 8z" fill="#3a2010" />
    <circle cx="13" cy="-88" r="2.8" fill="#24140d" />
  </g>
);

const Rocher = () => (
  <g>
    <circle cx={ROCHER.x + 20} cy={ROCHER.y - 6} r="20" fill="#8a5535" />
    <path d={`M${ROCHER.x} ${ROCHER.y - 8}q0-24 21-24t20 22z`} fill="#24140d" />
    <circle cx={ROCHER.x + 11} cy={ROCHER.y - 3} r="3" fill="#24140d" />
    <path d={`M${ROCHER.x - 50} ${SOL + 6}l10-70 26-46 42 4 34 40 10 72z`} fill="#8a94a6" />
    <path d={`M${ROCHER.x - 14} ${ROCHER.y + 10}l12 50-22 66M${ROCHER.x + 28} ${ROCHER.y + 14}l-6 44`} fill="none" stroke="#6b7588" strokeWidth="5" />
  </g>
);

const Barque = () => (
  <g>
    <path d={`M${BARQUE.x} ${BARQUE.mat}V${BARQUE.y}`} stroke="#5a3418" strokeWidth="8" strokeLinecap="round" />
    <path d={`M${BARQUE.x} ${BARQUE.mat + 14}q-62 40-56 104h56z`} fill="#fff" />
    <path d={`M${BARQUE.x - 78} ${BARQUE.y - 18}h156q-12 40-40 40h-76q-28 0-40-40z`} fill="#8b5a2b" />
    <path d={`M${BARQUE.x - 78} ${BARQUE.y - 18}h156l-4 11h-148z`} fill="#5a3418" />
  </g>
);

const PoissonPiece = ({ x, vers }: { x: number; vers: number }) => (
  <g transform={`translate(${x} ${POISSON.y}) scale(${vers} 1)`}>
    <path d="M-22 0l-28-18q8 18 0 36z" fill="#e0704a" />
    <path d="M-34 0Q-10-26 20-14 30-8 32 0 28 10 20 14-10 26-34 0z" fill="#ff9d7a" />
    <circle cx="16" cy="-5" r="3.5" fill="#24140d" />
    <circle cx="33" cy="2" r="8" fill="#ffd04a" stroke="#b8862e" strokeWidth="2.5" />
  </g>
);

const Arbre = ({ bout, balance }: { bout: Point; balance: number }) => (
  <g>
    <path d={`M${ARBRE.x - 16} 90h32l4 230q4 90 34 ${SOL - 316}h-108q30-40 34-${SOL - 316}z`} fill="#7a4a22" />
    <path d={`M${ARBRE.x - 4} 170q-6 90 2 200`} fill="none" stroke="#5a3418" strokeWidth="4" />
    <path d={`M${CHEVEU.x} ${CHEVEU.haut}Q${CHEVEU.x + 22 * balance} ${CHEVEU.haut + 78} ${bout.x} ${bout.y}`} fill="none" stroke="#24140d" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M572 92q-34-24-8-52 0-40 48-40H800V104q-22 14-44 0-24 16-50 0-26 16-50 0-24 14-46-4-26 8-38-8z" fill="#3f8a4d" />
    <path d="M610 40q16-16 32 0M690 66q16-16 32 0M744 34q14-14 28 0M640 84q12-12 24 0" fill="none" stroke="#7cb878" strokeWidth="6" strokeLinecap="round" />
  </g>
);

/** Quatre traits autour du bout du cheveu. */
const Viseur = ({ x, y, r, touche }: Point & { r: number; touche: boolean }) => (
  <path
    className="visee-cercle" data-touche={touche || undefined} data-viseur
    d={`M${x - r - 12} ${y}h12M${x + r} ${y}h12M${x} ${y - r - 12}v12M${x} ${y + r}v12`}
  />
);

const Cercle = ({ x, y, r, touche }: Point & { r: number; touche: boolean }) => (
  <circle className="visee-cercle" data-touche={touche || undefined} cx={x} cy={y} r={r} />
);

/** Le décor et la cible, à un moment du va-et-vient. */
export function Scene({ epreuve, balance, secondes, niveau, touche }: { epreuve: Epreuve; balance: number; secondes: number; niveau: Niveau; touche: boolean }) {
  const { scene } = epreuve;
  const rayon = taille(scene, niveau);
  const vers = sens(epreuve, secondes, niveau);
  if (scene === "jonathan") {
    return (
      <>
        <Prairie />
        <Rocher />
        <Garcon x={placeGarcon(balance)} vers={vers} />
        <ellipse className="visee-cercle" data-touche={touche || undefined} cx={placeFleche(balance)} cy={SOL + 6} rx={rayon} ry={Math.max(7, rayon * 0.35)} />
      </>
    );
  }
  if (scene === "fenetre") return <Chambre niveau={niveau} rideau={basRideau(balance)} />;
  if (scene === "hamecon") {
    const x = placePoisson(balance);
    return <><Rivage /><Barque /><PoissonPiece x={x} vers={vers} /><Cercle x={x} y={POISSON.y} r={rayon} touche={touche} /></>;
  }
  if (scene === "cheveu") {
    const bout = boutCheveu(balance);
    return <><Prairie ciel="#fde7c4" /><Arbre bout={bout} balance={balance} /><Viseur {...bout} r={rayon} touche={touche} /></>;
  }
  return (
    <>
      <Prairie />
      <Goliath tombe={touche} />
      {!touche && <Cercle {...FRONT} r={Math.round(rayon * 0.8)} touche={false} />}
      <Bouclier y={touche ? SOL + 20 : placeBouclier(balance)} />
    </>
  );
}
