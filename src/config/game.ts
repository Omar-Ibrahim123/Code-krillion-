/** Every tunable game number lives here. Never inline these elsewhere. */

export const PROMPTS_PER_DAY = 6;
/** Slot difficulty, 1-indexed: slots 1-2 easy, 3-4 medium, 5-6 hard. */
export const SLOT_DIFFICULTY = ["easy", "easy", "medium", "medium", "hard", "hard"] as const;

/** Prior strength in the smoothed share s = (c + K·p) / (N + K). */
export const PRIOR_K = 100;
export const MAX_POINTS = 100;
export const MIN_POINTS = 1;
/** points = clamp(round(-POINTS_SCALE · log2 s)) */
export const POINTS_SCALE = 20;
export const METERS_PER_POINT = 18;
export const MAX_DEPTH_M = PROMPTS_PER_DAY * MAX_POINTS * METERS_PER_POINT; // 10,800

export type Tier = "common" | "uncommon" | "rare" | "deep" | "unique";
/** Tier by smoothed share s (lower bound inclusive). Checked top to bottom. */
export const TIER_CUTOFFS: readonly { tier: Tier; minShare: number }[] = [
  { tier: "common", minShare: 0.25 },
  { tier: "uncommon", minShare: 0.1 },
  { tier: "rare", minShare: 0.03 },
  { tier: "deep", minShare: 0.01 },
  { tier: "unique", minShare: 0 },
];

export const TIER_LABEL: Record<Tier | "pearl" | "surfaced", string> = {
  common: "Common",
  uncommon: "Uncommon",
  rare: "Rare",
  deep: "Deep cut",
  unique: "Unique",
  pearl: "Pearl",
  surfaced: "Surfaced",
};

export const TIER_EMOJI: Record<Tier | "pearl" | "surfaced", string> = {
  common: "🐠",
  uncommon: "🦐",
  rare: "🦑",
  deep: "🐙",
  unique: "🪼",
  pearl: "🦪",
  surfaced: "🫧",
};

export type Zone = "shallows" | "twilight" | "midnight" | "abyssal" | "hadal";
/** Zone by total depth (lower bound inclusive). */
export const ZONES: readonly {
  zone: Zone;
  name: string;
  short: string;
  minM: number;
  creature: string;
  verdict: string;
}[] = [
  { zone: "shallows", name: "Sunlit Shallows", short: "Shallows", minM: 0, creature: "tabfish", verdict: "Still in snorkel range." },
  { zone: "twilight", name: "Twilight Reef", short: "Twilight", minM: 2000, creature: "semicolon shrimp", verdict: "The light gave up before you did." },
  { zone: "midnight", name: "Midnight Shelf", short: "Midnight", minM: 4000, creature: "pointer squid", verdict: "Dereferenced the dark. Solid." },
  { zone: "abyssal", name: "Abyssal Plain", short: "Abyssal", minM: 6500, creature: "bracket octopus", verdict: "short of the trench. Respectable." },
  { zone: "hadal", name: "Hadal Trench", short: "Hadal", minM: 9000, creature: "null jelly", verdict: "You touched the bottom." },
];

export const INVALID_TRIES_BEFORE_COOLDOWN = 5;
export const COOLDOWN_MS = 10_000;

export const INPUT_MAX_CHARS = 60;
export const INPUT_MAX_WORDS = 8;

export const LLM_CONFIDENCE_MIN = 0.75;
export const LLM_TIMEOUT_MS = 4_000;

export const RESULTS_BIN_M = 300;
export const RESULTS_MIN_PLAYERS_FOR_CURVE = 20;
export const NO_REPEAT_DAYS = 60;

/** Day 1 of Trench (dive #1). */
export const EPOCH_DATE = "2026-12-03";

/** Seconds a diver has for each prompt. Running out surfaces the prompt for 0 m. */
export const ANSWER_TIME_MS = 20_000;
/** Server-side slack for network latency before a late answer is refused. */
export const ANSWER_GRACE_MS = 2_500;
/** Pause between prompts (sink animation) before the next clock starts. */
export const BETWEEN_PROMPTS_MS = 1_600;
