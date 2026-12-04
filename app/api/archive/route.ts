import { sql } from "drizzle-orm";
import type { ArchiveResponse } from "@/src/contracts/api";
import { getPromptFile } from "@/src/content/bank";
import { getDb } from "@/src/db/client";
import { playedDates } from "@/src/db/queries/results";
import { utcDate } from "@/src/game/day";
import { json, requestNow } from "@/src/lib/http";
import { getOrCreatePlayerId } from "@/src/player/cookie";

/** Past dives (before today), newest first. */
export async function GET(req: Request) {
  const db = getDb();
  const playerId = await getOrCreatePlayerId();
  const today = utcDate(requestNow(req));
  const r = await db.execute<{ puzzle_date: string; number: number; ids: string[] }>(sql`
    select d.puzzle_date::text as puzzle_date, d.number, array_agg(dp.prompt_id order by dp.slot) as ids
    from daily_dives d join daily_prompts dp on dp.puzzle_date = d.puzzle_date
    where d.puzzle_date < ${today}
    group by d.puzzle_date, d.number
    order by d.puzzle_date desc limit 120`);
  const played = await playedDates(db, playerId);
  const body: ArchiveResponse = {
    days: r.rows.map((d) => ({
      date: d.puzzle_date,
      number: Number(d.number),
      depthM: played.get(d.puzzle_date) ?? null,
      prompts: d.ids.map((id) => getPromptFile(id)?.text ?? id),
    })),
  };
  return json(body);
}
