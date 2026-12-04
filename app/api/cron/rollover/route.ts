import { env } from "@/src/config/env";
import { getDb } from "@/src/db/client";
import { ensureDay } from "@/src/db/queries/content";
import { clearDistCache } from "@/src/db/queries/results";
import { finalizeDay } from "@/src/db/queries/rollover";
import { addDays, isValidDate, utcDate } from "@/src/game/day";
import { bearerOk } from "@/src/lib/auth";
import { error, json, requestNow } from "@/src/lib/http";

/**
 * Daily rollover (Vercel Cron, 00:00 UTC). Finalizes yesterday (or ?date=),
 * and prepares today's dive. Idempotent.
 */
async function handle(req: Request) {
  if (!bearerOk(req, env.cronSecret())) return error("Unauthorized", 401);
  const now = requestNow(req);
  const url = new URL(req.url);
  const q = url.searchParams.get("date");
  const date = q && isValidDate(q) ? q : addDays(utcDate(now), -1);
  if (date >= utcDate(now)) return error("Can only finalize past days.", 400);
  const db = getDb();
  const r = await finalizeDay(db, date);
  await ensureDay(db, utcDate(now));
  clearDistCache();
  return json({ finalized: date, answers: r.answers });
}

export const GET = handle;
export const POST = handle;
