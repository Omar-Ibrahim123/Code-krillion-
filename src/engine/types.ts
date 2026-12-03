/** Engine-level shapes. The engine never touches the db or network directly. */

export interface CanonicalEntry {
  id: string;
  key: string;
  display: string;
  prior: number;
}

/** Everything the engine knows about one prompt's answers. */
export interface AnswerIndex {
  promptId: string;
  promptText: string;
  validationRules: string;
  /** Normalized keys that are never accepted for this prompt. */
  forbidden: ReadonlySet<string>;
  canonicals: ReadonlyMap<string, CanonicalEntry>;
  /** Every accepted key (canonical keys and alias keys) → canonical id. */
  byKey: ReadonlyMap<string, string>;
  pearlId: string | null;
}

export type Correction = "none" | "alias" | "autocorrect" | "llm";

export type EngineResult =
  | { kind: "valid"; canonicalId: string; display: string; correction: Correction; correctedFrom?: string }
  | { kind: "choose"; options: { id: string; display: string }[] }
  | { kind: "invalid"; reason: string; queued?: boolean }
  | { kind: "unavailable"; reason: string };

export type VerdictKind = "valid" | "invalid" | "review";

export interface CachedVerdict {
  verdict: VerdictKind;
  canonicalId: string | null;
  reason: string;
}

export interface LlmVerdict {
  verdict: VerdictKind;
  matches_existing: string | null;
  canonical_display: string | null;
  aliases: string[];
  reason: string;
  confidence: number;
}

export interface LlmValidateArgs {
  promptText: string;
  validationRules: string;
  existing: string[];
  raw: string;
}

export interface LlmValidator {
  readonly model: string;
  validate(args: LlmValidateArgs): Promise<LlmVerdict>;
}

/** Injected side effects. Tests pass fakes. */
export interface EngineCtx {
  index: AnswerIndex;
  /** Global aliases: normalized key → normalized target key. */
  globalAliases: ReadonlyMap<string, string>;
  getVerdict(promptId: string, key: string): Promise<CachedVerdict | null>;
  saveVerdict(promptId: string, key: string, v: CachedVerdict & { model: string; confidence: number; raw: string }): Promise<void>;
  /** Link a new alias key to an existing canonical. */
  linkAlias(promptId: string, aliasKey: string, canonicalId: string): Promise<void>;
  /** Create a canonical answer from an LLM verdict; returns it. */
  createCanonical(promptId: string, display: string, key: string, aliasKeys: string[]): Promise<CanonicalEntry>;
  /** Null when no Anthropic key is configured. */
  llm: LlmValidator | null;
}
