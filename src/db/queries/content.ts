import "server-only";
import { createHash } from "node:crypto";
import { and, eq, inArray, sql } from "drizzle-orm";
import { getPromptFile, promptIdsForDate } from "@/src/content/bank";
import type { PromptFile } from "@/src/contracts/prompt";
import { buildAnswerIndex } from "@/src/engine/aliases";
import { normalizeKey } from "@/src/engine/normalize";
import type { AnswerIndex } from "@/src/engine/types";
import { diveNumber } from "@/src/game/day";
import type { Db } from "../client";
import { answerAliases, canonicalAnswers, dailyDives, dailyPrompts, prompts } from "../schema";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type DbOrTx = Db | Tx;

function hashPrompt(p: PromptFile): string {
  return createHash("sha1").update(JSON.stringify(p)).digest("hex");
}

/**
 * Upsert a prompt file into the db: the prompt row, its seed canonical answers
 * and aliases. Skips work when the content hash is unchanged. Never deletes
 * llm/admin answers.
 */
export async function syncPrompt(db: DbOrTx, p: PromptFile): Promise<void> {
  const hash = hashPrompt(p);
  const existing = await db.select({ h: prompts.contentHash }).from(prompts).where(eq(prompts.id, p.id));
  if (existing[0]?.h === hash) return;

  await db
    .insert(prompts)
    .values({
      id: p.id,
      text: p.text,
      category: p.category,
      difficulty: p.difficulty,
      validationRules: p.validationRules,
      answerKind: p.answerKind,
      forbiddenKeys: p.forbidden.map(normalizeKey).filter(Boolean),
      pearlKey: normalizeKey(p.pearl),
      sources: p.sources,
      funFact: p.funFact,
      contentHash: hash,
    })
    .onConflictDoUpdate({
      target: prompts.id,
      set: {
        text: p.text,
        category: p.category,
        difficulty: p.difficulty,
        validationRules: p.validationRules,
        answerKind: p.answerKind,
        forbiddenKeys: p.forbidden.map(normalizeKey).filter(Boolean),
        pearlKey: normalizeKey(p.pearl),
        sources: p.sources,
        funFact: p.funFact,
        contentHash: hash,
      },
    });

  const seen = new Set<string>();
  const rows = p.seedAnswers
    .map((s) => ({ promptId: p.id, key: normalizeKey(s.canonical), display: s.canonical, prior: s.prior, source: "seed" }))
    .filter((r) => r.key && !seen.has(r.key) && seen.add(r.key));
  if (rows.length) {
    await db
      .insert(canonicalAnswers)
      .values(rows)
      .onConflictDoUpdate({
        target: [canonicalAnswers.promptId, canonicalAnswers.key],
        set: { display: sql`excluded.display`, prior: sql`excluded.prior`, source: sql`'seed'`, status: sql`'valid'` },
      });
  }
  const ids = await db
    .select({ id: canonicalAnswers.id, key: canonicalAnswers.key })
    .from(canonicalAnswers)
    .where(eq(canonicalAnswers.promptId, p.id));
  const idByKey = new Map(ids.map((r) => [r.key, r.id]));
  const aliasRows: { promptId: string; aliasKey: string; canonicalId: string; kind: string }[] = [];
  const aliasSeen = new Set<string>();
  for (const s of p.seedAnswers) {
    const cid = idByKey.get(normalizeKey(s.canonical));
    if (!cid) continue;
    for (const a of s.aliases) {
      const k = normalizeKey(a);
      if (!k || idByKey.has(k) || aliasSeen.has(k)) continue;
      aliasSeen.add(k);
      aliasRows.push({ promptId: p.id, aliasKey: k, canonicalId: cid, kind: "seed" });
    }
  }
  for (let i = 0; i < aliasRows.length; i += 500) {
    await db
      .insert(answerAliases)
      .values(aliasRows.slice(i, i + 500))
      .onConflictDoUpdate({
        target: [answerAliases.promptId, answerAliases.aliasKey],
        set: { canonicalId: sql`excluded.canonical_id`, kind: sql`'seed'` },
        where: sql`${answerAliases.kind} = 'seed'`,
      });
  }
}

