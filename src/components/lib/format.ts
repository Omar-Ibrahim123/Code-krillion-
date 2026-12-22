import { ZONES, type Zone } from "@/src/config/game";

export function fmtNum(n: number): string {
  return Math.round(n).toLocaleString("en-US");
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

/** Long date for headings, in UTC. */
export function fmtDate(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** One flat colour per zone, taken from the world art. Used for fills, never for text. */
export const ZONE_COLOR: Record<Zone, string> = {
  desktop: "#d9849a",
  editor: "#8f86ff",
  terminal: "#3fbf5c",
  memory: "#5b8cff",
  raw: "#e5432f",
};
