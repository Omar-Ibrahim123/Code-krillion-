import { z } from "zod";

export const TierSchema = z.enum(["common", "uncommon", "rare", "deep", "unique"]);
export const AnswerTierSchema = z.union([TierSchema, z.literal("pearl"), z.literal("surfaced")]);
export const CorrectionSchema = z.enum(["none", "alias", "autocorrect", "llm"]);
export const ZoneSchema = z.enum(["desktop", "editor", "terminal", "memory", "raw"]);

export const AnswerSchema = z.object({
  slot: z.number().int().min(1).max(6),
  status: z.enum(["valid", "surfaced"]),
  raw: z.string(),
  display: z.string(),
  correction: CorrectionSchema,
  /** Rarity tier from the share (pearl answers also carry their share tier). */
  tier: z.union([TierSchema, z.literal("surfaced")]),
  points: z.number().int(),
  depthAddedM: z.number().int(),
  isPearl: z.boolean(),
  /** Share of divers who gave this answer (0..1), live or final. */
  share: z.number(),
  live: z.boolean(),
});
export type Answer = z.infer<typeof AnswerSchema>;

export const TodayPromptSchema = z.object({
  slot: z.number().int(),
  id: z.string(),
  /** Hidden ("") for slots after the current one. */
  text: z.string(),
  category: z.string(),
  difficulty: z.string(),
  answer: AnswerSchema.optional(),
});

export const TodayResponseSchema = z.object({
  date: z.string(),
  number: z.number().int(),
  /** 1..6, or 7 when the dive is done. */
  currentSlot: z.number().int(),
  depthM: z.number().int(),
  prompts: z.array(TodayPromptSchema),
  nextRolloverAt: z.string(),
  /** False until the diver presses Dive on the first prompt (starts the clock). */
  started: z.boolean(),
  /** When the current prompt's 20 s clock runs out (ISO), or null if not running. */
  deadlineAt: z.string().nullable(),
  serverNow: z.string(),
});
export type TodayResponse = z.infer<typeof TodayResponseSchema>;

export const SuggestQuerySchema = z.object({
  slot: z.coerce.number().int().min(1).max(6),
  q: z.string().max(80),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
export const SuggestResponseSchema = z.object({ suggestion: z.string().nullable() });

export const DiveRequestSchema = z.object({
  slot: z.number().int().min(1).max(6),
  text: z.string().max(200),
  noAutocorrect: z.boolean().optional(),
  choice: z.string().uuid().optional(),
  /** Practice mode for a past date: validated, never stored. */
  practiceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});
export type DiveRequest = z.infer<typeof DiveRequestSchema>;

export const DiveResponseSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("valid"),
    answer: AnswerSchema,
    depthM: z.number().int(),
    nextSlot: z.number().int(),
    correctedFrom: z.string().optional(),
    deadlineAt: z.string().nullable(),
  }),
  z.object({ status: z.literal("choose"), options: z.array(z.object({ id: z.string(), display: z.string() })) }),
  z.object({ status: z.literal("invalid"), reason: z.string() }),
  z.object({ status: z.literal("locked"), reason: z.string() }),
  z.object({ status: z.literal("cooldown"), retryAfterMs: z.number().int() }),
  z.object({ status: z.literal("unavailable"), reason: z.string() }),
  z.object({
    status: z.literal("timeout"),
    answer: AnswerSchema,
    depthM: z.number().int(),
    nextSlot: z.number().int(),
    deadlineAt: z.string().nullable(),
  }),
]);
export type DiveResponse = z.infer<typeof DiveResponseSchema>;

export const SurfaceRequestSchema = z.object({ slot: z.number().int().min(1).max(6) });
export const SurfaceResponseSchema = z.object({
  status: z.literal("surfaced"),
  depthM: z.number().int(),
  nextSlot: z.number().int(),
  answer: AnswerSchema,
  /** Deadline of the next prompt's clock (ISO), or null when the dive is done. */
  deadlineAt: z.string().nullable(),
});

