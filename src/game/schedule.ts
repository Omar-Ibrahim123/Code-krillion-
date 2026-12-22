import { PROMPTS_PER_DAY, SLOT_DIFFICULTY } from "@/src/config/game";
import type { Difficulty } from "@/src/contracts/prompt";
import { daysBetween } from "./day";
import { seededRandom, shuffle } from "./prng";

export interface SchedulablePrompt {
  id: string;
  category: string;
  difficulty: Difficulty;
  retired?: boolean;
}

const SCHEDULE_EPOCH = "2026-01-01";

/**
 * Deterministic schedule for any date. The bank is cut into cycles: each
 * cycle shuffles every difficulty pool (seeded by the cycle number) and deals
 * 2 prompts per difficulty per day, all 6 from different categories. A prompt
 * appears at most once per cycle, so repeats are at least a cycle apart.
 */
export function scheduleForDate(date: string, bank: readonly SchedulablePrompt[]): string[] {
  const pools: Record<Difficulty, SchedulablePrompt[]> = { easy: [], medium: [], hard: [] };
  for (const p of [...bank].sort((a, b) => a.id.localeCompare(b.id))) if (!p.retired) pools[p.difficulty].push(p);
  const perDay = { easy: 0, medium: 0, hard: 0 } as Record<Difficulty, number>;
  for (const d of SLOT_DIFFICULTY) perDay[d]++;
  const cycleLen = Math.max(
    1,
    Math.min(...(Object.keys(perDay) as Difficulty[]).map((d) => Math.floor(pools[d].length / perDay[d]))),
  );
  const dayIndex = daysBetween(SCHEDULE_EPOCH, date);
  const cycle = Math.floor(dayIndex / cycleLen);
  const dayInCycle = dayIndex - cycle * cycleLen;
  const days = dealCycle(pools, cycleLen, `bare-metal-cycle-${cycle}`);
  return days[dayInCycle];
}

function dealCycle(pools: Record<Difficulty, SchedulablePrompt[]>, cycleLen: number, seed: string): string[][] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const rand = seededRandom(`${seed}:${attempt}`);
    const remaining: Record<Difficulty, SchedulablePrompt[]> = {
      easy: shuffle(pools.easy, rand),
      medium: shuffle(pools.medium, rand),
      hard: shuffle(pools.hard, rand),
    };
    const out: string[][] = [];
    let ok = true;
    for (let d = 0; d < cycleLen && ok; d++) {
      const used = new Set<string>();
      const day: string[] = [];
      for (const diff of SLOT_DIFFICULTY) {
        const pool = remaining[diff];
        const i = pool.findIndex((p) => !used.has(p.category));
        if (i < 0) {
          ok = false;
          break;
        }
        const [p] = pool.splice(i, 1);
        used.add(p.category);
        day.push(p.id);
      }
      if (day.length === PROMPTS_PER_DAY) out.push(day);
    }
    if (ok && out.length === cycleLen) return out;
  }
  // Bank too small for distinct categories: fall back to difficulty only.
  const rand = seededRandom(seed);
  const rem = { easy: shuffle(pools.easy, rand), medium: shuffle(pools.medium, rand), hard: shuffle(pools.hard, rand) };
  return Array.from({ length: cycleLen }, () => SLOT_DIFFICULTY.map((d) => rem[d].shift()!.id));
}
