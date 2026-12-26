"use client";

import { useEffect, useRef, useState } from "react";
import { useTextes } from "./Langue";

const DUREE = 500;

/** Score de la partie : il défile jusqu'à sa nouvelle valeur. */
export function Points({ valeur }: { valeur: number }) {
  const t = useTextes().partie;
  const [affiche, setAffiche] = useState(valeur);
  const depart = useRef(valeur);
  const boite = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const de = depart.current;
    if (de === valeur) return;
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calme) boite.current?.animate({ scale: [1, 1.15, 1] }, { duration: DUREE, easing: "ease-out" });
    const debut = performance.now();
    let image = requestAnimationFrame(function avancer(t) {
      const part = calme ? 1 : Math.min(1, Math.max(0, (t - debut) / DUREE));
      depart.current = Math.round(de + (valeur - de) * part);
      setAffiche(depart.current);
      if (part < 1) image = requestAnimationFrame(avancer);
    });
    return () => cancelAnimationFrame(image);
  }, [valeur]);

  return <div ref={boite} className="points">{t.pts(affiche)}</div>;
}
