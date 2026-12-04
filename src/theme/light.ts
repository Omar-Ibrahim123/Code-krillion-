import { MAX_DEPTH_M } from "@/src/config/game";

/** Light level at the surface and at the bottom of the trench. */
export const LIGHT_MAX = 1;
export const LIGHT_MIN = 0.04;
/** Curve exponent: >1 means the first metres lose light fastest (ease-out darkening). */
const LIGHT_EXPONENT = 2.2;

/**
 * Ambient light for a depth: 1.0 at 0 m down to 0.04 at MAX_DEPTH_M (10,800 m).
 * Ease-out: roughly a third of the light is gone by 2,000 m, 83% by 6,500 m.
 * Values (keep src/theme/ocean.css thresholds in sync):
 *   2,000 m → 0.652 (caustics gone), 4,000 m → 0.387, 6,500 m → 0.167 (rays gone), 9,000 m → 0.059.
 */
export function lightForDepth(depthM: number): number {
  if (!Number.isFinite(depthM) || depthM <= 0) return LIGHT_MAX;
  const t = Math.min(1, depthM / MAX_DEPTH_M);
  return LIGHT_MIN + (LIGHT_MAX - LIGHT_MIN) * Math.pow(1 - t, LIGHT_EXPONENT);
}
