// Meal history calendar on the Week tab (Isaac, 6 Dec): a month grid that marks the days with food logged, and a day
// view with what was eaten per meal and that day's nutrition totals. Plain functions here (easy to test); the screen
// is components/week/MealCalendar.tsx. Reads the same browser-only log as the rest of the Week tab (lib/mealLog.ts).
import { entriesFor, totalOf, type MealLog } from "./mealLog";
import type { Slot } from "./types";
import type { WorkoutLog } from "./workout";

export type Month = { y: number; m: number }; // m is 1 to 12
export type CalendarCell = { date: string; meals: number; kcal: number; moved: number } | null; // moved = workout minutes // null = blank before day 1 / after the last day
export type DayDetail = {
  date: string;
  bySlot: Record<Slot, MealLog[]>;
  total: ReturnType<typeof totalOf>; // count = foods with an estimate, meals = foods in all
  workouts: WorkoutLog[]; // "I did it" workouts from the Health tab, that day
};

const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** The month a "2026-12-06" date is in. */
export const monthOf = (date: string): Month => ({ y: Number(date.slice(0, 4)), m: Number(date.slice(5, 7)) });

/** Move `n` months forward (negative = back). Handles the year change. */
export function shiftMonth({ y, m }: Month, n: number): Month {
  const k = y * 12 + (m - 1) + n;
  return { y: Math.floor(k / 12), m: (k % 12 + 12) % 12 + 1 };
}

export const daysInMonth = ({ y, m }: Month) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Same month, or which comes first: negative if a is before b. */
export const compareMonth = (a: Month, b: Month) => a.y * 12 + a.m - (b.y * 12 + b.m);

/**
 * The month as calendar rows of 7, weeks starting on Monday (as Malaysian calendars usually do).
 * Each day has how many foods were logged and the kcal from those with an estimate.
 */
export function monthGrid(log: MealLog[], month: Month, workouts: WorkoutLog[] = []): CalendarCell[][] {
  const first = new Date(Date.UTC(month.y, month.m - 1, 1)).getUTCDay(); // 0 = Sunday
  const lead = (first + 6) % 7; // blanks before day 1 when Monday is the first column
  const n = daysInMonth(month);
  const prefix = `${month.y}-${pad(month.m)}-`;
  const perDay = new Map<string, { meals: number; kcal: number }>();
  for (const e of log) {
    if (!e.date.startsWith(prefix)) continue;
    const d = perDay.get(e.date) ?? { meals: 0, kcal: 0 };
    d.meals++;
    d.kcal += e.nutrition?.kcal ?? 0;
    perDay.set(e.date, d);
  }
  const movedPerDay = new Map<string, number>();
  for (const w of workouts) if (w.date.startsWith(prefix)) movedPerDay.set(w.date, (movedPerDay.get(w.date) ?? 0) + w.minutes);
  const cells: CalendarCell[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= n; d++) {
    const date = iso(month.y, month.m, d);
    const v = perDay.get(date);
    cells.push({ date, meals: v?.meals ?? 0, kcal: Math.round(v?.kcal ?? 0), moved: movedPerDay.get(date) ?? 0 });
  }
  while (cells.length % 7) cells.push(null);
  const rows: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

/** One day: the foods per meal (in the order they were logged) and that day's totals. */
export function dayDetail(log: MealLog[], date: string, workouts: WorkoutLog[] = []): DayDetail {
  const es = entriesFor(log, date);
  const bySlot = { breakfast: [], lunch: [], dinner: [] } as Record<Slot, MealLog[]>;
  for (const e of es) bySlot[e.slot].push(e);
  return { date, bySlot, total: totalOf(es), workouts: workouts.filter((w) => w.date === date) };
}

/** The earliest month with a meal or workout logged, so the ‹ arrow stops there. Null when both logs are empty. */
export function firstLoggedMonth(log: MealLog[], workouts: WorkoutLog[] = []): Month | null {
  let min: string | null = null;
  for (const e of [...log, ...workouts]) if (min === null || e.date < min) min = e.date;
  return min ? monthOf(min) : null;
}

export { SLOTS as CALENDAR_SLOTS };
