import { SurfaceRequestSchema } from "@/src/contracts/api";
import { getDb } from "@/src/db/client";
import { ensureDay } from "@/src/db/queries/content";
import { surfaceSlot } from "@/src/db/queries/dive";
import { utcDate } from "@/src/game/day";
import { error, json, readJson, requestNow } from "@/src/lib/http";
import { getOrCreatePlayerId } from "@/src/player/cookie";

/** Skip the current prompt for 0 m (also what the client sends when the clock runs out). */
export async function POST(req: Request) {
  const raw = (await readJson(req)) as { timeout?: unknown } | null;
  const body = SurfaceRequestSchema.safeParse(raw);
  if (!body.success) return error("Bad request", 400);
  const now = requestNow(req);
  const date = utcDate(now);
  const db = getDb();
  const playerId = await getOrCreatePlayerId();
  await ensureDay(db, date);
  const r = await surfaceSlot(db, playerId, date, body.data.slot, now, raw?.timeout === true);
  if (r.kind === "locked") return json({ status: "locked", reason: r.reason }, 409);
  return json({ status: "surfaced", depthM: r.depthM, nextSlot: r.nextSlot, answer: r.answer, deadlineAt: null });
}
