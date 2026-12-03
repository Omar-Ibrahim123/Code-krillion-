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

/** Smoothed share s = (c + K·p) / (N + K). */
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
  count: number;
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
  const share = smoothedShare(i.count, i.players, i.prior, i.k);
  const points = i.isPearl ? MAX_POINTS : pointsForShare(share);
  return { share, points, tier: tierForShare(share), depthM: points * METERS_PER_POINT };
}

export function zoneForDepth(depthM: number): Zone {
  let z: Zone = "shallows";
  for (const zz of ZONES) if (depthM >= zz.minM) z = zz.zone;
  return z;
}

export function zoneInfo(zone: Zone) {
  return ZONES.find((z) => z.zone === zone) ?? ZONES[0];
}
