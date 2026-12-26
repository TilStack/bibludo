import type { Metadata } from "next";
import { Frise } from "@/components/Frise";

export const metadata: Metadata = {
  title: "La frise de la Bible",
  description: "Place les grands événements de la Bible dans l'ordre, de la création aux premiers chrétiens.",
};

export default function Page() {
  return <Frise />;
}
