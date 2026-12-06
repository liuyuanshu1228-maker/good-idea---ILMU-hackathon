// P2: mood tabs (😴 lazy / 🌿 light / 🔥 craving). The user picks one on the Meals screen; it goes to POST /api/plan
// as `mood`, into the AI prompt (lib/prompt.ts) and into the backup planner's ranking (lib/mockPlan.ts).
// A mood only changes WHICH safe dish is picked. It never relaxes the allergy / diet filter.
import { signalSaved } from "./syncSignal";
import type { Mood } from "./types";

export const MOODS: Mood[] = ["lazy", "light", "craving"];
export const MOOD_EMOJI: Record<Mood, string> = { lazy: "😴", light: "🌿", craving: "🔥" };

/** Never trust the browser: anything that isn't one of the three words means "no mood". */
export function cleanMood(x: unknown): Mood | undefined {
  return x === "lazy" || x === "light" || x === "craving" ? x : undefined;
}

/** What each mood means to the AI. English, because the prompt is English. */
export const MOOD_PROMPT: Record<Mood, string> = {
  lazy: "LAZY. I'm tired and want the least effort. Every dish: 15 minutes or less in total, one pan or pot, little chopping, no marinating, no deep frying. Prefer quick ingredients such as eggs, tofu, instant oats, bread, canned fish or ready-washed greens; a no-cook dish is fine. Still write the usual 5 to 8 short steps.",
  light:
    "LIGHT. I want something light and fresh. Lots of vegetables, little oil, steamed, boiled, soup or salad style, light does NOT mean tiny: each meal is still a proper portion of 300 to 500 kcal, never below 250 kcal. Less oil, less salt (go easy on soy sauce and stock cubes), not spicy (no chilli or sambal). Nothing heavy, creamy or deep-fried.",
  craving:
    "CRAVING. I want something satisfying and full of flavour, like comfort food (savoury, a bit spicy, rich, a hearty rice or noodle dish). Make it as healthy as you can for my goal, but it should feel like a treat.",
};

/**
 * Backup planner: bonus points for a dish that fits the mood. About the weight of one or two pantry items (an expiring item is worth +3), so the pantry still comes first and the mood decides between similar options.
 * `nutrition` can be missing (then only the cooking time counts for "lazy", and nothing for the others).
 */
export function moodBonus(mood: Mood | undefined, dish: { minutes: number; nutrition?: { kcal: number } }): number {
  if (!mood) return 0;
  const kcal = dish.nutrition?.kcal;
  if (mood === "lazy") return dish.minutes <= 12 ? 2.5 : dish.minutes <= 15 ? 1.5 : dish.minutes <= 20 ? 0.5 : -1.5;
  if (kcal === undefined) return 0;
  if (mood === "light") return kcal <= 350 ? 2.5 : kcal <= 450 ? 1 : kcal <= 520 ? 0 : -1.5;
  return kcal >= 520 ? 2.5 : kcal >= 450 ? 1 : kcal >= 350 ? 0 : -1.5; // craving
}

// ---------- browser storage: the mood the user picked last, so a page refresh keeps it ----------
export const MOOD_KEY = "lettuce.mood";

export function loadMood(): Mood | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return cleanMood(window.localStorage.getItem(MOOD_KEY));
  } catch {
    return undefined;
  }
}

export function saveMood(mood: Mood | undefined): void {
  if (typeof window === "undefined") return;
  try {
    if (mood) window.localStorage.setItem(MOOD_KEY, mood);
    else window.localStorage.removeItem(MOOD_KEY);
    signalSaved();
  } catch {
    // storage blocked: the mood still works until the page closes
  }
}
