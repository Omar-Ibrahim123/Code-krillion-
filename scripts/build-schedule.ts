/** Write content/schedule.json for the next N days (default 60) from the deterministic scheduler. */
import { writeFileSync } from "node:fs";
import bank from "../content/bank.generated.json";
import type { PromptFile } from "../src/contracts/prompt";
import { addDays, utcDate } from "../src/game/day";
import { scheduleForDate } from "../src/game/schedule";

const days = Number(process.argv[2] || 60);
const start = process.argv[3] || utcDate();
const out: Record<string, string[]> = {};
for (let i = 0; i < days; i++) {
  const d = addDays(start, i);
  out[d] = scheduleForDate(d, bank as PromptFile[]);
}
writeFileSync("content/schedule.json", JSON.stringify(out, null, 2) + "\n");
console.log(`schedule: ${days} days from ${start}`);
