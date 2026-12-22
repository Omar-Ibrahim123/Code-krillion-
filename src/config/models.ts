/** Claude model IDs. Overridable by env. Check the Anthropic docs before changing. */
export const MODELS = {
  validator: process.env.CLAUDE_VALIDATOR_MODEL || "claude-haiku-5-5",
  seed: process.env.CLAUDE_SEED_MODEL || "claude-sonnet-5-5",
  review: process.env.CLAUDE_REVIEW_MODEL || "claude-opus-5-5",
} as const;
