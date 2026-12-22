import { SuggestQuerySchema } from "@/src/contracts/api";
import { GLOBAL_ALIASES } from "@/src/content/bank";
import { getDb } from "@/src/db/client";
import { ensureDay, getDay, loadIndex } from "@/src/db/queries/content";
import { getDiveState } from "@/src/db/queries/dive";
import { lookupKey } from "@/src/engine/aliases";
import { autocorrect, nearMisses } from "@/src/engine/autocorrect";
import { cleanDisplay, normalizeKey } from "@/src/engine/normalize";
import { utcDate } from "@/src/game/day";
import { error, json, requestNow } from "@/src/lib/http";
import { rateLimit } from "@/src/lib/ratelimit";
import { getOrCreatePlayerId } from "@/src/player/cookie";

/** Autocorrect preview while typing. Stages 1-5 only: no LLM, no writes. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = SuggestQuerySchema.safeParse({ slot: url.searchParams.get("slot"), q: url.searchParams.get("q") ?? "", date: url.searchParams.get("date") ?? undefined });
  if (!q.success) return json({ suggestion: null });
  const playerId = await getOrCreatePlayerId();
  const rl = await rateLimit(`suggest:${playerId}`, 60);
  if (!rl.ok) return error("Slow down.", 429, { retryAfterMs: rl.retryAfterMs });

  const now = requestNow(req);
  const db = getDb();
  const date = q.data.date && q.data.date < utcDate(now) ? q.data.date : utcDate(now);
  const day = date === utcDate(now) ? await ensureDay(db, date) : await getDay(db, date);
  const entry = day?.find((d) => d.slot === q.data.slot);
  if (!entry) return json({ suggestion: null });
  // Today: only for the prompt the player is actually on.
  if (date === utcDate(now)) {
    const st = await getDiveState(db, playerId, date);
    if ((st?.slotsDone ?? 0) + 1 !== q.data.slot || !st?.slotStartedAt) return json({ suggestion: null });
  }
  const raw = cleanDisplay(q.data.q);
  const key = normalizeKey(raw);
  if (key.length < 3 || raw.length > 60) return json({ suggestion: null });
  const index = await loadIndex(db, entry.prompt);
  if (index.forbidden.has(key) || lookupKey(index, GLOBAL_ALIASES, key)) return json({ suggestion: null });
  const ac = autocorrect(index, key);
  const near = ac.kind === "none" && key.length >= 5 ? nearMisses(index, key) : [];
  const id = ac.kind === "one" ? ac.canonicalId : near.length === 1 ? near[0] : null;
  return json({ suggestion: id ? index.canonicals.get(id)!.display : null });
}
