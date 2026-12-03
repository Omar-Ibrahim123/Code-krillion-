import "server-only";
import { and, eq, sql } from "drizzle-orm";
import {
  ANSWER_GRACE_MS,
  ANSWER_TIME_MS,
  COOLDOWN_MS,
  INVALID_TRIES_BEFORE_COOLDOWN,
  METERS_PER_POINT,
  PROMPTS_PER_DAY,
  type Tier,
} from "@/src/config/game";
import type { Answer } from "@/src/contracts/api";
import type { PromptFile } from "@/src/contracts/prompt";
import { scoreAnswer } from "@/src/engine/rarity";
import type { AnswerIndex, Correction } from "@/src/engine/types";
import { applyCompletedDive } from "@/src/game/streaks";
import type { Db } from "../client";
import { answers, diveResults, invalidAttempts, players } from "../schema";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export async function ensurePlayer(db: Db | Tx, playerId: string): Promise<void> {
  await db.insert(players).values({ id: playerId }).onConflictDoNothing();
}

export interface DiveState {
  slotsDone: number;
  depthLiveM: number;
  depthFinalM: number | null;
  slotStartedAt: Date | null;
  completedAt: Date | null;
}

export async function getDiveState(db: Db | Tx, playerId: string, date: string): Promise<DiveState | null> {
  const r = await db
    .select()
    .from(diveResults)
    .where(and(eq(diveResults.playerId, playerId), eq(diveResults.puzzleDate, date)));
  const row = r[0];
  if (!row) return null;
  return {
    slotsDone: row.slotsDone,
    depthLiveM: row.depthLiveM,
    depthFinalM: row.depthFinalM,
    slotStartedAt: row.slotStartedAt,
    completedAt: row.completedAt,
  };
}

export function deadlineOf(startedAt: Date | null): Date | null {
  return startedAt ? new Date(startedAt.getTime() + ANSWER_TIME_MS) : null;
}

/** True when an answer arriving at `now` is past the clock (with grace). */
export function isPastDeadline(startedAt: Date | null, now: Date): boolean {
  if (!startedAt) return false;
  return now.getTime() > startedAt.getTime() + ANSWER_TIME_MS + ANSWER_GRACE_MS;
}

async function lockDive(tx: Tx, playerId: string, date: string) {
  await tx.insert(diveResults).values({ playerId, puzzleDate: date }).onConflictDoNothing();
  const r = await tx.execute<{
    slots_done: number;
    depth_live_m: number;
    slot_started_at: Date | null;
  }>(
    sql`select slots_done, depth_live_m, slot_started_at from dive_results where player_id = ${playerId} and puzzle_date = ${date} for update`,
  );
  const row = r.rows[0];
  return {
    slotsDone: Number(row.slots_done),
    depthLiveM: Number(row.depth_live_m),
    slotStartedAt: row.slot_started_at ? new Date(row.slot_started_at) : null,
  };
}

/** Start the 20 s clock for the player's current slot. Idempotent. */
export async function startSlot(
  db: Db,
  playerId: string,
  date: string,
  slot: number,
  now: Date,
): Promise<{ ok: true; startedAt: Date } | { ok: false; reason: string }> {
  return db.transaction(async (tx) => {
    await ensurePlayer(tx, playerId);
    const d = await lockDive(tx, playerId, date);
    if (d.slotsDone + 1 !== slot) return { ok: false, reason: "Not your current prompt." };
    if (d.slotStartedAt) return { ok: true, startedAt: d.slotStartedAt };
    await tx
      .update(diveResults)
      .set({ slotStartedAt: now })
      .where(and(eq(diveResults.playerId, playerId), eq(diveResults.puzzleDate, date)));
    return { ok: true, startedAt: now };
  });
}

export type LockCheck = { ok: true; startedAt: Date | null } | { ok: false; reason: string };

/** Lock check without side effects (used before the engine runs). */
export async function checkSlotOpen(db: Db, playerId: string, date: string, slot: number): Promise<LockCheck> {
  const st = await getDiveState(db, playerId, date);
  const done = st?.slotsDone ?? 0;
  if (slot <= done) return { ok: false, reason: "You already answered this one." };
  if (slot !== done + 1) return { ok: false, reason: "One prompt at a time." };
  if (!st?.slotStartedAt) return { ok: false, reason: "Press Dive to start this prompt." };
  return { ok: true, startedAt: st.slotStartedAt };
}

export async function cooldownRemainingMs(db: Db, playerId: string, date: string, slot: number, now: Date): Promise<number> {
  const r = await db.execute<{ n: string; last: Date | null }>(
    sql`select count(*)::text as n, max(created_at) as last from invalid_attempts
        where player_id = ${playerId} and puzzle_date = ${date} and slot = ${slot}`,
  );
  const n = Number(r.rows[0]?.n ?? 0);
  const last = r.rows[0]?.last ? new Date(r.rows[0].last) : null;
  if (n < INVALID_TRIES_BEFORE_COOLDOWN || !last) return 0;
  return Math.max(0, last.getTime() + COOLDOWN_MS - now.getTime());
}

