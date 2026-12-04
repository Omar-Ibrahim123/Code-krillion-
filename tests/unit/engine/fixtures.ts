import { buildAnswerIndex, buildGlobalAliases } from "@/src/engine/aliases";
import { normalizeKey } from "@/src/engine/normalize";
import type { CachedVerdict, EngineCtx, LlmValidateArgs, LlmValidator, LlmVerdict } from "@/src/engine/types";
import globals from "@/content/global-aliases.json";

type Seed = { canonical: string; aliases?: string[]; prior: number };

export function makeIndex(promptId: string, text: string, seeds: Seed[], opts: { forbidden?: string[]; pearl?: string } = {}) {
  const canonicals = seeds.map((s, i) => ({ id: `${promptId}-c${i}`, display: s.canonical, prior: s.prior }));
  const aliases = seeds.flatMap((s, i) => (s.aliases ?? []).map((a) => ({ aliasKey: normalizeKey(a), canonicalId: `${promptId}-c${i}` })));
  return buildAnswerIndex({
    promptId,
    promptText: text,
    validationRules: "test rules",
    forbidden: opts.forbidden ?? [],
    pearlDisplay: opts.pearl ?? null,
    canonicals,
    aliases,
  });
}

export const SORTING = makeIndex(
  "sort",
  "Name a sorting algorithm",
  [
    { canonical: "Quicksort", aliases: ["quick sort", "qsort"], prior: 0.24 },
    { canonical: "Merge sort", aliases: ["mergesort"], prior: 0.18 },
    { canonical: "Bubble sort", prior: 0.2 },
    { canonical: "Heapsort", aliases: ["heap sort"], prior: 0.07 },
    { canonical: "Insertion sort", prior: 0.08 },
    { canonical: "Selection sort", prior: 0.05 },
    { canonical: "Timsort", aliases: ["tim sort"], prior: 0.02 },
    { canonical: "Bogosort", aliases: ["bogo sort", "bogo", "stupid sort"], prior: 0.02 },
    { canonical: "Radix sort", prior: 0.03 },
    { canonical: "Counting sort", prior: 0.02 },
    { canonical: "Shell sort", aliases: ["shellsort"], prior: 0.01 },
    { canonical: "Sleep sort", aliases: ["sleepsort"], prior: 0.005 },
  ],
  { forbidden: ["sort", "sorting", "algorithm", "sorting algorithm"], pearl: "Sleep sort" },
);

export const LANGS = makeIndex("lang", "Name a programming language", [
  { canonical: "C", prior: 0.05 },
  { canonical: "C++", aliases: ["cpp"], prior: 0.06 },
  { canonical: "C#", aliases: ["csharp", "c sharp"], prior: 0.05 },
  { canonical: "F#", prior: 0.005 },
  { canonical: "Go", prior: 0.05 },
  { canonical: "Java", prior: 0.08 },
  { canonical: "JavaScript", prior: 0.12 },
  { canonical: "TypeScript", prior: 0.06 },
  { canonical: "Python", prior: 0.15 },
  { canonical: "Rust", prior: 0.05 },
  { canonical: "Ruby", prior: 0.02 },
  { canonical: "Objective-C", prior: 0.005 },
  { canonical: "Kotlin", prior: 0.02 },
  { canonical: "Haskell", prior: 0.01 },
  { canonical: "Pascal", prior: 0.005 },
  { canonical: "Perl", prior: 0.005 },
]);

export const HTTP = makeIndex("http", "Name an HTTP status code", [
  { canonical: "200 OK", aliases: ["200", "ok"], prior: 0.2 },
  { canonical: "201 Created", aliases: ["201", "created"], prior: 0.03 },
  { canonical: "301 Moved Permanently", aliases: ["301", "moved permanently"], prior: 0.03 },
  { canonical: "404 Not Found", aliases: ["404", "not found"], prior: 0.35 },
  { canonical: "418 I'm a teapot", aliases: ["418", "im a teapot", "i am a teapot", "teapot"], prior: 0.05 },
  { canonical: "500 Internal Server Error", aliases: ["500", "internal server error"], prior: 0.1 },
  { canonical: "502 Bad Gateway", aliases: ["502", "bad gateway"], prior: 0.03 },
  { canonical: "503 Service Unavailable", aliases: ["503", "service unavailable"], prior: 0.03 },
]);

export const GLOBALS = buildGlobalAliases(globals as Record<string, string>);

export class FakeLlm implements LlmValidator {
  readonly model = "fake";
  calls: LlmValidateArgs[] = [];
  constructor(private impl: (a: LlmValidateArgs) => Promise<LlmVerdict> | LlmVerdict) {}
  async validate(a: LlmValidateArgs) {
    this.calls.push(a);
    return this.impl(a);
  }
}

export function memoryCtx(index: EngineCtx["index"], llm: LlmValidator | null = null) {
  const verdicts = new Map<string, CachedVerdict>();
  const created: { display: string; key: string }[] = [];
  const linked: { key: string; canonicalId: string }[] = [];
  const ctx: EngineCtx = {
    index,
    globalAliases: GLOBALS,
    llm,
    async getVerdict(p, k) {
      return verdicts.get(`${p}:${k}`) ?? null;
    },
    async saveVerdict(p, k, v) {
      verdicts.set(`${p}:${k}`, { verdict: v.verdict, canonicalId: v.canonicalId, reason: v.reason });
    },
    async linkAlias(_p, key, canonicalId) {
      linked.push({ key, canonicalId });
    },
    async createCanonical(p, display, key) {
      created.push({ display, key });
      const entry = { id: `${p}-new-${created.length}`, key, display, prior: 0 };
      (index.canonicals as Map<string, typeof entry>).set(entry.id, entry);
      (index.byKey as Map<string, string>).set(key, entry.id);
      return entry;
    },
  };
  return { ctx, verdicts, created, linked };
}
