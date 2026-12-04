import "server-only";
import { sql } from "drizzle-orm";
import type { AdminQueueResponse } from "@/src/contracts/api";
import { normalizeKey } from "@/src/engine/normalize";
import type { Db } from "../client";

export async function adminQueue(db: Db): Promise<AdminQueueResponse> {
  const items = await db.execute<{
    id: string;
    prompt_id: string;
    text: string;
    raw_text: string;
    input_key: string;
    verdict: string;
    reason: string;
    confidence: number;
    created_at: string;
  }>(sql`
    select v.id, v.prompt_id, p.text, v.raw_text, v.input_key, v.verdict, v.reason, v.confidence, v.created_at::text as created_at
    from verdict_cache v join prompts p on p.id = v.prompt_id
    where v.verdict = 'review' and not v.resolved
    order by v.created_at desc limit 200`);
  const promptIds = [...new Set(items.rows.map((r) => r.prompt_id))];
  const canon = promptIds.length
    ? await db.execute<{ id: string; prompt_id: string; display: string }>(sql`
        select id, prompt_id, display from canonical_answers
        where status = 'valid' and prompt_id in (${sql.join(promptIds.map((p) => sql`${p}`), sql`, `)})
        order by display`)
    : { rows: [] as { id: string; prompt_id: string; display: string }[] };
  const freq = await db.execute<{ prompt_id: string; text: string; raw: string; n: number }>(sql`
    select dp.prompt_id, p.text, lower(ia.raw_text) as raw, count(*)::int as n
    from invalid_attempts ia
    join daily_prompts dp on dp.puzzle_date = ia.puzzle_date and dp.slot = ia.slot
    join prompts p on p.id = dp.prompt_id
    where ia.created_at > now() - interval '14 days'
    group by dp.prompt_id, p.text, lower(ia.raw_text)
    having count(*) >= 3
    order by n desc limit 50`);
  return {
    items: items.rows.map((r) => ({
      verdictId: r.id,
      promptId: r.prompt_id,
      promptText: r.text,
      raw: r.raw_text,
      inputKey: r.input_key,
      verdict: r.verdict,
      reason: r.reason,
      confidence: Number(r.confidence),
      createdAt: r.created_at,
      canonicals: canon.rows.filter((c) => c.prompt_id === r.prompt_id).map((c) => ({ id: c.id, display: c.display })),
    })),
    frequentInvalid: freq.rows.map((r) => ({ promptId: r.prompt_id, promptText: r.text, raw: r.raw, count: Number(r.n) })),
  };
}

/** Approve as a new canonical, merge into an existing one, or reject. Future players only. */
export async function adminAct(
  db: Db,
  verdictId: string,
  action: "approve" | "merge" | "reject",
  canonicalId?: string,
): Promise<{ ok: boolean; error?: string }> {
  return db.transaction(async (tx) => {
    const v = await tx.execute<{ prompt_id: string; input_key: string; raw_text: string }>(
      sql`select prompt_id, input_key, raw_text from verdict_cache where id = ${verdictId} for update`,
    );
    const row = v.rows[0];
    if (!row) return { ok: false, error: "not found" };
    if (action === "reject") {
      await tx.execute(sql`update verdict_cache set verdict = 'invalid', reason = 'Not a valid answer.', resolved = true where id = ${verdictId}`);
      return { ok: true };
    }
    let target = canonicalId ?? null;
    if (action === "approve") {
      const display = row.raw_text.trim() || row.input_key;
      const key = normalizeKey(display) || row.input_key;
      const ins = await tx.execute<{ id: string }>(sql`
        insert into canonical_answers (prompt_id, key, display, prior, source, status)
        values (${row.prompt_id}, ${key}, ${display}, 0, 'admin', 'valid')
        on conflict (prompt_id, key) do update set status = 'valid'
        returning id`);
      target = ins.rows[0].id;
    }
    if (!target) return { ok: false, error: "canonicalId required" };
    await tx.execute(sql`
      insert into answer_aliases (prompt_id, alias_key, canonical_id, kind)
      values (${row.prompt_id}, ${row.input_key}, ${target}, 'admin')
      on conflict (prompt_id, alias_key) do update set canonical_id = excluded.canonical_id, kind = 'admin'`);
    await tx.execute(sql`update verdict_cache set verdict = 'valid', canonical_id = ${target}, resolved = true where id = ${verdictId}`);
    return { ok: true };
  });
}
