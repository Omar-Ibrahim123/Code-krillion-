/**
 * Database integration tests. Need Postgres: TEST_DATABASE_URL
 * (default postgres://trench:trench@localhost:5432/trench_test). Skipped if unreachable.
 */
import { randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import * as schema from "@/src/db/schema";
import type { Db } from "@/src/db/client";
import { loadIndex, syncPrompt } from "@/src/db/queries/content";
import { commitValid, startSlot, surfaceSlot, getDiveState, cooldownRemainingMs, recordInvalid } from "@/src/db/queries/dive";
import { finalizeDay } from "@/src/db/queries/rollover";
import { finishedDepths, clearDistCache } from "@/src/db/queries/results";
import type { PromptFile } from "@/src/contracts/prompt";
import { normalizeKey } from "@/src/engine/normalize";
import { processDive } from "@/src/engine/pipeline";
import { GLOBALS } from "../engine/fixtures";
import type { EngineCtx, LlmValidator } from "@/src/engine/types";

const URL_ = process.env.TEST_DATABASE_URL || "postgres://trench:trench@localhost:5432/trench_test";
let pool: Pool;
let db: Db;
let up = false;

const DATE = "2026-12-04";
const T0 = new Date("2026-12-04T12:00:00Z");

function promptFile(id: string, slotText: string, difficulty: "easy" | "medium" | "hard", category: string): PromptFile {
  return {
    id,
    text: slotText,
    category: category as PromptFile["category"],
    difficulty,
    answerKind: "thing",
    validationRules: "rules",
    forbidden: ["sort"],
    seedAnswers: [
      { canonical: "Quicksort", aliases: ["quick sort", "qsort"], prior: 0.24 },
      { canonical: "Bubble sort", aliases: [], prior: 0.2 },
      { canonical: "Merge sort", aliases: [], prior: 0.18 },
      { canonical: "Timsort", aliases: [], prior: 0.02 },
      { canonical: "Sleep sort", aliases: [], prior: 0.005 },
    ],
    pearl: "Sleep sort",
    sources: [],
    funFact: "",
    retired: false,
    track: "tech",
  };
}
const PROMPTS = [
  promptFile("swe-9001", "Name a sorting algorithm", "easy", "algorithms"),
  promptFile("swe-9002", "Name another sort", "easy", "web"),
  promptFile("swe-9003", "Sort three", "medium", "tools"),
  promptFile("swe-9004", "Sort four", "medium", "databases"),
  promptFile("swe-9005", "Sort five", "hard", "security"),
  promptFile("swe-9006", "Sort six", "hard", "history"),
];

beforeAll(async () => {
  pool = new Pool({ connectionString: URL_ });
  try {
    await pool.query("select 1");
    up = true;
  } catch {
    return;
  }
  await pool.query("drop schema if exists public cascade; drop schema if exists drizzle cascade; create schema public;");
  db = drizzle(pool, { schema }) as unknown as Db;
  await migrate(db, { migrationsFolder: "drizzle" });
});

afterAll(async () => {
  await pool?.end();
});

beforeEach(async () => {
  if (!up) return;
  await pool.query(
    "truncate answers, answer_counts, slot_totals, dive_results, invalid_attempts, verdict_cache, players, daily_prompts, daily_dives, answer_aliases, canonical_answers, prompts cascade",
  );
  for (const p of PROMPTS) await syncPrompt(db, p);
  await db.insert(schema.dailyDives).values({ puzzleDate: DATE, number: 2 });
  await db.insert(schema.dailyPrompts).values(PROMPTS.map((p, i) => ({ puzzleDate: DATE, slot: i + 1, promptId: p.id })));
  clearDistCache();
});

function ctxFor(index: EngineCtx["index"], llm: LlmValidator | null): EngineCtx {
  return {
    index,
    globalAliases: GLOBALS,
    llm,
    async getVerdict(p, k) {
      const r = await pool.query("select verdict, canonical_id, reason from verdict_cache where prompt_id=$1 and input_key=$2", [p, k]);
      return r.rows[0] ? { verdict: r.rows[0].verdict, canonicalId: r.rows[0].canonical_id, reason: r.rows[0].reason } : null;
    },
    async saveVerdict(p, k, v) {
      await pool.query(
        "insert into verdict_cache (prompt_id,input_key,raw_text,verdict,canonical_id,reason,model,confidence) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict do nothing",
        [p, k, v.raw, v.verdict, v.canonicalId, v.reason, v.model, v.confidence],
      );
    },
    async linkAlias() {},
    async createCanonical() {
      throw new Error("not used");
    },
  };
}

async function answer(player: string, slot: number, text: string, now = T0) {
  await startSlot(db, player, DATE, slot, now);
  const p = PROMPTS[slot - 1];
  const index = await loadIndex(db, p);
  const r = await processDive({ text }, ctxFor(index, null));
  if (r.kind !== "valid") return r;
  return commitValid(db, { playerId: player, date: DATE, slot, prompt: p, index, canonicalId: r.canonicalId, raw: text, correction: r.correction, now });
}

describe.runIf(process.env.SKIP_DB !== "1")("dive transactions (Postgres)", () => {
  it("quick sort, Quick-Sort, QuickSort and quicksrot all count toward one Quicksort total", async () => {
    if (!up) return;
    for (const t of ["quick sort", "Quick-Sort", "QuickSort", "quicksrot"]) {
      const r = await answer(randomUUID(), 1, t);
      expect(r.kind).toBe("valid");
    }
    const c = await pool.query("select count from answer_counts where puzzle_date=$1 and slot=1", [DATE]);
    expect(c.rows).toEqual([{ count: 4 }]);
    const t = await pool.query("select players from slot_totals where puzzle_date=$1 and slot=1", [DATE]);
    expect(t.rows[0].players).toBe(4);
  });

  it("locks exactly one answer per prompt; locked and future slots are refused", async () => {
    if (!up) return;
    const p = randomUUID();
    expect((await answer(p, 1, "quicksort")).kind).toBe("valid");
    const again = await answer(p, 1, "bubble sort");
    expect(again).toMatchObject({ kind: "locked" });
    const future = await startSlot(db, p, DATE, 3, T0);
    expect(future.ok).toBe(false);
  });

  it("rarity is per prompt: the same answer on two prompts never shares counts", async () => {
    if (!up) return;
    const p = randomUUID();
    await answer(p, 1, "quicksort");
    await answer(p, 2, "quicksort");
    const r = await pool.query("select slot, count from answer_counts where puzzle_date=$1 order by slot", [DATE]);
    expect(r.rows).toEqual([
      { slot: 1, count: 1 },
      { slot: 2, count: 1 },
    ]);
  });

  it("two concurrent answers with the same canonical both count", async () => {
    if (!up) return;
    const results = await Promise.all(Array.from({ length: 8 }, () => answer(randomUUID(), 1, "bubble sort")));
    expect(results.every((r) => r.kind === "valid")).toBe(true);
    const c = await pool.query("select count from answer_counts where puzzle_date=$1 and slot=1", [DATE]);
    expect(c.rows[0].count).toBe(8);
  });

  it("pearl scores 100 live and final even as the most common answer", async () => {
    if (!up) return;
    for (let i = 0; i < 5; i++) {
      const r = await answer(randomUUID(), 1, "sleep sort");
      expect(r.kind === "valid" && r.answer.points).toBe(100);
      expect(r.kind === "valid" && r.answer.isPearl).toBe(true);
    }
    await finalizeDay(db, DATE);
    const f = await pool.query("select distinct points_final from answers where puzzle_date=$1", [DATE]);
    expect(f.rows).toEqual([{ points_final: 100 }]);
  });

  it("answers after the 20 s clock surface for 0 m; surface locks for 0 m", async () => {
    if (!up) return;
    const p = randomUUID();
    await startSlot(db, p, DATE, 1, T0);
    const late = new Date(T0.getTime() + 25_000);
    const index = await loadIndex(db, PROMPTS[0]);
    const r = await commitValid(db, { playerId: p, date: DATE, slot: 1, prompt: PROMPTS[0], index, canonicalId: [...index.canonicals.values()][0].id, raw: "x", correction: "none", now: late });
    expect(r.kind).toBe("timeout");
    const s = await surfaceSlot(db, p, DATE, 2, late);
    expect(s).toMatchObject({ kind: "surfaced", depthM: 0, nextSlot: 3 });
    expect((await getDiveState(db, p, DATE))?.slotsDone).toBe(2);
  });

  it("cooldown after 5 invalid tries on one prompt", async () => {
    if (!up) return;
    const p = randomUUID();
    await startSlot(db, p, DATE, 1, T0);
    for (let i = 0; i < 4; i++) await recordInvalid(db, p, DATE, 1, "nope", "x");
    expect(await cooldownRemainingMs(db, p, DATE, 1, new Date())).toBe(0);
    await recordInvalid(db, p, DATE, 1, "nope", "x");
    const wait = await cooldownRemainingMs(db, p, DATE, 1, new Date());
    expect(wait).toBeGreaterThan(8000);
    expect(wait).toBeLessThanOrEqual(10_000);
  });

  it("final depth = sum of points × 18; rollover is idempotent and sets streaks", async () => {
    if (!up) return;
    const players = [randomUUID(), randomUUID(), randomUUID()];
    const texts = ["quicksort", "bubble sort", "timsort"];
    for (const [i, p] of players.entries()) for (let slot = 1; slot <= 6; slot++) await answer(p, slot, texts[(i + slot) % 3]);
    const live = await finishedDepths(db, DATE, false);
    expect(live).toHaveLength(3);
    const a = await finalizeDay(db, DATE);
    const snap1 = (await pool.query("select player_id, depth_final_m, zone_final from dive_results order by player_id")).rows;
    const ans1 = (await pool.query("select id, points_final, tier_final from answers order by id")).rows;
    const b = await finalizeDay(db, DATE);
    const snap2 = (await pool.query("select player_id, depth_final_m, zone_final from dive_results order by player_id")).rows;
    const ans2 = (await pool.query("select id, points_final, tier_final from answers order by id")).rows;
    expect(a.answers).toBe(18);
    expect(b.answers).toBe(18);
    expect(snap2).toEqual(snap1);
    expect(ans2).toEqual(ans1);
    for (const p of players) {
      const sum = await pool.query("select sum(points_final)::int as s from answers where player_id=$1", [p]);
      const d = await pool.query("select depth_final_m from dive_results where player_id=$1", [p]);
      expect(d.rows[0].depth_final_m).toBe(sum.rows[0].s * 18);
    }
    const st = await pool.query("select current_streak, last_complete_date::text as d from players");
    expect(st.rows.every((r) => r.current_streak === 1 && r.d === DATE)).toBe(true);
    const dive = await pool.query("select status from daily_dives where puzzle_date=$1", [DATE]);
    expect(dive.rows[0].status).toBe("final");
  });

  it("a novel string triggers at most one LLM call per prompt across players", async () => {
    if (!up) return;
    let calls = 0;
    const llm: LlmValidator = {
      model: "fake",
      async validate() {
        calls++;
        return { verdict: "invalid", matches_existing: null, canonical_display: null, aliases: [], reason: "Not a sort.", confidence: 0.99 };
      },
    };
    for (let i = 0; i < 2; i++) {
      const index = await loadIndex(db, PROMPTS[0]);
      const r = await processDive({ text: "Pancake sort deluxe" }, ctxFor(index, llm));
      expect(r.kind).toBe("invalid");
    }
    expect(calls).toBe(1);
    expect(normalizeKey("Pancake sort deluxe")).toBe("pancakesortdeluxe");
  });

  it("depths of finished divers feed the distribution", async () => {
    if (!up) return;
    const p = randomUUID();
    for (let slot = 1; slot <= 6; slot++) await answer(p, slot, "sleep sort");
    clearDistCache();
    expect(await finishedDepths(db, DATE, false)).toEqual([10_800]);
  });
});
