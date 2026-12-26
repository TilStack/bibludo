import type { Metadata } from "next";
import { QuiSuisJe } from "@/components/QuiSuisJe";

export const metadata: Metadata = {
  title: "Qui suis-je ?",
  description: "Cinq indices et huit noms pour deviner un personnage de la Bible.",
};

export default function Page() {
  return <QuiSuisJe />;
}
