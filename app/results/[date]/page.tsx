import type { Metadata } from "next";
import { ResultsView } from "@/src/components/ResultsView";

export const metadata: Metadata = { title: "Results · Bare Metal" };

export default async function ResultsPage(props: PageProps<"/results/[date]">) {
  const { date } = await props.params;
  return <ResultsView date={date} />;
}