export async function recordInvalid(db: Db, playerId: string, date: string, slot: number, raw: string, reason: string) {
  await db.insert(invalidAttempts).values({ playerId, puzzleDate: date, slot, rawText: raw.slice(0, 80), reason });
}

export interface CommitInput {
  playerId: string;
  date: string;
  slot: number;
  prompt: PromptFile;
  index: AnswerIndex;
  canonicalId: string;
  raw: string;
  correction: Correction;
  now: Date;
}

export type CommitResult =
  | { kind: "valid"; answer: Answer; depthM: number; nextSlot: number }
  | { kind: "locked"; reason: string }
  | { kind: "timeout"; answer: Answer; depthM: number; nextSlot: number };

/**
 * Lock a valid answer. One transaction: answer insert, answer_counts upsert,
 * slot_totals update, live score, dive depth, streak on the 6th prompt.
 */
export async function commitValid(db: Db, i: CommitInput): Promise<CommitResult> {
  return db.transaction(async (tx) => {
    await ensurePlayer(tx, i.playerId);
    const d = await lockDive(tx, i.playerId, i.date);
    if (i.slot <= d.slotsDone) return { kind: "locked", reason: "You already answered this one." };
    if (i.slot !== d.slotsDone + 1) return { kind: "locked", reason: "One prompt at a time." };
    if (!d.slotStartedAt) return { kind: "locked", reason: "Press Dive to start this prompt." };
    if (isPastDeadline(d.slotStartedAt, i.now)) {
      return surfaceInTx(tx, { playerId: i.playerId, date: i.date, slot: i.slot, depth: d.depthLiveM, timedOut: true, now: i.now });
    }

    const canonical = i.index.canonicals.get(i.canonicalId);
    if (!canonical) throw new Error("unknown canonical");
    const isPearl = i.index.pearlId === i.canonicalId;

    await tx.insert(answers).values({
      playerId: i.playerId,
      puzzleDate: i.date,
      slot: i.slot,
      status: "valid",
      rawText: i.raw.slice(0, 80),
      canonicalId: i.canonicalId,
      correction: i.correction,
      isPearl,
    });
    const c = await tx.execute<{ count: number }>(
      sql`insert into answer_counts (puzzle_date, slot, canonical_id, count) values (${i.date}, ${i.slot}, ${i.canonicalId}, 1)
          on conflict (puzzle_date, slot, canonical_id) do update set count = answer_counts.count + 1 returning count`,
    );
    const t = await tx.execute<{ players: number }>(
      sql`insert into slot_totals (puzzle_date, slot, players) values (${i.date}, ${i.slot}, 1)
          on conflict (puzzle_date, slot) do update set players = slot_totals.players + 1 returning players`,
    );
    const count = Number(c.rows[0].count);
    const total = Number(t.rows[0].players);
    const score = scoreAnswer({ count, players: total, prior: canonical.prior, isPearl });

    await tx
      .update(answers)
      .set({ pointsLive: score.points })
      .where(and(eq(answers.playerId, i.playerId), eq(answers.puzzleDate, i.date), eq(answers.slot, i.slot)));

    const depth = d.depthLiveM + score.points * METERS_PER_POINT;
    await finishSlot(tx, i.playerId, i.date, i.slot, depth, i.now);

    return {
      kind: "valid",
      depthM: depth,
      nextSlot: i.slot + 1,
      answer: {
        slot: i.slot,
        status: "valid",
        raw: i.raw,
        display: canonical.display,
        correction: i.correction,
        tier: score.tier,
        points: score.points,
        depthAddedM: score.depthM,
        isPearl,
        share: total ? count / total : 0,
        live: true,
      },
    };
  });
}

async function finishSlot(tx: Tx, playerId: string, date: string, slot: number, depth: number, now: Date) {
  const done = slot >= PROMPTS_PER_DAY;
  await tx
    .update(diveResults)
    .set({
      slotsDone: slot,
      depthLiveM: depth,
      slotStartedAt: null,
      completedAt: done ? now : null,
    })
    .where(and(eq(diveResults.playerId, playerId), eq(diveResults.puzzleDate, date)));
  if (done) {
    const valid = await tx.execute<{ n: string }>(
      sql`select count(*)::text as n from answers where player_id = ${playerId} and puzzle_date = ${date} and status = 'valid'`,
    );
    const p = await tx.execute<{ current_streak: number; best_streak: number; last_complete_date: string | null }>(
      sql`select current_streak, best_streak, last_complete_date::text from players where id = ${playerId} for update`,
    );
    const row = p.rows[0];
    const next = applyCompletedDive(
      { currentStreak: row.current_streak, bestStreak: row.best_streak, lastCompleteDate: row.last_complete_date },
      date,
      Number(valid.rows[0].n) > 0,
    );
    await tx
      .update(players)
      .set({ currentStreak: next.currentStreak, bestStreak: next.bestStreak, lastCompleteDate: next.lastCompleteDate })
      .where(eq(players.id, playerId));
  }
}

