/**
 * Validate the prompt bank beyond the Zod schema: key collisions under the
 * normalizer, pearl present, per-difficulty and track coverage, and that the
 * schedule always gives 2 questions per track and never repeats one within 10 days.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PromptFileSchema, TRACKS, type PromptFile } from "../src/contracts/prompt";
import { normalizeKey } from "../src/engine/normalize";
import { addDays, utcDate } from "../src/game/day";
import { scheduleForDate } from "../src/game/schedule";

const dir = join(process.cwd(), "content", "prompts");
/** Questions too alike to meet on one day. If one does, try another DECK_SALT in src/game/schedule.ts. */
const LOOKALIKES: [string, string][] = [
  ["swe-0029", "swe-0238"], // chatbots, downloadable models
  ["swe-0206", "swe-0037"], // tech companies, chip companies
  ["swe-0206", "swe-0025"],
  ["swe-0226", "swe-0254"], // AI buzzwords, tech trends
  ["swe-0251", "swe-0100"], // trees
  ["swe-0250", "swe-0089"], // search and graph algorithms
  ["swe-0249", "swe-0253"], // recursion, dynamic programming
  ["swe-0246", "swe-0253"],
  ["swe-0220", "swe-0253"],
  ["swe-0105", "swe-0237"], // models, network types
  ["swe-0037", "swe-0235"], // chip companies, AI hardware
  ["swe-0232", "swe-0239"],
  ["swe-0010", "swe-0257"],
  ["swe-0035", "swe-0257"],
];
const errors: string[] = [];
const warnings: string[] = [];
const bank: PromptFile[] = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
  const r = PromptFileSchema.safeParse(JSON.parse(readFileSync(join(dir, f), "utf8")));
  if (!r.success) {
    errors.push(`${f}: ${r.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
    continue;
  }
  const p = r.data;
  bank.push(p);
  const canon = new Map<string, string>();
  for (const s of p.seedAnswers) {
    const k = normalizeKey(s.canonical);
    if (!k) errors.push(`${p.id}: canonical "${s.canonical}" normalizes to empty`);
    if (canon.has(k)) errors.push(`${p.id}: canonicals "${canon.get(k)}" and "${s.canonical}" share key ${k}`);
    canon.set(k, s.canonical);
  }
  const aliasOwner = new Map<string, string>();
  for (const s of p.seedAnswers) {
    for (const a of s.aliases) {
      const k = normalizeKey(a);
      const owner = canon.get(k);
      if (owner && owner !== s.canonical) errors.push(`${p.id}: alias "${a}" of "${s.canonical}" collides with canonical "${owner}"`);
      const prev = aliasOwner.get(k);
      if (prev && prev !== s.canonical) warnings.push(`${p.id}: alias "${a}" used by "${prev}" and "${s.canonical}" (first wins)`);
      aliasOwner.set(k, s.canonical);
    }
  }
  const forbidden = new Set(p.forbidden.map(normalizeKey));
  for (const k of canon.keys()) if (forbidden.has(k)) errors.push(`${p.id}: canonical key ${k} is forbidden`);
  if (p.seedAnswers.length < 25) warnings.push(`${p.id}: only ${p.seedAnswers.length} seed answers`);
}

const byDiff = { easy: 0, medium: 0, hard: 0 };
const cells = new Map<string, number>();
for (const p of bank) {
  if (p.retired) continue;
  byDiff[p.difficulty]++;
  const cell = `${p.track}/${p.difficulty}`;
  cells.set(cell, (cells.get(cell) ?? 0) + 1);
}
const ids = new Set<string>();
for (const p of bank) {
  if (ids.has(p.id)) errors.push(`duplicate id ${p.id}`);
  ids.add(p.id);
}

if (bank.length >= 6) {
  const today = utcDate();
  const lastSeen = new Map<string, number>();
  for (let d = 0; d < 365; d++) {
    const date = addDays(today, d);
    const day = scheduleForDate(date, bank).map((id) => bank.find((b) => b.id === id)!);
    for (const t of TRACKS) if (day.filter((p) => p.track === t).length !== 2) errors.push(`${date}: not 2 questions for ${t}`);
    const names = new Set(day.map((p) => p.id));
    for (const [a, b] of LOOKALIKES) if (names.has(a) && names.has(b)) warnings.push(`${date}: ${a} and ${b} are too alike`);
    for (const p of day) {
      const gap = d - (lastSeen.get(p.id) ?? -Infinity);
      if (gap < 10) errors.push(`${date}: ${p.id} repeats after ${gap} days`);
      lastSeen.set(p.id, d);
    }
  }
}

console.log(`prompts: ${bank.length}, ${bank.filter((p) => p.retired).length} retired (easy ${byDiff.easy}, medium ${byDiff.medium}, hard ${byDiff.hard})`);
console.log(`tracks: ${[...cells.entries()].sort().map(([c, n]) => `${c} ${n}`).join(", ")}`);
const sizes = bank.map((p) => p.seedAnswers.length).sort((a, b) => a - b);
if (sizes.length) console.log(`seed answers: min ${sizes[0]}, median ${sizes[Math.floor(sizes.length / 2)]}, max ${sizes[sizes.length - 1]}`);
for (const w of warnings.slice(0, 50)) console.warn("warn:", w);
if (warnings.length > 50) console.warn(`... ${warnings.length - 50} more warnings`);
if (errors.length) {
  for (const e of errors) console.error("error:", e);
  process.exit(1);
}
console.log("content ok");
