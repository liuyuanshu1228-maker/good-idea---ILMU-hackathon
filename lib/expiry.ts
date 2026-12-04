// Member 1 (Pantry): "use soon" logic. Plain functions, no React, so they are easy to test.
import type { PantryItem } from "./storage";

export type Urgency = "red" | "yellow" | "green" | "unknown";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today's date in the user's own time zone, as "YYYY-MM-DD". */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** "YYYY-MM-DD" plus n days, as "YYYY-MM-DD". */
export function addDays(dateISO: string, n: number): string {
  const t = Date.parse(`${dateISO}T00:00:00Z`) + n * DAY_MS;
  return new Date(t).toISOString().slice(0, 10);
}

/**
 * Whole days from `today` until `expiresOn`.
 * 0 = expires today, negative = already expired, null = no date or a bad date.
 * Both dates are read as UTC midnight, so time zones and daylight saving can't shift the answer.
 */
export function daysLeft(expiresOn: string | null, today: string = todayISO()): number | null {
  if (!expiresOn) return null;
  const end = Date.parse(`${expiresOn}T00:00:00Z`);
  const start = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(end) || Number.isNaN(start)) return null;
  return Math.round((end - start) / DAY_MS);
}

/** 🔴 ≤2 days (or expired), 🟡 ≤5 days, 🟢 later, ⚪ no date. Rules from docs/product/product-plan.md (P0). */
export function urgency(item: Pick<PantryItem, "expiresOn">, today: string = todayISO()): Urgency {
  const d = daysLeft(item.expiresOn, today);
  if (d === null) return "unknown";
  if (d <= 2) return "red";
  if (d <= 5) return "yellow";
  return "green";
}

export const URGENCY_EMOJI: Record<Urgency, string> = {
  red: "🔴",
  yellow: "🟡",
  green: "🟢",
  unknown: "⚪",
};

export type ExpiryKind =
  | { kind: "noDate" }
  | { kind: "expired"; n: number } // n days ago, n >= 2
  | { kind: "expiredYesterday" }
  | { kind: "today" }
  | { kind: "tomorrow" }
  | { kind: "inDays"; n: number }; // n >= 2

/** Which label to show. The words themselves live in lib/i18n/pantry.ts (EN / BM / 中文). */
export function expiryKind(expiresOn: string | null, today: string = todayISO()): ExpiryKind {
  const d = daysLeft(expiresOn, today);
  if (d === null) return { kind: "noDate" };
  if (d < -1) return { kind: "expired", n: -d };
  if (d === -1) return { kind: "expiredYesterday" };
  if (d === 0) return { kind: "today" };
  if (d === 1) return { kind: "tomorrow" };
  return { kind: "inDays", n: d };
}

/**
 * Soonest expiry first, items with no date last. Ties keep name order (A→Z).
 * Returns a new array; the input is not changed.
 */
export function sortByExpiry<T extends Pick<PantryItem, "expiresOn" | "name">>(
  items: T[],
  today: string = todayISO(),
): T[] {
  return [...items].sort((a, b) => {
    const da = daysLeft(a.expiresOn, today);
    const db = daysLeft(b.expiresOn, today);
    if (da === null && db !== null) return 1;
    if (db === null && da !== null) return -1;
    if (da !== null && db !== null && da !== db) return da - db;
    return a.name.localeCompare(b.name);
  });
}
