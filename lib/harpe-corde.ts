import { aTenir, attendue, cachee, CORDES_SOUFFLE, type Epreuve, lueur } from "./harpe.ts";

/** La grande harpe à toucher, dessinée en 2D sur un canevas. */

export const COULEURS = ["#ff6b52", "#ffc629", "#5fd08a", "#4cc6e8", "#c99bff", "#ff9ecb", "#ffe9b8"];
const OR = "#ffd04a";

export interface Instrument {
  peindre(epreuve: Epreuve | null, cordes: number, t: number, dt: number): void;
  vibrer(corde: number, force?: number): void;
  /** Un cercle de lumière sur une corde : à la hauteur du rond, ou au milieu. */
  eclater(corde: number, cordes: number, couleur: string, force: number, milieu?: boolean): void;
  /** La corde la plus proche d'un point, donné en part de la largeur. */
  corde(x: number, cordes: number): number;
  /** Place du doigt entre la première et la dernière corde, de 0 à 1. */
  glissement(x: number): number;
  vider(): void;
}

export function monterHarpe(toile: HTMLCanvasElement, calme: boolean): Instrument {
  const x = toile.getContext("2d")!;
  let [l, h] = [1, 1];
  let vibrations: number[] = [];
  let eclats: { X: number; Y: number; couleur: string; force: number; age: number }[] = [];

  const mesurer = () => {
    const d = Math.min(devicePixelRatio, 2);
    [l, h] = [Math.max(1, toile.clientWidth), Math.max(1, toile.clientHeight)];
    if (toile.width !== Math.round(l * d) || toile.height !== Math.round(h * d)) [toile.width, toile.height] = [Math.round(l * d), Math.round(h * d)];
    x.setTransform(toile.width / l, 0, 0, toile.height / h, 0, 0);
  };
  const marge = () => Math.min(46, l * 0.1) + 6;
  const place = (i: number, n: number) => marge() + ((i + 0.5) / n) * (l - 2 * marge());
  const haut = () => Math.max(26, h * 0.075);
  const bas = () => h - Math.max(34, h * 0.12);
  const rond = () => bas() - Math.max(40, h * 0.13);
  const rayon = (n: number) => Math.min(24, l * 0.055, (0.4 * (l - 2 * marge())) / n);

  const arc = (cote: (v: number) => number, premier: boolean) => {
    x[premier ? "moveTo" : "lineTo"](cote(26), haut() * 0.7);
    x.quadraticCurveTo(cote(4), h * 0.5, cote(24), h - (h - bas()) * 0.6);
  };
  function fond() {
    x.clearRect(0, 0, l, h);
    x.lineCap = x.lineJoin = "round";
    x.fillStyle = "rgba(24,20,66,.86)";
    x.beginPath();
    x.moveTo(26, haut());
    x.quadraticCurveTo(4, h * 0.5, 24, bas());
    x.lineTo(l - 24, bas());
    x.quadraticCurveTo(l - 4, h * 0.5, l - 26, haut());
    x.fill();
  }
  function bois(n: number) {
    for (const [couleur, epaisseur] of [["#8f5218", 22], ["#d58c30", 15], ["#f0b14e", 5]] as const) {
      x.strokeStyle = couleur;
      x.lineWidth = epaisseur;
      for (const cote of [(v: number) => v, (v: number) => l - v]) {
        x.beginPath();
        arc(cote, true);
        x.stroke();
      }
    }
    for (const [y, e] of [[haut() * 0.3, haut() * 0.75], [bas(), h - bas() - 3]]) {
      x.fillStyle = "#c67d28";
      x.beginPath();
      x.roundRect(8, y, l - 16, e, Math.min(14, e / 2));
      x.fill();
      x.fillStyle = "#efb350";
      x.beginPath();
      x.roundRect(14, y + 4, l - 28, e * 0.3, 5);
      x.fill();
    }
    x.fillStyle = "#ffe08a";
    for (let i = 0; i < n; i++) for (const y of [haut() * 0.68, h - (h - bas()) * 0.42]) {
      x.beginPath();
      x.arc(place(i, n), y, Math.min(6, l / n / 6), 0, 7);
      x.fill();
    }
  }
  function tendre(n: number, t: number, dt: number, couleur: (i: number) => string, epaisseur: number, onde?: (i: number) => ((v: number) => number) | null) {
    for (let i = 0; i < n; i++) {
      const force = (vibrations[i] = (vibrations[i] ?? 0) * Math.exp(-dt * 3.2));
      const forme = onde?.(i);
      x.strokeStyle = x.shadowColor = couleur(i);
      x.lineWidth = epaisseur + force * 3;
      x.shadowBlur = force > 0.05 ? 16 * force : 0;
      x.beginPath();
      for (let j = 0; j <= 48; j++) {
        const v = j / 48;
        const d = Math.sin(v * Math.PI) * (forme ? forme(v) : calme ? 0 : force * 6 * Math.sin(t * 70 + v * 9));
        x[j ? "lineTo" : "moveTo"](place(i, n) + d, haut() + (bas() - haut()) * v);
      }
      x.stroke();
      x.shadowBlur = 0;
    }
  }
  function lumiere(X: number, Y: number, r: number, couleur: string) {
    const halo = x.createRadialGradient(X, Y, 0, X, Y, r * 2.1);
    halo.addColorStop(0, couleur);
    halo.addColorStop(0.4, `${couleur}88`);
    halo.addColorStop(1, `${couleur}00`);
    for (const [rayonDisque, teinte] of [[r * 2.1, halo], [r, couleur], [r * 0.55, "#fff"]] as const) {
      x.fillStyle = teinte;
      x.beginPath();
      x.arc(X, Y, rayonDisque, 0, 7);
      x.fill();
    }
  }

  return {
    vibrer(corde, force = 1) {
      vibrations[corde] = force;
    },
    eclater(corde, cordes, couleur, force, milieu = false) {
      eclats.push({ X: place(corde, cordes), Y: milieu ? h / 2 : rond(), couleur, force, age: 0 });
    },
    corde: (part, cordes) => Math.max(0, Math.min(cordes - 1, Math.floor(((part * l - marge()) / (l - 2 * marge())) * cordes))),
    glissement(part) {
      const [de, a] = [place(0, CORDES_SOUFFLE), place(CORDES_SOUFFLE - 1, CORDES_SOUFFLE)];
      return Math.max(0, Math.min(1, (part * l - de) / (a - de)));
    },
    vider() {
      vibrations = [];
      eclats = [];
    },
    peindre(p, cordes, t, dt) {
      mesurer();
      fond();
      const n = p?.genre === "souffle" ? CORDES_SOUFFLE : cordes;
      const milieu = (haut() + bas()) / 2;
      if (p?.genre === "accord") {
        const active = p.fini ? -1 : p.aFaire[p.rang];
        const onde = (ecart: number) => (v: number) => Math.sin(v * Math.PI * (6 + ecart / 45) + 0.4) * Math.min(18, l * 0.04);
        if (active >= 0) {
          x.fillStyle = "rgba(255,255,255,.12)";
          x.fillRect(place(active, n) - (l / n) * 0.36, haut(), (l / n) * 0.72, bas() - haut());
        }
        const reste = p.aFaire.slice(p.rang + 1);
        tendre(n, t, dt, (i) => (reste.includes(i) ? "#8f8bb5" : COULEURS[i]), 4, (i) => (i === active ? onde(p.ecarts[p.rang]) : null));
        if (active >= 0) {
          // Le modèle en pointillé : juste, la corde le recouvre.
          x.strokeStyle = OR;
          x.lineWidth = 3;
          x.setLineDash([3, 9]);
          x.beginPath();
          for (let j = 0; j <= 60; j++) x[j ? "lineTo" : "moveTo"](place(active, n) + Math.sin((j / 60) * Math.PI) * onde(0)(j / 60), haut() + ((bas() - haut()) * j) / 60);
          x.stroke();
          x.setLineDash([]);
          if (p.r.relache || p.r.promenade) {
            // La corde ou la note bouge : l'anneau se remplit tant que les deux se suivent.
            const Xa = place(active, n);
            x.lineWidth = 6;
            x.strokeStyle = "rgba(255,255,255,.3)";
            x.beginPath();
            x.arc(Xa, milieu, 26, 0, 7);
            x.stroke();
            x.strokeStyle = OR;
            x.beginPath();
            x.arc(Xa, milieu, 26, -Math.PI / 2, -Math.PI / 2 + Math.min(1, p.juste / aTenir(p)) * Math.PI * 2);
            x.stroke();
          }
          if (p.r.fleche && p.juste === 0) {
            const X = place(active, n) + (active === n - 1 ? -1 : 1) * Math.min(52, l * 0.125);
            const s = p.ecarts[p.rang] < 0 ? -1 : 1;
            const Y = milieu + (calme ? 0 : Math.sin(t * 5) * 4 * s);
            x.strokeStyle = "#fff";
            x.lineWidth = 6;
            x.beginPath();
            x.moveTo(X, Y - s * 16);
            x.lineTo(X, Y + s * 16);
            x.moveTo(X - 11, Y + s * 5);
            x.lineTo(X, Y + s * 16);
            x.lineTo(X + 11, Y + s * 5);
            x.stroke();
          }
        }
      } else if (p?.genre === "souffle") {
        tendre(n, t, dt, () => "#ffe9b8", 2.5);
        const X = (v: number) => place(0, n) + v * (place(n - 1, n) - place(0, n));
        const Y = (v: number) => haut() + (bas() - haut()) * (0.6 - 0.24 * Math.sin(v * Math.PI));
        x.strokeStyle = "rgba(127,208,220,.55)";
        x.lineWidth = 6;
        x.setLineDash([2, 14]);
        x.beginPath();
        for (let i = 0; i <= 30; i++) x[i ? "lineTo" : "moveTo"](X(i / 30), Y(i / 30));
        x.stroke();
        x.setLineDash([]);
        const v = lueur(p);
        const r = Math.min(34, l * 0.075) * (0.85 + v * 0.35);
        if (!cachee(p)) lumiere(X(v), Y(v), r, p.tenu ? OR : "#7fd0dc");
        if (p.main !== null) {
          x.strokeStyle = p.tenu ? "#fff" : "#ff8a70";
          x.lineWidth = 5;
          x.beginPath();
          x.arc(X(p.main), Y(p.main), r + 10, 0, 7);
          x.stroke();
        }
      } else {
        // Pendant l'écoute, les cordes que David ne joue pas s'effacent un peu.
        x.globalAlpha = p?.genre === "melodie" && p.phase === "ecoute" ? 0.5 : 1;
        tendre(n, t, dt, (i) => COULEURS[i], p?.genre === "melodie" ? 5 : 3.5);
        x.globalAlpha = 1;
        if (p?.genre === "melodie" && p.aide && p.phase === "joue" && !p.fini) {
          const X = place(attendue(p), n);
          x.fillStyle = "rgba(255,255,255,.16)";
          x.fillRect(X - (l / n) * 0.36, haut(), (l / n) * 0.72, bas() - haut());
          lumiere(X, milieu, rayon(n) * (calme ? 1 : 1 + 0.12 * Math.sin(t * 6)), COULEURS[attendue(p)]);
        }
        if (p?.genre === "lumieres") {
          const r = rayon(n);
          for (let i = 0; i < n; i++) {
            x.strokeStyle = COULEURS[i];
            x.lineWidth = 4;
            x.fillStyle = "rgba(255,255,255,.14)";
            x.beginPath();
            x.arc(place(i, n), rond(), r * 1.2, 0, 7);
            x.fill();
            x.stroke();
          }
          for (const note of p.notes) {
            const v = 1 - (note.temps - p.horloge) / p.r.chute;
            const Y = haut() + (rond() - haut()) * v;
            if (v < 0 || note.etat === "touchee" || Y > bas()) continue;
            const eclat = p.r.eteintes ? Math.max(0, Math.min(1, (0.62 - v) * 5)) : 1;
            if (eclat === 0) continue;
            x.globalAlpha = note.etat === "ratee" ? 0.25 : Math.min(eclat, v * 6);
            lumiere(place(note.corde, n), Y, r * 0.8, COULEURS[note.corde]);
            x.globalAlpha = 1;
          }
        }
      }
      eclats = eclats.filter((e) => (e.age += dt * 2.4) < 1);
      for (const { X, Y, couleur, force, age } of eclats) {
        x.globalAlpha = 1 - age;
        x.strokeStyle = couleur;
        x.lineWidth = 5 * (1 - age) + 1;
        x.beginPath();
        x.arc(X, Y, (18 + 44 * age) * force, 0, 7);
        x.stroke();
        x.fillStyle = "#fff";
        if (!calme) for (let i = 0; i < 8; i++) {
          const [a, d] = [i * 0.785 + 0.4, (24 + 50 * age) * force];
          x.beginPath();
          x.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d, 3, 0, 7);
          x.fill();
        }
        x.globalAlpha = 1;
      }
      bois(n);
    },
  };
}
