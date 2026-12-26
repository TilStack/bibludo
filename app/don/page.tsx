import type { Metadata } from "next";
import { Don } from "@/components/Don";

export const metadata: Metadata = {
  title: "Offre-moi un café",
  description: "Encourage le créateur de Bibludo par Orange Money ou MTN MoMo.",
};

export default function Page() {
  return <Don />;
}
