import type { ResultsResponse } from "@/src/contracts/api";
import { getDb } from "@/src/db/client";
import { getDay } from "@/src/db/queries/content";
import { buildRows, diveStatus, resultsSummary } from "@/src/db/queries/results";
import { RESULTS_MIN_PLAYERS_FOR_CURVE } from "@/src/config/game";
import { projectDay } from "@/src/game/projection";
import { diveNumber, isValidDate, nextRollover, utcDate } from "@/src/game/day";
import { error, json, requestNow } from "@/src/lib/http";
import { getOrCreatePlayerId } from "@/src/player/cookie";

export async function GET(req: Request, ctx: { params: Promise<{ date: string }> }) {
  const { date } = await ctx.params;
  const now = requestNow(req);
  const today = utcDate(now);
  if (!isValidDate(date) || date > today) return error("No run on that date.", 404);
  const db = getDb();
  const playerId = await getOrCreatePlayerId();
  const day = await getDay(db, date);
  if (!day) return error("No run on that date.", 404);
  const status = await diveStatus(db, date);
  const final = status?.final ?? false;
  const summary = await resultsSummary(db, playerId, date, final, today);
  // Today's results stay hidden until the player has finished all 6 prompts.
  if (date === today && !summary.played) return error("Finish today's run first.", 403);
  const rows = await buildRows(db, playerId, date, day, final);
  const guess = summary.players < RESULTS_MIN_PLAYERS_FOR_CURVE ? projectDay(day.map((d) => d.prompt)) : null;
  const body: ResultsResponse = {
    date,
    number: status?.number ?? diveNumber(date),
    final,
    depthM: summary.depthM,
    zone: summary.zone,
    percentile: guess && summary.played ? guess.percentileOf(summary.depthM) : summary.percentile,
    players: summary.players,
    medianM: guess ? guess.medianM : summary.medianM,
    distribution: guess ? { ...summary.distribution, counts: guess.counts } : summary.distribution,
    estimated: !!guess,
    rows: rows.map((r) => ({ ...r, yourAnswer: summary.played || date < today ? r.yourAnswer : null })),
    currentStreak: summary.streak,
    nextRolloverAt: nextRollover(now).toISOString(),
    played: summary.played,
  };
  return json(body);
}