export const StartRequestSchema = z.object({ slot: z.number().int().min(1).max(6) });
export const StartResponseSchema = z.object({ deadlineAt: z.string(), serverNow: z.string() });
export type SurfaceResponse = z.infer<typeof SurfaceResponseSchema>;

export const ResultsRowSchema = z.object({
  slot: z.number().int(),
  prompt: z.string(),
  category: z.string(),
  yourAnswer: AnswerSchema.nullable(),
  top: z.array(z.object({ display: z.string(), share: z.number(), isPearl: z.boolean() })),
  uniqueCount: z.number().int(),
  players: z.number().int(),
  pearl: z.string(),
  funFact: z.string(),
});
export type ResultsRow = z.infer<typeof ResultsRowSchema>;

export const ResultsResponseSchema = z.object({
  date: z.string(),
  number: z.number().int(),
  final: z.boolean(),
  depthM: z.number().int(),
  zone: ZoneSchema,
  percentile: z.number().nullable(),
  players: z.number().int(),
  medianM: z.number().int().nullable(),
  distribution: z.object({ binStartM: z.number(), binSizeM: z.number(), counts: z.array(z.number()) }),
  /** True while too few people have finished: curve, median and percentile are an estimate from the answer priors. */
  estimated: z.boolean(),
  rows: z.array(ResultsRowSchema),
  currentStreak: z.number().int(),
  nextRolloverAt: z.string(),
  played: z.boolean(),
});
export type ResultsResponse = z.infer<typeof ResultsResponseSchema>;

export const StatsResponseSchema = z.object({
  played: z.number().int(),
  currentStreak: z.number().int(),
  bestStreak: z.number().int(),
  avgDepthM: z.number().int(),
  bestDepthM: z.number().int(),
  zoneCounts: z.record(ZoneSchema, z.number().int()),
  tierCounts: z.record(AnswerTierSchema, z.number().int()),
  last14: z.array(z.object({ date: z.string(), depthM: z.number().int().nullable() })),
});
export type StatsResponse = z.infer<typeof StatsResponseSchema>;

export const ArchiveResponseSchema = z.object({
  days: z.array(z.object({ date: z.string(), number: z.number().int(), depthM: z.number().int().nullable(), prompts: z.array(z.string()) })),
});
export type ArchiveResponse = z.infer<typeof ArchiveResponseSchema>;

export const AdminActionSchema = z.object({
  verdictId: z.string().uuid(),
  action: z.enum(["approve", "merge", "reject"]),
  canonicalId: z.string().uuid().optional(),
});

export const RolloverResponseSchema = z.object({ finalized: z.string(), answers: z.number().int() });

export const ErrorResponseSchema = z.object({ error: z.string(), retryAfterMs: z.number().optional() });

export const PracticeResponseSchema = z.object({
  date: z.string(),
  number: z.number().int(),
  prompts: z.array(z.object({ slot: z.number().int(), id: z.string(), text: z.string(), category: z.string(), difficulty: z.string() })),
});
export type PracticeResponse = z.infer<typeof PracticeResponseSchema>;

export const AdminQueueItemSchema = z.object({
  verdictId: z.string(),
  promptId: z.string(),
  promptText: z.string(),
  raw: z.string(),
  inputKey: z.string(),
  verdict: z.string(),
  reason: z.string(),
  confidence: z.number(),
  createdAt: z.string(),
  canonicals: z.array(z.object({ id: z.string(), display: z.string() })),
});
export const AdminQueueResponseSchema = z.object({
  items: z.array(AdminQueueItemSchema),
  frequentInvalid: z.array(z.object({ promptId: z.string(), promptText: z.string(), raw: z.string(), count: z.number().int() })),
});
export type AdminQueueResponse = z.infer<typeof AdminQueueResponseSchema>;
