import { describe, expect, it } from "vitest";
import bank from "@/content/bank.generated.json";
import type { PromptFile } from "@/src/contracts/prompt";
import { processDive } from "@/src/engine/pipeline";
import { makeIndex, memoryCtx } from "./fixtures";

/** How first-year students would really type it: prompt id → [typed, answer shown]. */
const ANSWERS: Record<string, [string, string][]> = {
  "swe-0001": [["bogo", "Bogosort"], ["heap", "Heapsort"], ["merge", "Merge sort"]],
  "swe-0029": [["chat gpt", "ChatGPT"], ["opus 5.6", "Claude Opus"], ["gpt 6", "GPT-6"], ["gemini 4", "Gemini"]],
  "swe-0105": [["supervised learning", "Supervised learning"], ["knn", "k-nearest neighbors"]],
  "swe-0191": [["wikipedia", "Wikipedia"], ["the internet", "The Internet"], ["humanities last exam", "Humanity's Last Exam"]],
  "swe-0227": [["it lies", "Hallucination"], ["takes jobs", "Job loss"]],
  "swe-0233": [["gpus", "GPU"], ["power", "Electricity"], ["computer", "Computer"]],
  "swe-0235": [["graphics card", "GPU"], ["a100", "NVIDIA A100"], ["5090", "NVIDIA RTX card"]],
  "swe-0242": [["think step by step", "Step by step"], ["say please", "Be polite"]],
  "swe-0244": [["add an element", "Append"], ["sort it", "Sort"], ["loop over it", "Loop through"]],
  "swe-0245": [["make it uppercase", "Uppercase"], ["check if its a palindrome", "Check if palindrome"]],
  "swe-0246": [["dp", "Dynamic programming"], ["break it down", "Divide and conquer"], ["google", "Look it up"]],
  "swe-0247": [["a stack of plates", "Plates"], ["ctrl z", "Undo"], ["browser history", "Browser back button"]],
  "swe-0248": [["facebook friends", "Social network"], ["roads", "Map"]],
  "swe-0249": [["fib", "Fibonacci"], ["towers of hanoi", "Tower of Hanoi"]],
  "swe-0250": [["a star", "A*"], ["dfs", "Depth-first search"]],
  "swe-0251": [["folders", "File system"], ["dom", "HTML"]],
  "swe-0252": [["djikstras", "Dijkstra's algorithm"], ["prims", "Prim's algorithm"]],
  "swe-0253": [["knapsack problem", "Knapsack"], ["stairs", "Climbing stairs"]],
  "swe-0254": [["nfts", "NFTs"], ["robots", "Humanoid robots"], ["ram prices", "RAM shortage"]],
  "swe-0255": [["leet code", "LeetCode"], ["school", "University"]],
  "swe-0256": [["doge", "Dogecoin"], ["eth", "Ethereum"], ["trump", "Trump coin"]],
  "swe-0257": [["neovim", "Neovim"], ["mysql", "MySQL"], ["7zip", "7-Zip"]],
  "swe-0258": [["google+", "Google Plus"], ["bing", "Bing"], ["vision pro", "Apple Vision Pro"]],
};

/** Reasonable-looking answers that are wrong. */
const WRONG: [string, string][] = [
  ["swe-0250", "quicksort"],
  ["swe-0251", "array"],
  ["swe-0252", "binary search"],
  ["swe-0253", "two sum"],
  ["swe-0256", "robux"],
  ["swe-0257", "discord"],
];

const run = (id: string, text: string) => {
  const p = (bank as PromptFile[]).find((x) => x.id === id)!;
  const { ctx } = memoryCtx(makeIndex(p.id, p.text, p.seedAnswers, { forbidden: p.forbidden, pearl: p.pearl }));
  return processDive({ text }, ctx);
};

describe("everyday answers on real questions", () => {
  const rows = Object.entries(ANSWERS).flatMap(([id, xs]) => xs.map(([typed, want]) => [id, typed, want] as const));
  it.each(rows)("%s %s → %s", async (id, typed, want) => {
    expect(await run(id, typed)).toMatchObject({ kind: "valid", display: want });
  });
  it.each(WRONG)("%s rejects %s", async (id, typed) => {
    expect((await run(id, typed)).kind).not.toBe("valid");
  });
  it.each((bank as PromptFile[]).filter((p) => !p.retired).map((p) => [p.id, p] as const))("%s easter egg is typeable", async (id, p) => {
    expect(await run(id, p.pearl)).toMatchObject({ kind: "valid", display: p.pearl });
  });
});
