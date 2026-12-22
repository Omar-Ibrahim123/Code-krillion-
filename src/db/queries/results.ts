import "server-only";
import { sql } from "drizzle-orm";
import { METERS_PER_POINT, PROMPTS_PER_DAY, RESULTS_BIN_M, type Tier, type Zone } from "@/src/config/game";
import type { ResultsRow, StatsResponse } from "@/src/contracts/api";
import { normalizeKey } from "@/src/engine/normalize";
import { scoreAnswer, zoneForDepth } from "@/src/engine/rarity";
import { addDays } from "@/src/game/day";
import { histogram, median, percentile } from "@/src/game/distribution";
import { visibleStreak } from "@/src/game/streaks";
import type { Db } from "../client";
import type { DayPrompt } from "./content";
import { getPlayerAnswers, toAnswer } from "./dive";

const distCache = new Map<string, { at: number; depths: number[] }>();

/** Depths of everyone who finished all 6 prompts (final after rollover). Cached 60 s. */
export async function finishedDepths(db: Db, date: string, final: boolean): Promise<number[]> {
  const key = `${date}:${final}`;
  const hit = distCache.get(key);
  if (hit && Date.now() - hit.at < 60_000) return hit.depths;
  const r = await db.execute<{ d: number }>(
    final
      ? sql`select coalesce(depth_final_m, depth_live_m) as d from dive_results where puzzle_date = ${date} and slots_done = ${PROMPTS_PER_DAY}`
      : sql`select depth_live_m as d from dive_results where puzzle_date = ${date} and slots_done = ${PROMPTS_PER_DAY}`,
  );
  const depths = r.rows.map((x) => Number(x.d));
  distCache.set(key, { at: Date.now(), depths });
  return depths;
}

export function clearDistCache() {
  distCache.clear();
}

export async function diveStatus(db: Db, date: string): Promise<{ number: number; final: boolean } | null> {
  const r = await db.execute<{ number: number; status: string }>(sql`select number, status from daily_dives where puzzle_date = ${date}`);
  if (!r.rows[0]) return null;
  return { number: Number(r.rows[0].number), final: r.rows[0].status === "final" };
}

export async function buildRows(db: Db, playerId: string | null, date: string, day: DayPrompt[], final: boolean): Promise<ResultsRow[]> {
  const mine = playerId ? await getPlayerAnswers(db, playerId, date) : [];
  const counts = await db.execute<{ slot: number; display: string; key: string; count: number; players: number }>(sql`
    select ac.slot, c.display, c.key, ac.count, st.players
    from answer_counts ac
    join canonical_answers c on c.id = ac.canonical_id
    join slot_totals st on st.puzzle_date = ac.puzzle_date and st.slot = ac.slot
    where ac.puzzle_date = ${date}
    order by ac.slot, ac.count desc, c.display`);
  return day.map(({ slot, prompt }) => {
    const rows = counts.rows.filter((r) => Number(r.slot) === slot);
    const players = rows[0] ? Number(rows[0].players) : 0;
    const pearlKey = normalizeKey(prompt.pearl);
    const my = mine.find((m) => Number(m.slot) === slot);
    return {
      slot,
      prompt: prompt.text,
      category: prompt.category,
      yourAnswer: my ? toAnswer(my, final) : null,
      top: rows.slice(0, 10).map((r) => ({
        display: r.display,
        share: players ? Number(r.count) / players : 0,
        isPearl: r.key === pearlKey,
      })),
      uniqueCount: rows.filter((r) => Number(r.count) === 1).length,
      players,
      pearl: prompt.pearl,
      funFact: prompt.funFact,
    };
  });
}

type PlayerRow = { current_streak: number; best_streak: number; last_complete_date: string | null };

async function getPlayerRow(db: Db, playerId: string): Promise<PlayerRow | null> {
  const p = await db.execute<PlayerRow>(
    sql`select current_streak, best_streak, last_complete_date::text as last_complete_date from players where id = ${playerId}`,
  );
  return p.rows[0] ?? null;
}

function streakOf(pr: PlayerRow | null, today: string): number {
  if (!pr) return 0;
  return visibleStreak(
    { currentStreak: Number(pr.current_streak), bestStreak: Number(pr.best_streak), lastCompleteDate: pr.last_complete_date },
    today,
  );
}

