import { MAX_DEPTH_M, MAX_POINTS, METERS_PER_POINT, PROMPTS_PER_DAY, RESULTS_BIN_M, SLOT_DIFFICULTY } from "@/src/config/game";
import type { PromptFile } from "@/src/contracts/prompt";
import { scoreAnswer } from "@/src/engine/rarity";

/** How often we expect a question to be skipped or timed out. A guess, only used for the estimate. */
const BLANK_RATE = { easy: 0.05, medium: 0.15, hard: 0.35 } as const;
const PROJECTED_PLAYERS = 1000;

export interface Projection {
  /** Expected players per depth bin, out of 1000. */
  counts: number[];
  medianM: number;
  percentileOf(depthM: number): number;
}

/**
 * What the day's depth curve should look like before enough people have played, worked out from the
 * answer priors: each question is a small distribution over points, and the six are convolved.
 */
export function projectDay(prompts: readonly PromptFile[]): Projection {
  let dist = [1];
  prompts.slice(0, PROMPTS_PER_DAY).forEach((p, slot) => {
    const blank = BLANK_RATE[SLOT_DIFFICULTY[slot]];
    const q = new Array<number>(MAX_POINTS + 1).fill(0);
    q[0] = blank;
    const total = p.seedAnswers.reduce((a, s) => a + s.prior, 0) || 1;
    for (const s of p.seedAnswers) {
      const pts = scoreAnswer({ count: 0, players: 0, prior: s.prior, isPearl: s.canonical === p.pearl }).points;
      q[pts] += (1 - blank) * (s.prior / total);
    }
    const next = new Array<number>(dist.length + MAX_POINTS).fill(0);
    dist.forEach((a, i) => {
      if (a) q.forEach((b, j) => (next[i + j] += a * b));
    });
    dist = next;
  });

  const counts = new Array<number>(Math.ceil(MAX_DEPTH_M / RESULTS_BIN_M)).fill(0);
  let acc = 0;
  let medianM = 0;
  dist.forEach((p, pts) => {
    const m = pts * METERS_PER_POINT;
    counts[Math.min(counts.length - 1, Math.floor(m / RESULTS_BIN_M))] += p * PROJECTED_PLAYERS;
    if (acc < 0.5 && acc + p >= 0.5) medianM = m;
    acc += p;
  });
  return {
    counts,
    medianM,
    percentileOf(depthM) {
      const pts = Math.round(depthM / METERS_PER_POINT);
      let below = 0;
      for (let i = 0; i < pts && i < dist.length; i++) below += dist[i];
      return Math.round((below + (dist[pts] ?? 0) / 2) * 1000) / 10;
    },
  };
}
