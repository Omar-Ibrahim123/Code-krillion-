import { StartRequestSchema } from "@/src/contracts/api";
import { getDb } from "@/src/db/client";
import { ensureDay } from "@/src/db/queries/content";
import { deadlineOf, expireIfNeeded, startSlot } from "@/src/db/queries/dive";
import { utcDate } from "@/src/game/day";
import { error, json, readJson, requestNow } from "@/src/lib/http";
import { getOrCreatePlayerId } from "@/src/player/cookie";

/** Start the 20 s clock for the current prompt and reveal its text. */
export async function POST(req: Request) {
  const body = StartRequestSchema.safeParse(await readJson(req));
  if (!body.success) return error("Bad request", 400);
  const now = requestNow(req);
  const date = utcDate(now);
  const db = getDb();
  const playerId = await getOrCreatePlayerId();
  const day = await ensureDay(db, date);
  await expireIfNeeded(db, playerId, date, now);
  const r = await startSlot(db, playerId, date, body.data.slot, now);
  if (!r.ok) return json({ status: "locked", reason: r.reason }, 409);
  const prompt = day.find((d) => d.slot === body.data.slot)!.prompt;
  return json({ deadlineAt: deadlineOf(r.startedAt)!.toISOString(), serverNow: now.toISOString(), text: prompt.text });
}
