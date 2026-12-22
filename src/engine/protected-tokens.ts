/**
 * Tokens whose punctuation carries meaning. Replaced before punctuation is
 * stripped so C, C++, C# and F# stay distinct. Order matters: longer first.
 */
export const PROTECTED_TOKENS: readonly [RegExp, string][] = [
  [/objective-c\b/g, " objectivec "],
  [/c\+\+/g, " cplusplus "],
  [/(^|[^a-z0-9])c#/g, "$1 csharp "],
  [/(^|[^a-z0-9])f#/g, "$1 fsharp "],
  [/(^|[^a-z0-9])j#/g, "$1 jsharp "],
  [/(^|[^a-z0-9])\.net\b/g, "$1 dotnet "],
  [/\bnode\.js\b/g, " nodejs "],
  [/\bnext\.js\b/g, " nextjs "],
  [/\bnuxt\.js\b/g, " nuxtjs "],
  [/\bvue\.js\b/g, " vue "],
  [/\bdeno\.js\b/g, " deno "],
  [/(^|[^a-z0-9])a\*(?![a-z0-9])/g, "$1 astar "],
  [/(^|[^a-z0-9])d\*(?![a-z0-9])/g, "$1 dstar "],
  [/(^|[^a-z0-9])b\+[ -]?tree/g, "$1 bplustree"],
  [/(^|[^a-z0-9])b\*[ -]?tree/g, "$1 bstartree"],
  [/\bo\(1\)/g, " o1 "],
];

export function replaceProtectedTokens(lower: string): string {
  let s = lower;
  for (const [re, rep] of PROTECTED_TOKENS) s = s.replace(re, rep);
  return s;
}
