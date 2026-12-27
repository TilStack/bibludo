import Image from "next/image";

/** Largeur et hauteur de chaque fichier de `public/mascotte/`. */
const POSES = {
  saluer: [473, 560],
  reflechir: [217, 330],
  joie: [233, 327],
  encourager: [238, 328],
  montrer: [248, 329],
  dormir: [311, 235],
} as const;

export type Pose = keyof typeof POSES;

/** L'agneau de Bibludo. Il accompagne un texte qui dit déjà tout : les lecteurs d'écran l'ignorent. */
export function Mascotte({ pose, className = "" }: { pose: Pose; className?: string }) {
  const [largeur, hauteur] = POSES[pose];
  return (
    <Image
      key={pose} src={`/mascotte/${pose}.webp`} alt="" width={largeur} height={hauteur}
      className={`mascotte ${className}`} unoptimized loading="eager" draggable={false}
    />
  );
}
