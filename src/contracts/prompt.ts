import { z } from "zod";

export const CATEGORIES = [
  "algorithms",
  "cs-basics",
  "languages",
  "web",
  "tools",
  "databases",
  "cloud-devops",
  "security",
  "systems",
  "networking",
  "design",
  "practice",
  "history",
  "data-ai",
] as const;

export const DifficultySchema = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

/** The three themes. Every day has two questions from each. */
export const TRACKS = ["ai", "dsa", "tech"] as const;
export type Track = (typeof TRACKS)[number];

export const SeedAnswerSchema = z.object({
  canonical: z.string().min(1).max(80),
  aliases: z.array(z.string().min(1).max(80)).default([]),
  prior: z.number().min(0).max(1),
});

export const PromptFileSchema = z
  .object({
    id: z.string().regex(/^swe-\d{4}$/),
    text: z.string().min(5).max(120),
    category: z.enum(CATEGORIES),
    difficulty: DifficultySchema,
    track: z.enum(TRACKS).default("tech"),
    answerKind: z.string().min(1),
    validationRules: z.string().min(10),
    forbidden: z.array(z.string()).default([]),
    seedAnswers: z.array(SeedAnswerSchema).min(5),
    pearl: z.string().min(1),
    sources: z.array(z.string()).default([]),
    funFact: z.string().default(""),
    /** Never scheduled again, but kept so days that already used it still work. */
    retired: z.boolean().default(false),
  })
  .superRefine((p, ctx) => {
    const sum = p.seedAnswers.reduce((a, s) => a + s.prior, 0);
    if (sum > 0.9 + 1e-9) ctx.addIssue({ code: "custom", message: `priors sum to ${sum.toFixed(3)} > 0.9` });
    if (!p.seedAnswers.some((s) => s.canonical === p.pearl))
      ctx.addIssue({ code: "custom", message: `pearl "${p.pearl}" is not a seed answer` });
  });

export type PromptFile = z.infer<typeof PromptFileSchema>;

export const ScheduleSchema = z.record(
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  z.array(z.string()).length(6),
);
