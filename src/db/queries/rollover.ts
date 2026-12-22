import "server-only";
import { sql } from "drizzle-orm";
import { METERS_PER_POINT } from "@/src/config/game";
import { scoreAnswer, zoneForDepth } from "@/src/engine/rarity";
import { applyCompletedDive } from "@/src/game/streaks";
import type { Db } from "../client";

/**
 * Freeze a day's scores. Recomputes every valid answer from the final counts,
 * then each player's final depth and zone, updates streaks and marks the dive
 * final. Pure recomputation, so running it twice changes nothing.
 */
export async function finalizeDay(db: Db, date: string): Promise<{ answers: number }> {
  return db.transaction(async (tx) => {
    const groups = await tx.execute<{ slot: number; canonical_id: string; count: number; players: number; prior: number; is_pearl: boolean }>(sql`
      select ac.slot, ac.canonical_id, ac.count, st.players, c.prior,
             coalesce(c.key = p.pearl_key, false) as is_pearl
      from answer_counts ac
      join slot_totals st on st.puzzle_date = ac.puzzle_date and st.slot = ac.slot
      join canonical_answers c on c.id = ac.canonical_id
      join prompts p on p.id = c.prompt_id
      where ac.puzzle_date = ${date}`);

    let updated = 0;
    for (const g of groups.rows) {
      const s = scoreAnswer({ count: Number(g.count), players: Number(g.players), prior: Number(g.prior), isPearl: !!g.is_pearl });
      const r = await tx.execute(sql`
        update answers set points_final = ${s.points}, tier_final = ${s.tier}
        where puzzle_date = ${date} and slot = ${g.slot} and canonical_id = ${g.canonical_id} and status = 'valid'`);
      updated += r.rowCount ?? 0;
    }
    await tx.execute(sql`
      update answers set points_final = 0, tier_final = 'surfaced'
      where puzzle_date = ${date} and status = 'surfaced'`);

    const sums = await tx.execute<{ player_id: string; total: number }>(sql`
      select player_id, coalesce(sum(points_final), 0)::int as total from answers where puzzle_date = ${date} group by player_id`);
    for (const s of sums.rows) {
      const depth = Number(s.total) * METERS_PER_POINT;
      await tx.execute(sql`
        update dive_results set depth_final_m = ${depth}, zone_final = ${zoneForDepth(depth)}
        where player_id = ${s.player_id} and puzzle_date = ${date}`);
    }

    // Streaks for finished dives. applyCompletedDive ignores a date already counted.
    const finished = await tx.execute<{ player_id: string; valid: number; current_streak: number; best_streak: number; last_complete_date: string | null }>(sql`
      select d.player_id,
             (select count(*) from answers a where a.player_id = d.player_id and a.puzzle_date = d.puzzle_date and a.status = 'valid')::int as valid,
             p.current_streak, p.best_streak, p.last_complete_date::text as last_complete_date
      from dive_results d join players p on p.id = d.player_id
      where d.puzzle_date = ${date} and d.slots_done = 6`);
    for (const f of finished.rows) {
      const prev = { currentStreak: Number(f.current_streak), bestStreak: Number(f.best_streak), lastCompleteDate: f.last_complete_date };
      if (prev.lastCompleteDate && prev.lastCompleteDate >= date) continue;
      const next = applyCompletedDive(prev, date, Number(f.valid) > 0);
      await tx.execute(sql`
        update players set current_streak = ${next.currentStreak}, best_streak = ${next.bestStreak},
               last_complete_date = ${next.lastCompleteDate}
        where id = ${f.player_id}`);
    }

    await tx.execute(sql`update daily_dives set status = 'final', finalized_at = coalesce(finalized_at, now()) where puzzle_date = ${date}`);
    return { answers: updated };
  });
}
