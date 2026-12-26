import type { Metadata } from "next";
import { VraiFaux } from "@/components/VraiFaux";

export const metadata: Metadata = {
  title: "Vrai ou faux",
  description: "Dix affirmations sur la Bible, entre vérités étonnantes et idées reçues.",
};

export default function Page() {
  return <VraiFaux />;
}
