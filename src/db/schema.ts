import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const prompts = pgTable("prompts", {
  id: text("id").primaryKey(),
  text: text("text").notNull(),
  category: text("category").notNull(),
  difficulty: text("difficulty").notNull(),
  validationRules: text("validation_rules").notNull(),
  answerKind: text("answer_kind").notNull(),
  forbiddenKeys: text("forbidden_keys").array().notNull().default(sql`'{}'::text[]`),
  pearlKey: text("pearl_key"),
  sources: text("sources").array().notNull().default(sql`'{}'::text[]`),
  funFact: text("fun_fact").notNull().default(""),
  contentHash: text("content_hash").notNull().default(""),
  active: boolean("active").notNull().default(true),
  lastUsedOn: date("last_used_on", { mode: "string" }),
});

export const dailyDives = pgTable("daily_dives", {
  puzzleDate: date("puzzle_date", { mode: "string" }).primaryKey(),
  number: integer("number").notNull(),
  status: text("status").notNull().default("live"), // live | final
  finalizedAt: ts("finalized_at"),
});

export const dailyPrompts = pgTable(
  "daily_prompts",
  {
    puzzleDate: date("puzzle_date", { mode: "string" }).notNull(),
    slot: smallint("slot").notNull(),
    promptId: text("prompt_id").notNull().references(() => prompts.id),
  },
  (t) => [primaryKey({ columns: [t.puzzleDate, t.slot] }), uniqueIndex("daily_prompts_date_prompt").on(t.puzzleDate, t.promptId)],
);

export const canonicalAnswers = pgTable(
  "canonical_answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    promptId: text("prompt_id").notNull().references(() => prompts.id),
    key: text("key").notNull(),
    display: text("display").notNull(),
    prior: real("prior").notNull().default(0),
    source: text("source").notNull().default("seed"), // seed | llm | admin
    status: text("status").notNull().default("valid"), // valid | invalid | review
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("canonical_prompt_key").on(t.promptId, t.key)],
);

export const answerAliases = pgTable(
  "answer_aliases",
  {
    promptId: text("prompt_id").notNull().references(() => prompts.id),
    aliasKey: text("alias_key").notNull(),
    canonicalId: uuid("canonical_id").notNull().references(() => canonicalAnswers.id),
    kind: text("kind").notNull().default("seed"), // seed | global | llm | admin
  },
  (t) => [primaryKey({ columns: [t.promptId, t.aliasKey] })],
);

export const verdictCache = pgTable(
  "verdict_cache",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    promptId: text("prompt_id").notNull().references(() => prompts.id),
    inputKey: text("input_key").notNull(),
    rawText: text("raw_text").notNull().default(""),
    verdict: text("verdict").notNull(), // valid | invalid | review
    canonicalId: uuid("canonical_id").references(() => canonicalAnswers.id),
    reason: text("reason").notNull().default(""),
    model: text("model").notNull().default(""),
    confidence: real("confidence").notNull().default(0),
    resolved: boolean("resolved").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("verdict_prompt_key").on(t.promptId, t.inputKey)],
);

export const players = pgTable("players", {
  id: uuid("id").primaryKey(),
  createdAt: ts("created_at").notNull().defaultNow(),
  currentStreak: integer("current_streak").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  lastCompleteDate: date("last_complete_date", { mode: "string" }),
});

export const answers = pgTable(
  "answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    playerId: uuid("player_id").notNull().references(() => players.id),
    puzzleDate: date("puzzle_date", { mode: "string" }).notNull(),
    slot: smallint("slot").notNull(),
    status: text("status").notNull(), // valid | surfaced
    rawText: text("raw_text").notNull().default(""),
    canonicalId: uuid("canonical_id").references(() => canonicalAnswers.id),
    correction: text("correction").notNull().default("none"),
    pointsLive: integer("points_live").notNull().default(0),
    pointsFinal: integer("points_final"),
    tierFinal: text("tier_final"),
    isPearl: boolean("is_pearl").notNull().default(false),
    timedOut: boolean("timed_out").notNull().default(false),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("answers_player_date_slot").on(t.playerId, t.puzzleDate, t.slot),
    index("answers_date_slot").on(t.puzzleDate, t.slot),
  ],
);

export const diveResults = pgTable(
  "dive_results",
  {
    playerId: uuid("player_id").notNull().references(() => players.id),
    puzzleDate: date("puzzle_date", { mode: "string" }).notNull(),
    slotsDone: smallint("slots_done").notNull().default(0),
    depthLiveM: integer("depth_live_m").notNull().default(0),
    depthFinalM: integer("depth_final_m"),
    zoneFinal: text("zone_final"),
    /** When the current slot's 20 s clock started (null until the diver presses Dive). */
    slotStartedAt: ts("slot_started_at"),
    completedAt: ts("completed_at"),
  },
  (t) => [primaryKey({ columns: [t.playerId, t.puzzleDate] }), index("dive_results_date").on(t.puzzleDate)],
);

export const invalidAttempts = pgTable(
  "invalid_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    playerId: uuid("player_id").notNull(),
    puzzleDate: date("puzzle_date", { mode: "string" }).notNull(),
    slot: smallint("slot").notNull(),
    rawText: text("raw_text").notNull(),
    reason: text("reason").notNull(),
    createdAt: ts("created_at").notNull().defaultNow(),
  },
  (t) => [index("invalid_player_slot").on(t.playerId, t.puzzleDate, t.slot)],
);

export const answerCounts = pgTable(
  "answer_counts",
  {
    puzzleDate: date("puzzle_date", { mode: "string" }).notNull(),
    slot: smallint("slot").notNull(),
    canonicalId: uuid("canonical_id").notNull().references(() => canonicalAnswers.id),
    count: integer("count").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.puzzleDate, t.slot, t.canonicalId] })],
);

export const slotTotals = pgTable(
  "slot_totals",
  {
    puzzleDate: date("puzzle_date", { mode: "string" }).notNull(),
    slot: smallint("slot").notNull(),
    players: integer("players").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.puzzleDate, t.slot] })],
);
