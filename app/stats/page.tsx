import type { Metadata } from "next";
import { StatsView } from "@/src/components/StatsView";

export const metadata: Metadata = { title: "Stats · Core Dump" };

export default function StatsPage() {
  return <StatsView />;
}
