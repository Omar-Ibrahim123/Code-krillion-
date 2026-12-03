import { replaceProtectedTokens } from "./protected-tokens";

const LEADING_ARTICLE = /^(the|a|an)\s+/;

/**
 * Normalize free text to a comparison key.
 * NFKC → lowercase → protected tokens → drop leading article → strip
 * whitespace and punctuation. Letters and digits of any script survive.
 */
export function normalizeKey(input: string): string {
  let s = input.normalize("NFKC").toLowerCase().trim();
  // Curly quotes and dashes to ASCII before token handling.
  s = s.replace(/[‘’‛′]/g, "'").replace(/[“”″]/g, '"').replace(/[‐-―]/g, "-");
  s = replaceProtectedTokens(s).trim();
  s = s.replace(LEADING_ARTICLE, "");
  // Keep "+" and "#" only when they survived protected tokens (e.g. "c++" already gone).
  s = s.replace(/[^\p{L}\p{N}]+/gu, "");
  return s;
}

/** Trimmed display text with collapsed whitespace. */
export function cleanDisplay(input: string): string {
  return input.normalize("NFKC").replace(/\s+/g, " ").trim();
}

export function wordCount(input: string): number {
  const t = input.trim();
  return t ? t.split(/\s+/).length : 0;
}