export async function resultsSummary(db: Db, playerId: string, date: string, final: boolean, today: string) {
  const r = await db.execute<{ slots_done: number; depth_live_m: number; depth_final_m: number | null }>(
    sql`select slots_done, depth_live_m, depth_final_m from dive_results where player_id = ${playerId} and puzzle_date = ${date}`,
  );
  const row = r.rows[0];
  const played = !!row && Number(row.slots_done) >= PROMPTS_PER_DAY;
  const depthM = row ? Number(final && row.depth_final_m != null ? row.depth_final_m : row.depth_live_m) : 0;
  const depths = await finishedDepths(db, date, final);
  return {
    played,
    depthM,
    zone: zoneForDepth(depthM),
    percentile: played ? percentile(depths, depthM) : null,
    players: depths.length,
    medianM: median(depths),
    distribution: { binStartM: 0, binSizeM: RESULTS_BIN_M, counts: histogram(depths) },
    streak: streakOf(await getPlayerRow(db, playerId), today),
  };
}

export async function playerStats(db: Db, playerId: string, today: string): Promise<StatsResponse> {
  const dives = await db.execute<{ puzzle_date: string; slots_done: number; depth_live_m: number; depth_final_m: number | null }>(
    sql`select puzzle_date::text as puzzle_date, slots_done, depth_live_m, depth_final_m from dive_results where player_id = ${playerId} order by puzzle_date`,
  );
  const done = dives.rows.filter((d) => Number(d.slots_done) >= PROMPTS_PER_DAY);
  const depthOf = (d: { depth_live_m: number; depth_final_m: number | null }) => Number(d.depth_final_m ?? d.depth_live_m);
  const zoneCounts: Record<Zone, number> = { desktop: 0, editor: 0, terminal: 0, memory: 0, raw: 0 };
  for (const d of done) zoneCounts[zoneForDepth(depthOf(d))]++;

  const tierCounts: Record<Tier | "pearl" | "surfaced", number> = {
    common: 0,
    uncommon: 0,
    rare: 0,
    deep: 0,
    unique: 0,
    pearl: 0,
    surfaced: 0,
  };
  const ans = await db.execute<{ status: string; tier_final: string | null; is_pearl: boolean; count: number | null; players: number | null; prior: number | null }>(sql`
    select a.status, a.tier_final, a.is_pearl, ac.count, st.players, c.prior
    from answers a
    left join canonical_answers c on c.id = a.canonical_id
    left join answer_counts ac on ac.puzzle_date = a.puzzle_date and ac.slot = a.slot and ac.canonical_id = a.canonical_id
    left join slot_totals st on st.puzzle_date = a.puzzle_date and st.slot = a.slot
    where a.player_id = ${playerId}`);
  for (const a of ans.rows) {
    if (a.status !== "valid") tierCounts.surfaced++;
    else if (a.is_pearl) tierCounts.pearl++;
    else {
      const tier =
        (a.tier_final as Tier | null) ??
        scoreAnswer({ count: Number(a.count ?? 1), players: Number(a.players ?? 1), prior: Number(a.prior ?? 0), isPearl: false }).tier;
      tierCounts[tier]++;
    }
  }

  const pr = await getPlayerRow(db, playerId);
  const byDate = new Map(done.map((d) => [d.puzzle_date, depthOf(d)]));
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(today, i - 13);
    return { date, depthM: byDate.get(date) ?? null };
  });
  const depths = done.map(depthOf);
  return {
    played: done.length,
    currentStreak: streakOf(pr, today),
    bestStreak: pr ? Number(pr.best_streak) : 0,
    avgDepthM: depths.length ? Math.round(depths.reduce((a, b) => a + b, 0) / depths.length) : 0,
    bestDepthM: depths.length ? Math.max(...depths) : 0,
    zoneCounts,
    tierCounts,
    last14,
  };
}

/** Practice score against a past day's counts. Never writes. */
export async function practiceScore(db: Db, date: string, slot: number, canonicalId: string, prior: number, isPearl: boolean) {
  const r = await db.execute<{ count: number | null; players: number | null }>(sql`
    select (select count from answer_counts where puzzle_date = ${date} and slot = ${slot} and canonical_id = ${canonicalId}) as count,
           (select players from slot_totals where puzzle_date = ${date} and slot = ${slot}) as players`);
  const count = Number(r.rows[0]?.count ?? 0);
  const players = Number(r.rows[0]?.players ?? 0);
  // the practising player is not in that day's counts
  const s = scoreAnswer({ count: count + 1, players: players + 1, prior, isPearl });
  return { ...s, actualShare: players ? count / players : 0, depthM: s.points * METERS_PER_POINT };
}

export async function playedDates(db: Db, playerId: string): Promise<Map<string, number>> {
  const r = await db.execute<{ puzzle_date: string; depth: number }>(sql`
    select puzzle_date::text as puzzle_date, coalesce(depth_final_m, depth_live_m) as depth
    from dive_results where player_id = ${playerId} and slots_done = ${PROMPTS_PER_DAY}`);
  return new Map(r.rows.map((x) => [x.puzzle_date, Number(x.depth)]));
}
