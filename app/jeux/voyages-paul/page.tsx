import type { Metadata } from "next";
import { VoyagesPaul } from "@/components/VoyagesPaul";

export const metadata: Metadata = {
  title: "Les voyages de Paul",
  description: "Suis l'apôtre Paul de ville en ville sur la carte, d'Antioche jusqu'à Rome.",
};

export default function Page() {
  return <VoyagesPaul />;
}
