// Member 2 (Profile): the user's allergies, diet and goal, saved in the browser (localStorage).
import { signalSaved } from "./syncSignal";

// TODO(day 1): when Member 4 adds lib/types.ts, delete these two types and use:
//   import type { Diet, Profile } from "./types";
//   export type { Diet, Profile };
export type Diet = "none" | "halal" | "vegetarian" | "vegan";
export type Profile = {
  allergies: string[]; // lowercase: ["peanut", "shellfish"], or the user's own words
  diet: Diet;
  goal: string; // "healthier" | "lose_weight" | "muscle" | "save_money", or free text
  cuisines?: string[]; // favourite cuisines (keys from CUISINES); empty = any
};

/** Cuisines the user can pick. The AI can cook any of them; the backup planner has a few of each. */
export const CUISINES = ["malaysian", "chinese", "indian", "western", "italian", "japanese", "korean", "thai"] as const;

export const PROFILE_KEY = "lettuce.profile";

export const EMPTY_PROFILE: Profile = { allergies: [], diet: "none", goal: "healthier", cuisines: [] };

const DIETS: Diet[] = ["none", "halal", "vegetarian", "vegan"];

/** Turn anything (old or broken saved data) into a valid Profile. */
export function cleanProfile(x: unknown): Profile {
  if (typeof x !== "object" || x === null) return { ...EMPTY_PROFILE };
  const o = x as Record<string, unknown>;
  const allergies = Array.isArray(o.allergies)
    ? [...new Set(o.allergies.filter((a): a is string => typeof a === "string").map((a) => a.trim().toLowerCase()).filter(Boolean))]
    : [];
  const diet = DIETS.includes(o.diet as Diet) ? (o.diet as Diet) : "none";
  const goal = typeof o.goal === "string" && o.goal.trim() ? o.goal.trim() : EMPTY_PROFILE.goal;
  const cuisines = Array.isArray(o.cuisines)
    ? [...new Set(o.cuisines.filter((c): c is string => (CUISINES as readonly unknown[]).includes(c)))]
    : [];
  return { allergies, diet, goal, cuisines };
}

function inBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

/** Has the user finished onboarding at least once? */
export function hasProfile(): boolean {
  if (!inBrowser()) return false;
  try {
    return window.localStorage.getItem(PROFILE_KEY) !== null;
  } catch {
    return false;
  }
}

/** Read the profile. Never throws. */
export function loadProfile(): Profile {
  if (!inBrowser()) return { ...EMPTY_PROFILE };
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    return raw ? cleanProfile(JSON.parse(raw)) : { ...EMPTY_PROFILE };
  } catch {
    return { ...EMPTY_PROFILE };
  }
}

/** Save the profile. Returns false if the browser refused. `quiet`: see savePantry in lib/storage.ts. */
export function saveProfile(p: Profile, quiet = false): boolean {
  if (!inBrowser()) return false;
  try {
    const next = JSON.stringify(cleanProfile(p));
    const same = window.localStorage.getItem(PROFILE_KEY) === next;
    window.localStorage.setItem(PROFILE_KEY, next);
    if (!quiet && !same) signalSaved();
    return true;
  } catch {
    return false;
  }
}
