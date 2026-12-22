import bankJson from "@/content/bank.generated.json";
import globalAliasesJson from "@/content/global-aliases.json";
import scheduleJson from "@/content/schedule.json";
import type { PromptFile } from "@/src/contracts/prompt";
import { buildGlobalAliases } from "@/src/engine/aliases";
import { scheduleForDate } from "@/src/game/schedule";

export const BANK: readonly PromptFile[] = bankJson as PromptFile[];
const byId = new Map(BANK.map((p) => [p.id, p]));

export function getPromptFile(id: string): PromptFile | undefined {
  return byId.get(id);
}

export const GLOBAL_ALIASES = buildGlobalAliases(globalAliasesJson as Record<string, string>);

const SCHEDULE = scheduleJson as Record<string, string[]>;

/** The 6 prompt ids for a date: content/schedule.json if listed, else the deterministic schedule. */
export function promptIdsForDate(date: string): string[] {
  const fixed = SCHEDULE[date];
  if (fixed && fixed.length === 6 && fixed.every((id) => byId.has(id))) return fixed;
  return scheduleForDate(date, BANK);
}
