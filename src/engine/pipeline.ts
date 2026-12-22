import { INPUT_MAX_CHARS, INPUT_MAX_WORDS, LLM_CONFIDENCE_MIN } from "@/src/config/game";
import { lookupKey } from "./aliases";
import { autocorrect, nearMisses } from "./autocorrect";
import { isAbusive } from "./moderation";
import { cleanDisplay, normalizeKey, wordCount } from "./normalize";
import { LlmVerdictSchema, withTimeout } from "./validate-llm";
import type { EngineCtx, EngineResult } from "./types";

export interface DiveInput {
  text: string;
  noAutocorrect?: boolean;
  /** Canonical id picked from a previous "choose" response. */
  choice?: string;
}

export const REASONS = {
  empty: "Type an answer first.",
  tooLong: `Keep it under ${INPUT_MAX_CHARS} characters.`,
  tooManyWords: `Keep it under ${INPUT_MAX_WORDS + 1} words.`,
  abusive: "Not an answer we can take.",
  forbidden: "Too generic. Name a specific one.",
  notOnList: "Not on our list. Try another.",
  review: "We couldn't verify that one.",
  sonarDown: "The answer checker is down. Try again.",
} as const;

/**
 * The answer pipeline, stages 1-6: guard → normalize → exact/alias →
 * verdict cache → autocorrect → LLM. Lock check and commit happen in the
 * route, inside the dive transaction.
 */
export async function processDive(input: DiveInput, ctx: EngineCtx): Promise<EngineResult> {
  const { index } = ctx;
  const raw = cleanDisplay(input.text);

  // 1. Guard.
  if (!raw) return { kind: "invalid", reason: REASONS.empty };
  if (raw.length > INPUT_MAX_CHARS) return { kind: "invalid", reason: REASONS.tooLong };
  if (wordCount(raw) > INPUT_MAX_WORDS) return { kind: "invalid", reason: REASONS.tooManyWords };

  // 2. Normalize.
  const key = normalizeKey(raw);
  if (!key) return { kind: "invalid", reason: REASONS.empty };
  if (isAbusive(raw, key)) return { kind: "invalid", reason: REASONS.abusive };
  if (index.forbidden.has(key)) return { kind: "invalid", reason: REASONS.forbidden };

  // Explicit pick from an earlier "choose" response: only one of the offered options.
  if (input.choice) {
    const ac = autocorrect(index, key);
    const offered = ac.kind === "many" ? ac.canonicalIds : ac.kind === "none" ? nearMisses(index, key) : [];
    if (offered.includes(input.choice)) {
      const c = index.canonicals.get(input.choice)!;
      return { kind: "valid", canonicalId: c.id, display: c.display, correction: "autocorrect", correctedFrom: raw };
    }
  }

  // 3. Exact and alias lookup.
  const hit = lookupKey(index, ctx.globalAliases, key);
  if (hit) {
    const c = index.canonicals.get(hit.canonicalId)!;
    // "alias" whenever the player's text isn't the canonical name up to case.
    const exact = !hit.viaAlias && raw.toLowerCase() === c.display.toLowerCase();
    return { kind: "valid", canonicalId: c.id, display: c.display, correction: exact ? "none" : "alias" };
  }

  // A rejection for "not on the list" first offers anything it might be a typo of.
  const reject = (reason: string): EngineResult => {
    const ids = input.noAutocorrect || autocorrect(index, key).kind !== "none" ? [] : nearMisses(index, key);
    if (!ids.length) return { kind: "invalid", reason };
    return { kind: "choose", options: ids.map((id) => ({ id, display: index.canonicals.get(id)!.display })) };
  };

  // 4. Verdict cache.
  const cached = await ctx.getVerdict(index.promptId, key);
  if (cached) {
    if (cached.verdict === "valid" && cached.canonicalId) {
      const c = index.canonicals.get(cached.canonicalId);
      if (c) return { kind: "valid", canonicalId: c.id, display: c.display, correction: "llm" };
    }
    if (cached.verdict === "review") return { kind: "invalid", reason: REASONS.review, queued: true };
    if (cached.verdict === "invalid") return reject(cached.reason || REASONS.notOnList);
  }

  // 5. Autocorrect.
  if (!input.noAutocorrect) {
    const ac = autocorrect(index, key);
    if (ac.kind === "one") {
      const c = index.canonicals.get(ac.canonicalId)!;
      return { kind: "valid", canonicalId: c.id, display: c.display, correction: "autocorrect", correctedFrom: raw };
    }
    if (ac.kind === "many") {
      return {
        kind: "choose",
        options: ac.canonicalIds.map((id) => ({ id, display: index.canonicals.get(id)!.display })),
      };
    }
  }

  // 6. LLM validation (optional: without a key, unknown answers are rejected).
  if (!ctx.llm) return reject(REASONS.notOnList);

  let verdict;
  try {
    const out = await withTimeout(
      ctx.llm.validate({
        promptText: index.promptText,
        validationRules: index.validationRules,
        existing: [...index.canonicals.values()].map((c) => c.display),
        raw,
      }),
    );
    verdict = LlmVerdictSchema.parse(out);
  } catch {
    // Timeouts, network errors and malformed output are never cached.
    return { kind: "unavailable", reason: REASONS.sonarDown };
  }

  const model = ctx.llm.model;
  const save = (v: { verdict: "valid" | "invalid" | "review"; canonicalId: string | null; reason: string }) =>
    ctx.saveVerdict(index.promptId, key, { ...v, model, confidence: verdict.confidence, raw });

  if (verdict.verdict === "valid" && verdict.confidence >= LLM_CONFIDENCE_MIN) {
    // Matches an existing answer → alias it.
    if (verdict.matches_existing) {
      const mk = normalizeKey(verdict.matches_existing);
      const target = index.byKey.get(mk);
      if (target) {
        await ctx.linkAlias(index.promptId, key, target);
        await save({ verdict: "valid", canonicalId: target, reason: verdict.reason });
        const c = index.canonicals.get(target)!;
        return { kind: "valid", canonicalId: c.id, display: c.display, correction: "llm" };
      }
    }
    const display = cleanDisplay(verdict.canonical_display || raw).slice(0, INPUT_MAX_CHARS);
    const displayKey = normalizeKey(display);
    const existing = displayKey ? index.byKey.get(displayKey) : undefined;
    if (existing) {
      await ctx.linkAlias(index.promptId, key, existing);
      await save({ verdict: "valid", canonicalId: existing, reason: verdict.reason });
      const c = index.canonicals.get(existing)!;
      return { kind: "valid", canonicalId: c.id, display: c.display, correction: "llm" };
    }
    const aliasKeys = [key, ...verdict.aliases.map(normalizeKey)].filter((k) => k && k !== displayKey && !index.byKey.has(k));
    const created = await ctx.createCanonical(index.promptId, display, displayKey || key, [...new Set(aliasKeys)]);
    await save({ verdict: "valid", canonicalId: created.id, reason: verdict.reason });
    return { kind: "valid", canonicalId: created.id, display: created.display, correction: "llm" };
  }

  if (verdict.verdict === "invalid" && verdict.confidence >= LLM_CONFIDENCE_MIN) {
    const reason = verdict.reason.slice(0, 120) || REASONS.notOnList;
    await save({ verdict: "invalid", canonicalId: null, reason });
    return reject(reason);
  }

  // Review, or low confidence: reject for now and queue for an admin.
  await save({ verdict: "review", canonicalId: null, reason: verdict.reason.slice(0, 200) });
  return { kind: "invalid", reason: REASONS.review, queued: true };
}