export interface DayPrompt {
  slot: number;
  prompt: PromptFile;
}

/** Make sure the dive for `date` exists (dive row, 6 prompts, prompt content). Idempotent. */
export async function ensureDay(db: Db, date: string): Promise<DayPrompt[]> {
  const rows = await db
    .select({ slot: dailyPrompts.slot, promptId: dailyPrompts.promptId })
    .from(dailyPrompts)
    .where(eq(dailyPrompts.puzzleDate, date))
    .orderBy(dailyPrompts.slot);

  if (rows.length === 6) {
    const out = rows.map((r) => ({ slot: r.slot, prompt: getPromptFile(r.promptId)! })).filter((r) => r.prompt);
    // Keep prompt content fresh after a content change (cheap when unchanged).
    for (const r of out) await syncPrompt(db, r.prompt);
    return out;
  }

  const ids = promptIdsForDate(date);
  const files = ids.map((id) => getPromptFile(id)!);
  for (const f of files) await syncPrompt(db, f);
  await db.transaction(async (tx) => {
    await tx.insert(dailyDives).values({ puzzleDate: date, number: diveNumber(date) }).onConflictDoNothing();
    await tx
      .insert(dailyPrompts)
      .values(ids.map((promptId, i) => ({ puzzleDate: date, slot: i + 1, promptId })))
      .onConflictDoNothing();
    await tx.update(prompts).set({ lastUsedOn: date }).where(inArray(prompts.id, ids));
  });
  // Re-read in case another request won the race with a different schedule.
  const final = await db
    .select({ slot: dailyPrompts.slot, promptId: dailyPrompts.promptId })
    .from(dailyPrompts)
    .where(eq(dailyPrompts.puzzleDate, date))
    .orderBy(dailyPrompts.slot);
  return final.map((r) => ({ slot: r.slot, prompt: getPromptFile(r.promptId)! }));
}

/** Read-only: the dive's prompts if it exists. */
export async function getDay(db: Db, date: string): Promise<DayPrompt[] | null> {
  const rows = await db
    .select({ slot: dailyPrompts.slot, promptId: dailyPrompts.promptId })
    .from(dailyPrompts)
    .where(eq(dailyPrompts.puzzleDate, date))
    .orderBy(dailyPrompts.slot);
  if (rows.length !== 6) return null;
  return rows.map((r) => ({ slot: r.slot, prompt: getPromptFile(r.promptId)! }));
}

/** Load the engine index for one prompt from the db. */
export async function loadIndex(db: DbOrTx, p: PromptFile): Promise<AnswerIndex> {
  const [cs, as] = await Promise.all([
    db
      .select({ id: canonicalAnswers.id, display: canonicalAnswers.display, prior: canonicalAnswers.prior, status: canonicalAnswers.status })
      .from(canonicalAnswers)
      .where(eq(canonicalAnswers.promptId, p.id)),
    db
      .select({ aliasKey: answerAliases.aliasKey, canonicalId: answerAliases.canonicalId })
      .from(answerAliases)
      .where(eq(answerAliases.promptId, p.id)),
  ]);
  return buildAnswerIndex({
    promptId: p.id,
    promptText: p.text,
    validationRules: p.validationRules,
    forbidden: p.forbidden,
    pearlDisplay: p.pearl,
    canonicals: cs,
    aliases: as,
  });
}

export async function getCanonical(db: DbOrTx, promptId: string, id: string) {
  const r = await db
    .select()
    .from(canonicalAnswers)
    .where(and(eq(canonicalAnswers.promptId, promptId), eq(canonicalAnswers.id, id)));
  return r[0] ?? null;
}
