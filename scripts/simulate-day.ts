/**
 * Fake N players through a day's 6 prompts with the real scoring (no db) and
 * print the depth spread. Players pick answers in proportion to the priors,
 * with some long-tail picks and some surfacing.
 *   npx tsx scripts/simulate-day.ts 2026-12-10 [players=500]
 */
import bank from "../content/bank.generated.json";
import { METERS_PER_POINT, ZONES } from "../src/config/game";
import type { PromptFile } from "../src/contracts/prompt";
import { scoreAnswer, zoneForDepth } from "../src/engine/rarity";
import { utcDate } from "../src/game/day";
import { seededRandom } from "../src/game/prng";
import { scheduleForDate } from "../src/game/schedule";
import { median } from "../src/game/distribution";

const date = process.argv[2] || utcDate();
const n = Number(process.argv[3] || 500);
const prompts = bank as PromptFile[];
const ids = scheduleForDate(date, prompts);
const rand = seededRandom(`sim:${date}`);

const depths = new Array<number>(n).fill(0);
for (const [slotIdx, id] of ids.entries()) {
  const p = prompts.find((x) => x.id === id)!;
  const seeds = p.seedAnswers;
  const total = seeds.reduce((a, s) => a + s.prior, 0);
  const picks: number[] = [];
  for (let i = 0; i < n; i++) {
    const r = rand();
    if (r < 0.04) {
      picks.push(-1); // surfaced
      continue;
    }
    let x = rand() * (total + 0.1);
    let pick = Math.floor(rand() * seeds.length); // long tail
    for (let j = 0; j < seeds.length; j++) {
      x -= seeds[j].prior;
      if (x <= 0) {
        pick = j;
        break;
      }
    }
    picks.push(pick);
  }
  const counts = new Map<number, number>();
  for (const k of picks) if (k >= 0) counts.set(k, (counts.get(k) ?? 0) + 1);
  const players = picks.filter((k) => k >= 0).length;
  for (let i = 0; i < n; i++) {
    const k = picks[i];
    if (k < 0) continue;
    const s = scoreAnswer({ count: counts.get(k)!, players, prior: seeds[k].prior, isPearl: seeds[k].canonical === p.pearl });
    depths[i] += s.points * METERS_PER_POINT;
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  console.log(`slot ${slotIdx + 1} ${p.difficulty.padEnd(6)} ${p.text}`);
  console.log(`   top: ${top.map(([k, c]) => `${seeds[k].canonical} ${((c / players) * 100).toFixed(0)}%`).join(", ")}; distinct ${counts.size}`);
}
const sorted = [...depths].sort((a, b) => a - b);
const q = (f: number) => sorted[Math.floor(f * (sorted.length - 1))];
console.log(`\n${n} divers on ${date}: p10 ${q(0.1)} m, median ${median(depths)} m, p90 ${q(0.9)} m, max ${sorted[sorted.length - 1]} m`);
for (const z of ZONES) {
  const c = depths.filter((d) => zoneForDepth(d) === z.zone).length;
  console.log(`  ${z.name.padEnd(16)} ${"█".repeat(Math.round((c / n) * 60))} ${c}`);
}
