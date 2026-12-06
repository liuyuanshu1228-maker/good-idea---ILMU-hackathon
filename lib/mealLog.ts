// P2: the "I ate this" log. Plain functions (easy to test) + load/save for localStorage.
// Kept in this browser (key `lettuce.mealLog`); when the user signs in, lib/cloud.ts copies it to their account (`user_state.extras`).
import { signalSaved } from "./syncSignal";
import { daysLeft } from "./expiry";
import { foodKey } from "./foods";
import { parseNutrition, sumNutrition } from "./nutrition";
import type { Meal, Nutrition, PantryItem, Slot } from "./types";

export type MealLog = {
  id: string;
  date: string; // the day it was eaten, "2026-12-04" (the user's own time zone)
  slot: Slot;
  name: string; // in the language the user had on screen when they tapped
  emoji: string;
  nutrition?: Nutrition; // per serving, an estimate; missing when the dish had no estimate
  rescued: string[]; // pantry items that were 0 to 5 days from expiring and went into this dish
  loggedAt: string; // ISO time, for ordering within a day
  source?: "said"; // P4: typed or dictated ("I ate nasi lemak"), not a dish from the plan
};

export const LOG_KEY = "lettuce.mealLog";
export const MAX_LOG = 400; // about three months of three meals a day; the oldest go first
export const USE_SOON_DAYS = 5; // same as the 🟡 band in lib/expiry.ts

const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Never trust what is in localStorage (or, later, the cloud): keep only well-formed entries. */
export function cleanLog(x: unknown): MealLog[] {
  if (!Array.isArray(x)) return [];
  const out: MealLog[] = [];
  for (const e of x) {
    if (typeof e !== "object" || e === null) continue;
    const o = e as Record<string, unknown>;
    if (typeof o.id !== "string" || typeof o.date !== "string" || !DATE.test(o.date)) continue;
    if (!SLOTS.includes(o.slot as Slot) || typeof o.name !== "string" || !o.name.trim()) continue;
    const nutrition = parseNutrition(o.nutrition);
    out.push({
      id: o.id.slice(0, 64),
      date: o.date,
      slot: o.slot as Slot,
      name: o.name.trim().slice(0, 80),
      emoji: typeof o.emoji === "string" ? o.emoji.slice(0, 8) : "🍽️",
      ...(nutrition ? { nutrition } : {}),
      rescued: Array.isArray(o.rescued) ? o.rescued.filter((r): r is string => typeof r === "string").slice(0, 10).map((r) => r.slice(0, 60)) : [],
      loggedAt: typeof o.loggedAt === "string" ? o.loggedAt.slice(0, 30) : `${o.date}T12:00:00`,
      ...(o.source === "said" ? { source: "said" as const } : {}),
    });
  }
  return out.slice(-MAX_LOG);
}

/** Pantry items this dish uses that were still good but close to expiring (0 to 5 days left). */
export function rescuedItems(meal: Pick<Meal, "uses">, pantry: PantryItem[], today: string): string[] {
  const found = new Map<string, string>();
  for (const u of meal.uses) {
    const k = foodKey(u);
    for (const p of pantry) {
      const left = daysLeft(p.expiresOn, today);
      if (left === null || left < 0 || left > USE_SOON_DAYS) continue;
      if (foodKey(p.name) === k) found.set(k, p.name.trim().toLowerCase());
    }
  }
  return [...found.values()];
}

export function makeEntry(meal: Meal, pantry: PantryItem[], today: string, id: string, now: Date = new Date()): MealLog {
  return {
    id,
    date: today,
    slot: meal.slot,
    name: meal.name,
    emoji: meal.emoji,
    ...(meal.nutrition ? { nutrition: meal.nutrition } : {}),
    rescued: rescuedItems(meal, pantry, today),
    loggedAt: now.toISOString(),
  };
}

/** P4: a food the user said or typed. Nothing from the pantry is "rescued" by it. */
export function makeSaidEntry(
  f: { name: string; emoji: string; slot: Slot; nutrition?: Nutrition },
  today: string,
  id: string,
  now: Date = new Date(),
): MealLog {
  return {
    id,
    date: today,
    slot: f.slot,
    name: f.name.trim().slice(0, 80),
    emoji: f.emoji || "🍽️",
    ...(f.nutrition ? { nutrition: f.nutrition } : {}),
    rescued: [],
    loggedAt: now.toISOString(),
    source: "said",
  };
}

export const addEntry = (log: MealLog[], e: MealLog): MealLog[] => [...log, e].slice(-MAX_LOG);
/** Move a logged food to another meal (breakfast / lunch / dinner). Unknown id: unchanged. */
export const moveEntry = (log: MealLog[], id: string, slot: Slot): MealLog[] =>
  SLOTS.includes(slot) ? log.map((e) => (e.id === id ? { ...e, slot } : e)) : log;
export const removeEntry = (log: MealLog[], id: string): MealLog[] => log.filter((e) => e.id !== id);
export const entriesFor = (log: MealLog[], date: string): MealLog[] =>
  log.filter((e) => e.date === date).sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));

/** Totals for some entries. `count` = how many had an estimate, `meals` = how many there are in all. */
export function totalOf(entries: MealLog[]): Nutrition & { count: number; meals: number } {
  const t = sumNutrition(entries.map((e) => e.nutrition));
  return { ...t, meals: entries.length };
}

export type DaySummary = { date: string; meals: number; estimated: number; kcal: number };
export type WeekSummary = {
  days: DaySummary[]; // oldest first, ending today; always `n` entries, so empty days show as gaps
  meals: number;
  kcalDays: number; // days that have at least one calorie estimate
  avgKcal: number; // average over kcalDays; 0 when there are none
  noEstimate: number; // logged meals that had no estimate (they add 0 kcal, and the screen says so)
  rescued: string[]; // different use-soon items that went into a meal this week
};

const addDay = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

/** The last `n` days (default 7) ending on `today`. */
export function weekSummary(log: MealLog[], today: string, n = 7): WeekSummary {
  const dates = Array.from({ length: n }, (_, i) => addDay(today, i - (n - 1)));
  const days = dates.map((date) => {
    const es = log.filter((e) => e.date === date);
    const withKcal = es.filter((e) => e.nutrition);
    return { date, meals: es.length, estimated: withKcal.length, kcal: Math.round(withKcal.reduce((s, e) => s + (e.nutrition?.kcal ?? 0), 0)) };
  });
  const inWeek = log.filter((e) => dates.includes(e.date));
  const kcalDays = days.filter((d) => d.estimated > 0).length;
  return {
    days,
    meals: inWeek.length,
    kcalDays,
    avgKcal: kcalDays ? Math.round(days.reduce((s, d) => s + d.kcal, 0) / kcalDays) : 0,
    noEstimate: inWeek.filter((e) => !e.nutrition).length,
    rescued: [...new Set(inWeek.flatMap((e) => e.rescued))],
  };
}

// ---------- browser storage ----------
const inBrowser = () => typeof window !== "undefined" && typeof window.localStorage !== "undefined";

export function loadLog(): MealLog[] {
  if (!inBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(LOG_KEY);
    return raw ? cleanLog(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

/** Returns false if the browser refused (private mode, storage full). */
export function saveLog(log: MealLog[]): boolean {
  if (!inBrowser()) return false;
  try {
    window.localStorage.setItem(LOG_KEY, JSON.stringify(log));
    signalSaved();
    return true;
  } catch {
    return false;
  }
}
