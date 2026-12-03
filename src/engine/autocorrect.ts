import { doubleMetaphone } from "double-metaphone";
import { allowedDistance, damerauLevenshtein, jaroWinkler } from "./fuzzy";
import type { AnswerIndex } from "./types";

export type AutocorrectResult =
  | { kind: "none" }
  | { kind: "one"; canonicalId: string; matchedKey: string }
  | { kind: "many"; canonicalIds: string[] };

const EPS = 1e-9;

/**
 * Find the closest accepted key within the allowed edit distance for the
 * input key's length. Ties go to Jaro-Winkler, then Double Metaphone.
 */
export function autocorrect(index: AnswerIndex, key: string): AutocorrectResult {
  const max = allowedDistance(key.length);
  if (max === 0) return { kind: "none" };

  let best = Infinity;
  let cands: { key: string; canonicalId: string }[] = [];
  for (const [k, canonicalId] of index.byKey) {
    // Never correct into a much shorter key (keeps "java" ≠ "javascript" and short keys exact).
    if (k.length <= 4) continue;
    const d = damerauLevenshtein(key, k, max);
    if (d > max || d === 0) continue;
    if (d < best) {
      best = d;
      cands = [{ key: k, canonicalId }];
    } else if (d === best) {
      cands.push({ key: k, canonicalId });
    }
  }
  if (!cands.length) return { kind: "none" };
  const unique = (xs: { canonicalId: string }[]) => [...new Set(xs.map((x) => x.canonicalId))];
  if (unique(cands).length === 1) return { kind: "one", canonicalId: cands[0].canonicalId, matchedKey: cands[0].key };

  // Tie-break 1: Jaro-Winkler.
  const scored = cands.map((c) => ({ ...c, jw: jaroWinkler(key, c.key) }));
  const topJw = Math.max(...scored.map((s) => s.jw));
  let tied = scored.filter((s) => s.jw >= topJw - EPS);
  if (unique(tied).length === 1) return { kind: "one", canonicalId: tied[0].canonicalId, matchedKey: tied[0].key };

  // Tie-break 2: Double Metaphone equality with the input.
  const [p1, p2] = doubleMetaphone(key);
  const phon = tied.filter((t) => {
    const [q1, q2] = doubleMetaphone(t.key);
    return q1 === p1 || (!!p2 && q2 === p2);
  });
  if (phon.length && unique(phon).length === 1) return { kind: "one", canonicalId: phon[0].canonicalId, matchedKey: phon[0].key };
  if (phon.length) tied = phon;
  return { kind: "many", canonicalIds: unique(tied).slice(0, 3) };
}
