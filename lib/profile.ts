// Member 2 (Profile): the user's allergies, diet and goal, saved in the browser (localStorage).

// TODO(day 1): when Member 4 adds lib/types.ts, delete these two types and use:
//   import type { Diet, Profile } from "./types";
//   export type { Diet, Profile };
export type Diet = "none" | "halal" | "vegetarian" | "vegan";
export type Profile = {
  allergies: string[]; // lowercase: ["peanut", "shellfish"], or the user's own words
  diet: Diet;
  goal: string; // "healthier" | "lose_weight" | "muscle" | "save_money", or free text
};

export const PROFILE_KEY = "lettuce.profile";

export const EMPTY_PROFILE: Profile = { allergies: [], diet: "none", goal: "healthier" };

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
  return { allergies, diet, goal };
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

/** Save the profile. Returns false if the browser refused. */
export function saveProfile(p: Profile): boolean {
  if (!inBrowser()) return false;
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(cleanProfile(p)));
    return true;
  } catch {
    return false;
  }
}
