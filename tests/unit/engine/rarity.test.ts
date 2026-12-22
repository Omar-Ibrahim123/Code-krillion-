import { describe, expect, it } from "vitest";
import { MAX_DEPTH_M } from "@/src/config/game";
import { pointsForShare, scoreAnswer, smoothedShare, tierForShare, zoneForDepth } from "@/src/engine/rarity";

describe("rarity", () => {
  it("log points: 50% → 11, 25% → 22, 10% → 37, 3% → 56, 0.1% → 100", () => {
    expect(pointsForShare(0.5)).toBe(11);
    expect(pointsForShare(0.25)).toBe(22);
    expect(pointsForShare(0.1)).toBe(37);
    expect(pointsForShare(0.03)).toBe(56);
    expect(pointsForShare(0.001)).toBe(100);
    expect(pointsForShare(1)).toBe(1);
  });

  it("with N = 0 the prior gives sensible first scores", () => {
    const bubble = scoreAnswer({ count: 0, players: 0, prior: 0.2, isPearl: false });
    const tim = scoreAnswer({ count: 0, players: 0, prior: 0.02, isPearl: false });
    expect(bubble.points).toBeLessThan(50);
    expect(tim.points).toBeGreaterThanOrEqual(60);
    // the first player is scored on the prior alone: their own answer doesn't count against them
    expect(scoreAnswer({ count: 1, players: 1, prior: 0.002, isPearl: false }).points).toBe(99);
  });

  it("with N = 1000 the prior moves no realistic score by more than 15 points", () => {
    for (const [c, p] of [
      [250, 0.24],
      [200, 0.2],
      [80, 0.07],
      [20, 0.02],
      [5, 0.005],
      [1, 0.0],
      [150, 0.05],
    ] as const) {
      const withK = scoreAnswer({ count: c, players: 1000, prior: p, isPearl: false }).points;
      const noK = scoreAnswer({ count: c, players: 1000, prior: p, isPearl: false, k: 1e-6 }).points;
      expect(Math.abs(withK - noK)).toBeLessThanOrEqual(15);
    }
  });

  it("pearl always scores 100, even when most common", () => {
    const s = scoreAnswer({ count: 900, players: 1000, prior: 0.3, isPearl: true });
    expect(s.points).toBe(100);
    expect(s.depthM).toBe(1800);
    expect(s.tier).toBe("common");
  });

  it("tiers by smoothed share", () => {
    expect(tierForShare(0.3)).toBe("common");
    expect(tierForShare(0.25)).toBe("common");
    expect(tierForShare(0.2)).toBe("uncommon");
    expect(tierForShare(0.05)).toBe("rare");
    expect(tierForShare(0.02)).toBe("deep");
    expect(tierForShare(0.005)).toBe("unique");
  });

  it("smoothed share", () => {
    expect(smoothedShare(0, 0, 0.5)).toBeCloseTo(0.5);
    expect(smoothedShare(10, 100, 0)).toBeCloseTo(0.05);
  });

  it("zones at every boundary", () => {
    expect(zoneForDepth(0)).toBe("desktop");
    expect(zoneForDepth(1999)).toBe("desktop");
    expect(zoneForDepth(2000)).toBe("editor");
    expect(zoneForDepth(3999)).toBe("editor");
    expect(zoneForDepth(4000)).toBe("terminal");
    expect(zoneForDepth(6499)).toBe("terminal");
    expect(zoneForDepth(6500)).toBe("memory");
    expect(zoneForDepth(8999)).toBe("memory");
    expect(zoneForDepth(9000)).toBe("raw");
    expect(zoneForDepth(MAX_DEPTH_M)).toBe("raw");
  });
});
