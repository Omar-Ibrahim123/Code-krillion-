/** Every tunable game number lives here. Never inline these elsewhere. */

export const PROMPTS_PER_DAY = 6;
/** Slot difficulty, 1-indexed: slots 1-2 easy, 3-4 medium, 5-6 hard. */
export const SLOT_DIFFICULTY = ["easy", "easy", "medium", "medium", "hard", "hard"] as const;

/** Prior strength in the smoothed share s = (c + K·p) / (N + K), where c and N leave out the player being scored. */
export const PRIOR_K = 100;
export const MAX_POINTS = 100;
export const MIN_POINTS = 1;
/** points = clamp(round(-POINTS_SCALE · log2 s)): 25% → 22, 10% → 37, 3% → 56, 1% → 73, 0.2% → 99. */
export const POINTS_SCALE = 11;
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
  common: "Boilerplate",
  uncommon: "Textbook",
  rare: "Niche",
  deep: "Arcane",
  unique: "One of a kind",
  pearl: "Easter egg",
  surfaced: "Skipped",
};

export const TIER_EMOJI: Record<Tier | "pearl" | "surfaced", string> = {
  common: "📄",
  uncommon: "📘",
  rare: "🔧",
  deep: "🧙",
  unique: "💎",
  pearl: "🥚",
  surfaced: "⏩",
};

/** Five ways of looking at the same machine, each one rawer. Depth is counted in bytes. */
export type Zone = "desktop" | "editor" | "terminal" | "memory" | "raw";
/** Zone by total depth (lower bound inclusive). `where` finishes "7,344 bytes deep, in ...". */
export const ZONES: readonly { zone: Zone; name: string; where: string; minM: number; verdict: string }[] = [
  { zone: "desktop", name: "Desktop", where: "on the desktop", minM: 0, verdict: "Still up here with the pop-ups." },
  { zone: "editor", name: "Editor", where: "in the editor", minM: 2000, verdict: "You opened the file and saw what was in it." },
  { zone: "terminal", name: "Terminal", where: "in the terminal", minM: 4000, verdict: "No mouse down here." },
  { zone: "memory", name: "Memory", where: "in memory", minM: 6500, verdict: "Nobody comes here unless something is wrong." },
  { zone: "raw", name: "Raw bits", where: "in the raw bits", minM: 9000, verdict: "Segmentation fault (core dumped)" },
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

/** Day 1 (run #1). */
export const EPOCH_DATE = "2026-12-22";

/** Seconds a diver has for each prompt. Running out surfaces the prompt for 0 m. */
export const ANSWER_TIME_MS = 20_000;
/** Server-side slack for network latency before a late answer is refused. */
export const ANSWER_GRACE_MS = 2_500;
/** Pause between prompts (the fall) before the next clock starts. */
export const BETWEEN_PROMPTS_MS = 2_700;
