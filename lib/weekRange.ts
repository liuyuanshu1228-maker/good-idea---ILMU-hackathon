// P3 (Yunxi Kang): the Week tab's "7 days / 30 days" switch (docs/intent/2026-12-05-p3-outside-world.md, R-12 to R-14).
// The last 30 days ending today, not the calendar month. The pick is remembered in localStorage (`lettuce.weekRange`).
import { signalSaved } from "./syncSignal";
export type Range = 7 | 30;

export const RANGE_KEY = "lettuce.weekRange";

export const cleanRange = (x: unknown): Range => (x === 30 || x === "30" ? 30 : 7);

/** 30-day chart: only today and every 7th day before it get a date label (a label on 30 thin bars would overlap). */
export const showDateLabel = (i: number, range: Range): boolean => range === 7 || (range - 1 - i) % 7 === 0;

export function loadRange(): Range {
  if (typeof window === "undefined") return 7;
  try {
    return cleanRange(localStorage.getItem(RANGE_KEY));
  } catch {
    return 7;
  }
}

export function saveRange(r: Range): void {
  try {
    localStorage.setItem(RANGE_KEY, String(r));
    signalSaved();
  } catch {
    // blocked storage: the switch still works for this visit
  }
}
