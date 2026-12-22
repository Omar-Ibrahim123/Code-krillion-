import { EPOCH_DATE } from "@/src/config/game";

const DAY_MS = 86_400_000;

/** UTC date string (YYYY-MM-DD) for an instant. */
export function utcDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const t = Date.parse(date + "T00:00:00Z") + days * DAY_MS;
  return new Date(t).toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / DAY_MS);
}

/** Dive number: #1 on the epoch date. */
export function diveNumber(date: string): number {
  return daysBetween(EPOCH_DATE, date) + 1;
}

/** Next 00:00 UTC after `now`. */
export function nextRollover(now: Date = new Date()): Date {
  return new Date(Date.parse(utcDate(now) + "T00:00:00Z") + DAY_MS);
}

export function isValidDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + "T00:00:00Z")) && utcDate(new Date(s + "T00:00:00Z")) === s;
}
