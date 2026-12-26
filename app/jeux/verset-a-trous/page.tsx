import type { Metadata } from "next";
import { VersetATrous } from "@/components/VersetATrous";

export const metadata: Metadata = {
  title: "Verset à trous",
  description: "Remets les bons mots dans cinq versets de la Bible. Attention, des mots sont en trop.",
};

export default function Page() {
  return <VersetATrous />;
}
