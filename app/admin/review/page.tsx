import type { Metadata } from "next";
import { AdminReview } from "@/src/components/AdminReview";

export const metadata: Metadata = { title: "Review queue · Bare Metal", robots: { index: false, follow: false } };

export default function AdminReviewPage() {
  return <AdminReview />;
}
