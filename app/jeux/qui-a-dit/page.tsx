import type { Metadata } from "next";
import { QuiADit } from "@/components/QuiADit";

export const metadata: Metadata = {
  title: "Qui a dit ça ?",
  description: "Dix paroles de la Bible, quatre personnages à chaque fois : retrouve qui a parlé.",
};

export default function Page() {
  return <QuiADit />;
}
