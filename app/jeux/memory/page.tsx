import type { Metadata } from "next";
import { Memory } from "@/components/Memory";

export const metadata: Metadata = {
  title: "Memory de l'arche",
  description: "Retrouve les animaux deux par deux et fais-les monter dans l'arche de Noé.",
};

export default function Page() {
  return <Memory />;
}
