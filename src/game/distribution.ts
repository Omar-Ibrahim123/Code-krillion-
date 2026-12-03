import { MAX_DEPTH_M, RESULTS_BIN_M } from "@/src/config/game";

/** Histogram of depths in fixed bins from 0 to MAX_DEPTH_M (last bin inclusive). */
export function histogram(depths: number[], binM = RESULTS_BIN_M, maxM = MAX_DEPTH_M): number[] {
  const n = Math.ceil(maxM / binM);
  const counts = new Array<number>(n).fill(0);
  for (const d of depths) {
    const i = Math.min(n - 1, Math.max(0, Math.floor(d / binM)));
    counts[i]++;
  }
  return counts;
}

/** Share of players strictly shallower, ties counted as half. 0..100. */
export function percentile(depths: number[], mine: number): number | null {
  if (!depths.length) return null;
  let below = 0;
  let equal = 0;
  for (const d of depths) {
    if (d < mine) below++;
    else if (d === mine) equal++;
  }
  return Math.round(((below + equal / 2) / depths.length) * 1000) / 10;
}

export function median(depths: number[]): number | null {
  if (!depths.length) return null;
  const s = [...depths].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

/** Gaussian kernel smoothing over bins (sigma in bins). Preserves total mass. */
export function smooth(counts: number[], sigma = 1.6): number[] {
  const radius = Math.ceil(sigma * 3);
  const kernel: number[] = [];
  for (let i = -radius; i <= radius; i++) kernel.push(Math.exp(-(i * i) / (2 * sigma * sigma)));
  const out = counts.map((_, i) => {
    let acc = 0;
    let wsum = 0;
    for (let k = -radius; k <= radius; k++) {
      const j = i + k;
      if (j < 0 || j >= counts.length) continue;
      const w = kernel[k + radius];
      acc += counts[j] * w;
      wsum += w;
    }
    return wsum ? acc / wsum : 0;
  });
  return out;
}
