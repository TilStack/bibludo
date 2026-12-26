import type { Metadata } from "next";
import { MotsMeles } from "@/components/MotsMeles";

export const metadata: Metadata = {
  title: "Mots mêlés",
  description: "Des mots de la Bible cachés dans une grille, à trouver grâce à des indices.",
};

export default function Page() {
  return <MotsMeles />;
}
