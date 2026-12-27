"use client";

import { useEffect, useState } from "react";

/** Le temps de lire la phrase, puis de l'oublier un peu. */
const DUREE = 7000;

interface Props {
  phrases: readonly string[];
  /** Rang de la première phrase. */
  depart?: number;
  className?: string;
}

/** La bulle de l'agneau : une nouvelle phrase toutes les quelques secondes. Comme lui, les lecteurs d'écran l'ignorent. */
export function Phrases({ phrases, depart = 0, className = "" }: Props) {
  const [rang, setRang] = useState(depart);

  useEffect(() => {
    const horloge = setInterval(() => {
      if (!document.hidden) setRang((r) => r + 1);
    }, DUREE);
    return () => clearInterval(horloge);
  }, []);

  const phrase = phrases[rang % phrases.length];
  return <div className={`paroles-agneau ${className}`} aria-hidden="true"><span key={phrase}>{phrase}</span></div>;
}
