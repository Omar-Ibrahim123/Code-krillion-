import { normalizeKey } from "./normalize";
import type { AnswerIndex, CanonicalEntry } from "./types";

export interface IndexSource {
  promptId: string;
  promptText: string;
  validationRules: string;
  forbidden: string[];
  pearlDisplay: string | null;
  canonicals: { id: string; display: string; prior: number; status?: string }[];
  aliases: { aliasKey: string; canonicalId: string }[];
}

/** Build the per-prompt lookup index. Canonical keys win over alias keys. */
export function buildAnswerIndex(src: IndexSource): AnswerIndex {
  const canonicals = new Map<string, CanonicalEntry>();
  const byKey = new Map<string, string>();
  let pearlId: string | null = null;
  const pearlKey = src.pearlDisplay ? normalizeKey(src.pearlDisplay) : null;
  for (const c of src.canonicals) {
    if (c.status && c.status !== "valid") continue;
    const key = normalizeKey(c.display);
    if (!key) continue;
    const entry: CanonicalEntry = { id: c.id, key, display: c.display, prior: c.prior };
    canonicals.set(c.id, entry);
    if (!byKey.has(key)) byKey.set(key, c.id);
    if (pearlKey && key === pearlKey) pearlId = c.id;
  }
  for (const a of src.aliases) {
    if (!a.aliasKey || byKey.has(a.aliasKey) || !canonicals.has(a.canonicalId)) continue;
    byKey.set(a.aliasKey, a.canonicalId);
  }
  return {
    promptId: src.promptId,
    promptText: src.promptText,
    validationRules: src.validationRules,
    forbidden: new Set(src.forbidden.map(normalizeKey).filter(Boolean)),
    canonicals,
    byKey,
    pearlId,
  };
}

/** Build the global alias map (e.g. js → javascript) from raw JSON. */
export function buildGlobalAliases(raw: Record<string, string>): Map<string, string> {
  const m = new Map<string, string>();
  for (const [from, to] of Object.entries(raw)) {
    const f = normalizeKey(from);
    const t = normalizeKey(to);
    if (f && t && f !== t) m.set(f, t);
  }
  return m;
}

export type LookupHit = { canonicalId: string; viaAlias: boolean };

/** Exact lookup: canonical key, then prompt aliases, then global aliases. */
export function lookupKey(index: AnswerIndex, globals: ReadonlyMap<string, string>, key: string): LookupHit | null {
  const direct = index.byKey.get(key);
  if (direct) {
    const c = index.canonicals.get(direct);
    return { canonicalId: direct, viaAlias: !!c && c.key !== key };
  }
  const target = globals.get(key);
  if (target) {
    const viaGlobal = index.byKey.get(target);
    if (viaGlobal) return { canonicalId: viaGlobal, viaAlias: true };
  }
  return null;
}
