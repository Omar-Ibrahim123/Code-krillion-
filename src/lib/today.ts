import "server-only";
import { PROMPTS_PER_DAY } from "@/src/config/game";
import type { TodayResponse } from "@/src/contracts/api";
import type { Db } from "@/src/db/client";
import { ensureDay } from "@/src/db/queries/content";
import { deadlineOf, expireIfNeeded, getDiveState, getPlayerAnswers, toAnswer } from "@/src/db/queries/dive";
import { diveNumber, nextRollover, utcDate } from "@/src/game/day";

/** Build the Today payload for a player. Expires a clock that ran out while they were away. */
export async function buildToday(db: Db, playerId: string, now: Date): Promise<TodayResponse> {
  const date = utcDate(now);
  const day = await ensureDay(db, date);
  await expireIfNeeded(db, playerId, date, now);
  const st = await getDiveState(db, playerId, date);
  const rows = await getPlayerAnswers(db, playerId, date);
  const done = st?.slotsDone ?? 0;
  const currentSlot = Math.min(done + 1, PROMPTS_PER_DAY + 1);
  const running = !!st?.slotStartedAt && done < PROMPTS_PER_DAY;
  return {
    date,
    number: diveNumber(date),
    currentSlot,
    depthM: st?.depthLiveM ?? 0,
    prompts: day.map(({ slot, prompt }) => {
      const row = rows.find((r) => Number(r.slot) === slot);
      const visible = slot < currentSlot || (slot === currentSlot && running);
      return {
        slot,
        id: prompt.id,
        text: visible ? prompt.text : "",
        category: prompt.category,
        difficulty: prompt.difficulty,
        answer: row ? toAnswer(row, false) : undefined,
      };
    }),
    nextRolloverAt: nextRollover(now).toISOString(),
    started: done > 0 || running,
    deadlineAt: running ? deadlineOf(st!.slotStartedAt)!.toISOString() : null,
    serverNow: now.toISOString(),
  };
}
