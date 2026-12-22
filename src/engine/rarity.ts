import {
  MAX_POINTS,
  METERS_PER_POINT,
  MIN_POINTS,
  POINTS_SCALE,
  PRIOR_K,
  TIER_CUTOFFS,
  ZONES,
  type Tier,
  type Zone,
} from "@/src/config/game";

/** Smoothed share s = (c + K·p) / (N + K), where c of N other players gave the answer. */
export function smoothedShare(count: number, players: number, prior: number, k = PRIOR_K): number {
  const denom = players + k;
  if (denom <= 0) return 1;
  const s = (count + k * prior) / denom;
  return Math.min(1, Math.max(s, 1e-9));
}

export function pointsForShare(s: number): number {
  const raw = Math.round(-POINTS_SCALE * Math.log2(s));
  return Math.min(MAX_POINTS, Math.max(MIN_POINTS, raw));
}

export function tierForShare(s: number): Tier {
  for (const t of TIER_CUTOFFS) if (s >= t.minShare) return t.tier;
  return "unique";
}

export interface ScoreInput {
  /** Players who gave this answer, the scored player included. */
  count: number;
  /** Players who gave any answer, the scored player included. */
  players: number;
  prior: number;
  isPearl: boolean;
  k?: number;
}

export interface Score {
  share: number;
  points: number;
  tier: Tier;
  depthM: number;
}

/** Score one answer. A pearl always scores MAX_POINTS but keeps its share tier. */
export function scoreAnswer(i: ScoreInput): Score {
  // You are one of the N. Counting yourself would cap every score on a quiet day.
  const share = smoothedShare(Math.max(0, i.count - 1), Math.max(0, i.players - 1), i.prior, i.k);
  const points = i.isPearl ? MAX_POINTS : pointsForShare(share);
  return { share, points, tier: tierForShare(share), depthM: points * METERS_PER_POINT };
}

export function zoneForDepth(depthM: number): Zone {
  let z: Zone = "desktop";
  for (const zz of ZONES) if (depthM >= zz.minM) z = zz.zone;
  return z;
}

export function zoneInfo(zone: Zone) {
  return ZONES.find((z) => z.zone === zone) ?? ZONES[0];
}
