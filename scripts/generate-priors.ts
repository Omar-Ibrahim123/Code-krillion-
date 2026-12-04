/**
 * Ask Claude (CLAUDE_SEED_MODEL, default claude-sonnet-5-5) to propose seed
 * answers, aliases and priors for one prompt, and merge them into its file for
 * a human to review. Never overwrites existing entries.
 *   ANTHROPIC_API_KEY=... npx tsx scripts/generate-priors.ts swe-0001
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { MODELS } from "../src/config/models";
import { PromptFileSchema } from "../src/contracts/prompt";
import { normalizeKey } from "../src/engine/normalize";

const Proposal = z.object({
  answers: z.array(z.object({ canonical: z.string(), aliases: z.array(z.string()), popularity: z.number() })),
});

async function main() {
  const id = process.argv[2];
  if (!id) throw new Error("usage: generate-priors.ts <prompt-id>");
  const path = join(process.cwd(), "content", "prompts", `${id}.json`);
  const file = PromptFileSchema.parse(JSON.parse(readFileSync(path, "utf8")));
  const client = new Anthropic();
  const res = await client.messages.parse({
    model: MODELS.seed,
    max_tokens: 16000,
    output_config: { format: zodOutputFormat(Proposal) },
    messages: [
      {
        role: "user",
        content: `We run a trivia game for software engineers. Prompt: "${file.text}". Rules: ${file.validationRules}
List up to 200 valid answers, from the most obvious to the most obscure, with their common alternative spellings as aliases.
For each give popularity: your estimate of the share of developers who would name it first (numbers summing to about 1).
Use public familiarity signals you know of (Wikipedia page views, Stack Overflow tag counts, GitHub topics) to calibrate.
Only real, verifiable answers.`,
      },
    ],
  });
  const proposal = res.parsed_output;
  if (!proposal) throw new Error(`no proposal (stop_reason ${res.stop_reason})`);
  const total = proposal.answers.reduce((a, x) => a + Math.max(0, x.popularity), 0) || 1;
  const have = new Set(file.seedAnswers.flatMap((s) => [s.canonical, ...s.aliases].map(normalizeKey)));
  const existingSum = file.seedAnswers.reduce((a, s) => a + s.prior, 0);
  const budget = Math.max(0, 0.9 - existingSum);
  const fresh = proposal.answers.filter((a) => !have.has(normalizeKey(a.canonical)));
  const freshTotal = fresh.reduce((a, x) => a + Math.max(0, x.popularity), 0) / total || 1;
  const scale = Math.min(1, budget / freshTotal);
  for (const a of fresh) {
    file.seedAnswers.push({
      canonical: a.canonical,
      aliases: a.aliases.filter((x) => !have.has(normalizeKey(x))),
      prior: Math.round((Math.max(0, a.popularity) / total) * scale * 10000) / 10000,
    });
    have.add(normalizeKey(a.canonical));
  }
  writeFileSync(path, JSON.stringify(file, null, 2) + "\n");
  console.log(`${id}: added ${fresh.length} answers for review (existing entries untouched)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
