import { MAX_DEPTH_M, ZONES, type Zone } from "@/src/config/game";

export function fmtM(m: number): string {
  return `${Math.round(m).toLocaleString("en-US")} m`;
}

export function fmtNum(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

/** 0:07 style, rounding up so the clock never shows 0:00 while time remains. */
export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** 23:01:42 */
export function fmtHms(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function fmtPct(share: number): string {
  const p = share * 100;
  if (p > 0 && p < 1) return "<1%";
  return `${Math.round(p)}%`;
}

export function zoneInfo(zone: Zone) {
  return ZONES.find((z) => z.zone === zone) ?? ZONES[0];
}

/** One-line verdict; the abyssal one counts the metres left to the trench. */
export function zoneVerdict(zone: Zone, depthM: number): string {
  const z = zoneInfo(zone);
  if (zone === "abyssal") {
    const hadal = ZONES.find((x) => x.zone === "hadal")?.minM ?? MAX_DEPTH_M;
    return `${fmtNum(Math.max(0, hadal - depthM))} m ${z.verdict}`;
  }
  return z.verdict;
}

/** Long date for headings, in UTC. */
export function fmtDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** Accent colour per zone, as CSS colour values (all pass 4.5:1 on the dark panels). */
export const ZONE_ACCENT: Record<Zone, string> = {
  shallows: "#7fe3d6",
  twilight: "#6fc3ff",
  midnight: "#8fb0ff",
  abyssal: "#c3b0ff",
  hadal: "#ffb38a",
};

/** Band fills behind the depth curve and gauge. */
export const ZONE_BAND: Record<Zone, string> = {
  shallows: "rgb(32 110 120 / 0.30)",
  twilight: "rgb(22 80 120 / 0.30)",
  midnight: "rgb(36 44 110 / 0.34)",
  abyssal: "rgb(64 40 120 / 0.30)",
  hadal: "rgb(110 60 40 / 0.26)",
};
