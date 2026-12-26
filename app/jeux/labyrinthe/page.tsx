import type { Metadata } from "next";
import { Labyrinthe } from "@/components/Labyrinthe";

export const metadata: Metadata = {
  title: "Labyrinthe du désert",
  description: "Trouve trois cruches d'eau dans le désert, puis rejoins l'oasis par le chemin le plus court.",
};

export default function Page() {
  return <Labyrinthe />;
}
