import { DiveRequestSchema, type Answer, type DiveResponse } from "@/src/contracts/api";
import { getDb } from "@/src/db/client";
import { ensureDay, getDay, loadIndex } from "@/src/db/queries/content";
import {
  checkSlotOpen,
  commitValid,
  cooldownRemainingMs,
  ensurePlayer,
  isPastDeadline,
  recordInvalid,
  surfaceSlot,
} from "@/src/db/queries/dive";
import { dbEngineCtx } from "@/src/db/queries/engine-ctx";
import { practiceScore } from "@/src/db/queries/results";
import { processDive } from "@/src/engine/pipeline";
import { utcDate } from "@/src/game/day";
import { error, json, readJson, requestNow } from "@/src/lib/http";
import { clientIp, rateLimit } from "@/src/lib/ratelimit";
import { getOrCreatePlayerId } from "@/src/player/cookie";

function respond(body: DiveResponse, status = 200) {
  return json(body, status);
}

export async function POST(req: Request) {
  const parsed = DiveRequestSchema.safeParse(await readJson(req));
  if (!parsed.success) return error("Bad request", 400);
  const input = parsed.data;
  const playerId = await getOrCreatePlayerId();

  const [byPlayer, byIp] = await Promise.all([rateLimit(`dive:p:${playerId}`, 20), rateLimit(`dive:ip:${clientIp(req)}`, 60)]);
  if (!byPlayer.ok || !byIp.ok) {
    return error("Too many dives. Breathe.", 429, { retryAfterMs: Math.max(byPlayer.retryAfterMs, byIp.retryAfterMs) });
  }

  const now = requestNow(req);
  const today = utcDate(now);
  const db = getDb();

  // Practice mode: a past day, validated and scored against its counts, never stored.
  if (input.practiceDate) {
    if (input.practiceDate >= today) return error("Practice is for past dives.", 400);
    const day = await getDay(db, input.practiceDate);
    const entry = day?.find((d) => d.slot === input.slot);
    if (!entry) return error("No run on that date.", 404);
    const index = await loadIndex(db, entry.prompt);
    const r = await processDive({ text: input.text, noAutocorrect: input.noAutocorrect, choice: input.choice }, dbEngineCtx(db, index));
    if (r.kind === "choose") return respond({ status: "choose", options: r.options });
    if (r.kind === "invalid") return respond({ status: "invalid", reason: r.reason });
    if (r.kind === "unavailable") return respond({ status: "unavailable", reason: r.reason });
    const isPearl = index.pearlId === r.canonicalId;
    const prior = index.canonicals.get(r.canonicalId)?.prior ?? 0;
    const s = await practiceScore(db, input.practiceDate, input.slot, r.canonicalId, prior, isPearl);
    const answer: Answer = {
      slot: input.slot,
      status: "valid",
      raw: input.text,
      display: r.display,
      correction: r.correction,
      tier: s.tier,
      points: s.points,
      depthAddedM: s.depthM,
      isPearl,
      share: s.actualShare,
      live: false,
    };
    return respond({ status: "valid", answer, depthM: s.depthM, nextSlot: input.slot + 1, correctedFrom: r.correctedFrom, deadlineAt: null });
  }

  const day = await ensureDay(db, today);
  const entry = day.find((d) => d.slot === input.slot);
  if (!entry) return error("Bad slot", 400);

  // Lock check first: never spend an LLM call on a closed prompt.
  const open = await checkSlotOpen(db, playerId, today, input.slot);
  if (!open.ok) return respond({ status: "locked", reason: open.reason });
  if (isPastDeadline(open.startedAt, now)) {
    const s = await surfaceSlot(db, playerId, today, input.slot, now, true);
    if (s.kind === "locked") return respond({ status: "locked", reason: s.reason });
    return respond({ status: "timeout", answer: s.answer, depthM: s.depthM, nextSlot: s.nextSlot, deadlineAt: null });
  }
  const wait = await cooldownRemainingMs(db, playerId, today, input.slot, now);
  if (wait > 0) return respond({ status: "cooldown", retryAfterMs: wait });

  const index = await loadIndex(db, entry.prompt);
  const r = await processDive({ text: input.text, noAutocorrect: input.noAutocorrect, choice: input.choice }, dbEngineCtx(db, index));

  if (r.kind === "choose") return respond({ status: "choose", options: r.options });
  if (r.kind === "unavailable") return respond({ status: "unavailable", reason: r.reason });
  if (r.kind === "invalid") {
    await ensurePlayer(db, playerId);
    await recordInvalid(db, playerId, today, input.slot, input.text, r.reason);
    return respond({ status: "invalid", reason: r.reason });
  }

  const c = await commitValid(db, {
    playerId,
    date: today,
    slot: input.slot,
    prompt: entry.prompt,
    index,
    canonicalId: r.canonicalId,
    raw: input.text.trim(),
    correction: r.correction,
    now: requestNow(req),
  });
  if (c.kind === "locked") return respond({ status: "locked", reason: c.reason });
  if (c.kind === "timeout") return respond({ status: "timeout", answer: c.answer, depthM: c.depthM, nextSlot: c.nextSlot, deadlineAt: null });
  return respond({ status: "valid", answer: c.answer, depthM: c.depthM, nextSlot: c.nextSlot, correctedFrom: r.correctedFrom, deadlineAt: null });
}
