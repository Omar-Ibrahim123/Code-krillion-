import type { Metadata } from "next";
import { StatsView } from "@/src/components/StatsView";

export const metadata: Metadata = { title: "Stats · Bare Metal" };

export default function StatsPage() {
  return <StatsView />;
}
