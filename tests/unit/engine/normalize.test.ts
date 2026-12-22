import { describe, expect, it } from "vitest";
import { normalizeKey } from "@/src/engine/normalize";
import { allowedDistance, damerauLevenshtein, jaroWinkler } from "@/src/engine/fuzzy";

describe("normalizeKey", () => {
  it.each([
    ["Quick-Sort ", "quicksort"],
    ["quick sort", "quicksort"],
    ["QuickSort", "quicksort"],
    ["c++", "cplusplus"],
    ["B+ tree", "bplustree"],
    ["b+-tree", "bplustree"],
    ["B* tree", "bstartree"],
    ["B-tree", "btree"],
    ["C#", "csharp"],
    ["F#", "fsharp"],
    ["c", "c"],
    [".NET", "dotnet"],
    ["Node.js", "nodejs"],
    ["Next.js", "nextjs"],
    ["vue.js", "vue"],
    ["Objective-C", "objectivec"],
    ["A*", "astar"],
    ["A* search", "astarsearch"],
    ["The Linux kernel", "linuxkernel"],
    ["an apple", "apple"],
    ["“quoted”", "quoted"],
    ["ｑｕｉｃｋ", "quick"],
    ["418 I'm a teapot", "418imateapot"],
    ["git-bisect", "gitbisect"],
    ["O(n log n)", "onlogn"],
  ])("%s → %s", (i, o) => expect(normalizeKey(i)).toBe(o));
});

describe("fuzzy", () => {
  it("damerau-levenshtein counts a transposition as one edit", () => {
    expect(damerauLevenshtein("quicksrot", "quicksort")).toBe(1);
    expect(damerauLevenshtein("kitten", "sitting")).toBe(3);
    expect(damerauLevenshtein("", "abc")).toBe(3);
  });
  it("jaro-winkler", () => {
    expect(jaroWinkler("martha", "marhta")).toBeCloseTo(0.961, 2);
    expect(jaroWinkler("abc", "abc")).toBe(1);
  });
  it("allowed distance by key length", () => {
    expect([1, 4, 5, 8, 9, 20].map(allowedDistance)).toEqual([0, 0, 1, 1, 2, 2]);
  });
});
