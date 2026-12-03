import "server-only";
import { sql } from "drizzle-orm";
import { env } from "@/src/config/env";
import { MODELS } from "@/src/config/models";
import { GLOBAL_ALIASES } from "@/src/content/bank";
import type { EngineCtx, AnswerIndex, LlmValidator } from "@/src/engine/types";
import { createAnthropicValidator } from "@/src/engine/validate-llm";
import type { Db } from "../client";
import { answerAliases, canonicalAnswers, verdictCache } from "../schema";

let cachedValidator: LlmValidator | null | undefined;

/** The Claude validator, or null when ANTHROPIC_API_KEY is not set. */
export function getValidator(): LlmValidator | null {
  if (cachedValidator !== undefined) return cachedValidator;
  const key = env.anthropicKey();
  cachedValidator = key ? createAnthropicValidator(key, MODELS.validator) : null;
  return cachedValidator;
}

/** Real side effects for the engine, backed by Postgres. */
export function dbEngineCtx(db: Db, index: AnswerIndex, llm: LlmValidator | null = getValidator()): EngineCtx {
  return {
    index,
    globalAliases: GLOBAL_ALIASES,
    llm,
    async getVerdict(promptId, key) {
      const r = await db.execute<{ verdict: string; canonical_id: string | null; reason: string }>(
        sql`select verdict, canonical_id, reason from verdict_cache where prompt_id = ${promptId} and input_key = ${key} limit 1`,
      );
      const row = r.rows[0];
      if (!row) return null;
      return { verdict: row.verdict as "valid" | "invalid" | "review", canonicalId: row.canonical_id, reason: row.reason };
    },
    async saveVerdict(promptId, key, v) {
      await db
        .insert(verdictCache)
        .values({
          promptId,
          inputKey: key,
          rawText: v.raw.slice(0, 120),
          verdict: v.verdict,
          canonicalId: v.canonicalId,
          reason: v.reason,
          model: v.model,
          confidence: v.confidence,
        })
        .onConflictDoNothing();
    },
    async linkAlias(promptId, aliasKey, canonicalId) {
      await db.insert(answerAliases).values({ promptId, aliasKey, canonicalId, kind: "llm" }).onConflictDoNothing();
    },
    async createCanonical(promptId, display, key, aliasKeys) {
      const inserted = await db
        .insert(canonicalAnswers)
        .values({ promptId, key, display, prior: 0, source: "llm" })
        .onConflictDoNothing()
        .returning();
      let row = inserted[0];
      if (!row) {
        const r = await db.execute<{ id: string; display: string; prior: number }>(
          sql`select id, display, prior from canonical_answers where prompt_id = ${promptId} and key = ${key}`,
        );
        row = { ...r.rows[0], key } as typeof row;
      }
      if (aliasKeys.length) {
        await db
          .insert(answerAliases)
          .values(aliasKeys.map((k) => ({ promptId, aliasKey: k, canonicalId: row.id, kind: "llm" })))
          .onConflictDoNothing();
      }
      return { id: row.id, key, display: row.display, prior: row.prior };
    },
  };
}
