import type { Metadata } from "next";
import { PageReglages } from "@/components/PageReglages";

export const metadata: Metadata = {
  title: "Réglages",
  description: "Niveau, apparence et son de Bibludo.",
};

export default function Page() {
  return <PageReglages />;
}