async function surfaceInTx(
  tx: Tx,
  s: { playerId: string; date: string; slot: number; depth: number; timedOut: boolean; now: Date },
): Promise<{ kind: "timeout"; answer: Answer; depthM: number; nextSlot: number }> {
  await tx.insert(answers).values({
    playerId: s.playerId,
    puzzleDate: s.date,
    slot: s.slot,
    status: "surfaced",
    rawText: "",
    correction: "none",
    pointsLive: 0,
    timedOut: s.timedOut,
  });
  await finishSlot(tx, s.playerId, s.date, s.slot, s.depth, s.now);
  return { kind: "timeout", depthM: s.depth, nextSlot: s.slot + 1, answer: surfacedAnswer(s.slot) };
}

export function surfacedAnswer(slot: number): Answer {
  return {
    slot,
    status: "surfaced",
    raw: "",
    display: "",
    correction: "none",
    tier: "surfaced",
    points: 0,
    depthAddedM: 0,
    isPearl: false,
    share: 0,
    live: true,
  };
}

/** Surface (skip) the player's current slot for 0 m. Also used when the clock runs out. */
export async function surfaceSlot(
  db: Db,
  playerId: string,
  date: string,
  slot: number,
  now: Date,
  timedOut = false,
): Promise<{ kind: "surfaced"; depthM: number; nextSlot: number; answer: Answer } | { kind: "locked"; reason: string }> {
  return db.transaction(async (tx) => {
    await ensurePlayer(tx, playerId);
    const d = await lockDive(tx, playerId, date);
    if (slot <= d.slotsDone) return { kind: "locked", reason: "You already answered this one." };
    if (slot !== d.slotsDone + 1) return { kind: "locked", reason: "One prompt at a time." };
    const r = await surfaceInTx(tx, { playerId, date, slot, depth: d.depthLiveM, timedOut, now });
    return { kind: "surfaced", depthM: r.depthM, nextSlot: r.nextSlot, answer: r.answer };
  });
}

/** If the running clock expired (player left mid-prompt), surface that slot. */
export async function expireIfNeeded(db: Db, playerId: string, date: string, now: Date): Promise<boolean> {
  const st = await getDiveState(db, playerId, date);
  if (!st || st.slotsDone >= PROMPTS_PER_DAY || !isPastDeadline(st.slotStartedAt, now)) return false;
  const r = await surfaceSlot(db, playerId, date, st.slotsDone + 1, now, true);
  return r.kind === "surfaced";
}

export interface StoredAnswerRow {
  slot: number;
  status: string;
  raw_text: string;
  canonical_id: string | null;
  display: string | null;
  correction: string;
  points_live: number;
  points_final: number | null;
  tier_final: string | null;
  is_pearl: boolean;
  prior: number | null;
  count: number | null;
  players: number | null;
}

export async function getPlayerAnswers(db: Db, playerId: string, date: string): Promise<StoredAnswerRow[]> {
  const r = await db.execute<StoredAnswerRow>(sql`
    select a.slot, a.status, a.raw_text, a.canonical_id, c.display, a.correction, a.points_live, a.points_final,
           a.tier_final, a.is_pearl, c.prior, ac.count, st.players
    from answers a
    left join canonical_answers c on c.id = a.canonical_id
    left join answer_counts ac on ac.puzzle_date = a.puzzle_date and ac.slot = a.slot and ac.canonical_id = a.canonical_id
    left join slot_totals st on st.puzzle_date = a.puzzle_date and st.slot = a.slot
    where a.player_id = ${playerId} and a.puzzle_date = ${date}
    order by a.slot`);
  return r.rows;
}

/** Stored row → API Answer, with the current share. */
export function toAnswer(row: StoredAnswerRow, final: boolean): Answer {
  if (row.status !== "valid") return { ...surfacedAnswer(row.slot), live: !final };
  const count = Number(row.count ?? 0);
  const players = Number(row.players ?? 0);
  const live = scoreAnswer({ count, players, prior: Number(row.prior ?? 0), isPearl: row.is_pearl });
  const points = row.points_final ?? row.points_live;
  return {
    slot: row.slot,
    status: "valid",
    raw: row.raw_text,
    display: row.display ?? row.raw_text,
    correction: row.correction as Correction,
    tier: ((row.tier_final as Tier | null) ?? live.tier) as Tier,
    points,
    depthAddedM: points * METERS_PER_POINT,
    isPearl: row.is_pearl,
    share: players ? count / players : 0,
    live: row.points_final == null,
  };
}
