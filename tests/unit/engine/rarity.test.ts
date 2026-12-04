import { describe, expect, it } from "vitest";
import { MAX_DEPTH_M } from "@/src/config/game";
import { pointsForShare, scoreAnswer, smoothedShare, tierForShare, zoneForDepth } from "@/src/engine/rarity";

describe("rarity", () => {
  it("log points: 50% → 20, 25% → 40, 10% → 66, 3% → 100", () => {
    expect(pointsForShare(0.5)).toBe(20);
    expect(pointsForShare(0.25)).toBe(40);
    expect(pointsForShare(0.1)).toBe(66);
    expect(pointsForShare(0.03)).toBe(100);
    expect(pointsForShare(1)).toBe(1);
  });

  it("with N = 0 the prior gives sensible first scores", () => {
    const bubble = scoreAnswer({ count: 0, players: 0, prior: 0.2, isPearl: false });
    const tim = scoreAnswer({ count: 0, players: 0, prior: 0.02, isPearl: false });
    expect(bubble.points).toBeLessThan(50);
    expect(tim.points).toBeGreaterThanOrEqual(90);
    // first player's own answer counted
    expect(scoreAnswer({ count: 1, players: 1, prior: 0.2, isPearl: false }).points).toBeLessThan(50);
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
      const noK = scoreAnswer({ count: c, players: 1000, prior: p, isPearl: false, k: 0 }).points;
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
    expect(zoneForDepth(0)).toBe("shallows");
    expect(zoneForDepth(1999)).toBe("shallows");
    expect(zoneForDepth(2000)).toBe("twilight");
    expect(zoneForDepth(3999)).toBe("twilight");
    expect(zoneForDepth(4000)).toBe("midnight");
    expect(zoneForDepth(6499)).toBe("midnight");
    expect(zoneForDepth(6500)).toBe("abyssal");
    expect(zoneForDepth(8999)).toBe("abyssal");
    expect(zoneForDepth(9000)).toBe("hadal");
    expect(zoneForDepth(MAX_DEPTH_M)).toBe("hadal");
  });
});
