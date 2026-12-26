import type { Metadata } from "next";
import { Catalogue } from "@/components/Catalogue";

export const metadata: Metadata = {
  title: "Tous les jeux",
  description: "Le catalogue des jeux bibliques de Bibludo : quiz, mots, réflexion et mémoire.",
};

export default function Page() {
  return <Catalogue />;
}
