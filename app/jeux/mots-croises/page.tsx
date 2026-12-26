import type { Metadata } from "next";
import { MotsCroises } from "@/components/MotsCroises";

export const metadata: Metadata = {
  title: "Mots croisés",
  description: "Neuf mots de la Bible à croiser, avec des indices malins. Une nouvelle grille à chaque partie.",
};

export default function Page() {
  return <MotsCroises />;
}
