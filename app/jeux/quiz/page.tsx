import type { Metadata } from "next";
import { Quiz } from "@/components/Quiz";

export const metadata: Metadata = {
  title: "Quiz biblique",
  description: "Dix questions sur la Bible, de plus en plus difficiles, avec les références.",
};

export default function Page() {
  return <Quiz />;
}
