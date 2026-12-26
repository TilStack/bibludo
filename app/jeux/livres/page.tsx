import type { Metadata } from "next";
import { Livres } from "@/components/Livres";

export const metadata: Metadata = {
  title: "Les livres en ordre",
  description: "Range l'étagère de la Bible en échangeant les livres, de la Genèse à l'Apocalypse.",
};

export default function Page() {
  return <Livres />;
}
