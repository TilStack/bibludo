import type { Metadata } from "next";
import { Contact } from "@/components/Contact";

export const metadata: Metadata = {
  title: "Contacter le développeur",
  description: "Propose un jeu ou écris au créateur de Bibludo.",
};

export default function Page() {
  return <Contact />;
}
