import type { Metadata } from "next";
import { PracticeGame } from "@/src/components/PracticeGame";

export const metadata: Metadata = { title: "Practice run · Bare Metal" };

export default async function PracticePage(props: PageProps<"/archive/[date]">) {
  const { date } = await props.params;
  return <PracticeGame date={date} />;
}
