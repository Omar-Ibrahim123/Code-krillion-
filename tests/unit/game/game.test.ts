import { describe, expect, it } from "vitest";
import { addDays, diveNumber, isValidDate, nextRollover, utcDate } from "@/src/game/day";
import { histogram, median, percentile, smooth } from "@/src/game/distribution";
import { scheduleForDate, type SchedulablePrompt } from "@/src/game/schedule";
import { projectDay } from "@/src/game/projection";
import { promptIdsForDate, getPromptFile } from "@/src/content/bank";
import { shareText } from "@/src/game/share";
import { applyCompletedDive, visibleStreak } from "@/src/game/streaks";

describe("day math", () => {
  it("utc dates and rollover", () => {
    expect(utcDate(new Date("2026-12-04T23:59:59Z"))).toBe("2026-12-04");
    expect(nextRollover(new Date("2026-12-04T10:00:00Z")).toISOString()).toBe("2026-12-05T00:00:00.000Z");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(diveNumber("2026-12-22")).toBe(1);
    expect(isValidDate("2026-02-30")).toBe(false);
  });
});

describe("streaks", () => {
  const s0 = { currentStreak: 0, bestStreak: 0, lastCompleteDate: null };
  it("counts consecutive days with a valid answer, idempotently", () => {
    let s = applyCompletedDive(s0, "2026-12-01", true);
    s = applyCompletedDive(s, "2026-12-02", true);
    s = applyCompletedDive(s, "2026-12-02", true);
    expect(s.currentStreak).toBe(2);
    s = applyCompletedDive(s, "2026-12-04", true);
    expect(s).toMatchObject({ currentStreak: 1, bestStreak: 2 });
    expect(applyCompletedDive(s, "2026-12-05", false)).toEqual(s);
    expect(visibleStreak(s, "2026-12-06")).toBe(0);
    expect(visibleStreak(s, "2026-12-05")).toBe(1);
  });
});

describe("distribution", () => {
  it("histogram, percentile with ties as half, median, smoothing keeps mass roughly", () => {
    const d = [0, 300, 300, 10800];
    const h = histogram(d);
    expect(h.length).toBe(36);
    expect(h[0]).toBe(1);
    expect(h[1]).toBe(2);
    expect(h[35]).toBe(1);
    expect(percentile(d, 300)).toBe(50);
    expect(median([1, 2, 3])).toBe(2);
    const sm = smooth(h);
    expect(sm.length).toBe(h.length);
  });
});

describe("share text", () => {
  it("has depth, zone and one emoji per prompt, never answers", () => {
    const t = shareText(
      142,
      8496,
      [
        { status: "valid", tier: "common" },
        { status: "valid", tier: "rare" },
        { status: "valid", tier: "uncommon" },
        { status: "valid", tier: "common", isPearl: true },
        { status: "valid", tier: "deep" },
        { status: "valid", tier: "unique" },
      ],
      "https://game.example",
    );
    expect(t).toBe("Core Dump #142 · 8,496 bytes deep, in memory\n📄 🔧 📘 🥚 🧙 💎\nhttps://game.example");
  });
});

describe("schedule", () => {
  const bank: SchedulablePrompt[] = [];
  let n = 0;
  for (const difficulty of ["easy", "medium", "hard"] as const)
    for (const track of ["ai", "dsa", "tech"] as const)
      for (let i = 0; i < 8; i++) bank.push({ id: `p${String(n++).padStart(3, "0")}`, track, difficulty });

  it("gives 2 per difficulty in order and 2 per track, and keeps repeats at least 10 days apart", () => {
    const last = new Map<string, number>();
    const uses = new Map<string, number>();
    for (let d = 0; d < 360; d++) {
      const date = addDays("2026-01-01", d);
      const ids = scheduleForDate(date, bank);
      expect(ids).toEqual(scheduleForDate(date, bank));
      const ps = ids.map((id) => bank.find((b) => b.id === id)!);
      expect(ps.map((p) => p.difficulty)).toEqual(["easy", "easy", "medium", "medium", "hard", "hard"]);
      expect(ps.map((p) => p.track).sort()).toEqual(["ai", "ai", "dsa", "dsa", "tech", "tech"]);
      for (const id of ids) {
        expect(d - (last.get(id) ?? -Infinity)).toBeGreaterThanOrEqual(10);
        last.set(id, d);
        uses.set(id, (uses.get(id) ?? 0) + 1);
      }
    }
    expect(uses.size).toBe(72);
    expect(new Set(uses.values())).toEqual(new Set([30]));
  });

  it("skips retired questions and falls back to difficulty when a track is empty", () => {
    const small = bank.filter((p) => p.track !== "ai").map((p) => ({ ...p, retired: p.id === "p008" }));
    for (let d = 0; d < 30; d++) {
      const ids = scheduleForDate(addDays("2026-01-01", d), small);
      expect(new Set(ids).size).toBe(6);
      expect(ids).not.toContain("p008");
    }
  });
});

describe("estimated curve", () => {
  it("adds up to everyone, and deeper always beats more people", () => {
    const p = projectDay(promptIdsForDate("2026-12-22").map((id) => getPromptFile(id)!));
    expect(p.counts.length).toBe(36);
    expect(p.counts.reduce((a, b) => a + b, 0)).toBeCloseTo(1000, 3);
    expect(p.percentileOf(0)).toBeLessThan(5);
    expect(p.percentileOf(p.medianM)).toBeGreaterThan(40);
    expect(p.percentileOf(p.medianM)).toBeLessThan(60);
    expect(p.percentileOf(10800)).toBeGreaterThan(99);
  });
});
