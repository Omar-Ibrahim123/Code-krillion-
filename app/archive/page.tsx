import type { Metadata } from "next";
import { ArchiveView } from "@/src/components/ArchiveView";

export const metadata: Metadata = { title: "Archive · Bare Metal" };

export default function ArchivePage() {
  return <ArchiveView />;
}
