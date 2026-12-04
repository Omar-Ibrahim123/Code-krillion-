import type { Metadata } from "next";
import { HowToPlayPage } from "@/src/components/HowToPlayPage";

export const metadata: Metadata = { title: "How to play · Trench" };

export default function HowToPlayRoute() {
  return <HowToPlayPage />;
}
