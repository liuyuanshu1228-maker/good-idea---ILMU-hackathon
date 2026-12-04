// The shared contract (explained in docs/architecture/overview.md). Everyone codes against these types.
// Changing this file needs a message to the whole team first. (Keeper: Member 4.)

export type PantryItem = {
  id: string; // crypto.randomUUID()
  name: string; // "spinach"
  qty: string; // free text: "1 bunch", "3"
  addedOn: string; // "2026-12-04"
  expiresOn: string | null; // "2026-12-06", or null if unknown
};

export type Diet = "none" | "halal" | "vegetarian" | "vegan";

export type Profile = {
  allergies: string[]; // lowercase: ["peanut", "shellfish"]
  diet: Diet;
  goal: string; // "healthier", "lose_weight", "muscle", "save_money", or free text
  cuisines?: string[]; // favourite cuisines, e.g. ["western", "italian"]; empty or missing = any
};

export type Step = { emoji: string; text: string }; // { "🔪", "Dice the onion" }

export type Slot = "breakfast" | "lunch" | "dinner";

export type Meal = {
  slot: Slot;
  name: string; // "Spinach omelette"
  emoji: string; // "🍳"
  why: string; // "Uses your spinach before it expires"
  minutes: number;
  ingredients: string[]; // everything the dish needs (used by the allergy filter)
  seasonings?: string[]; // salt, oil, soy sauce, curry powder... with amounts in the steps
  uses: string[]; // pantry items it uses
  missing: string[]; // items the user must buy
  steps: Step[];
};

export type MealPlan = {
  date: string;
  meals: Meal[];
  removed: { name: string; reason: string }[]; // dishes the allergy filter blocked
  source: "ilmu" | "mock"; // "mock" = no API key or ILMU failed
};

export type Lang = "en" | "ms" | "zh"; // English, Bahasa Melayu, 中文 (same as lib/i18n)

// POST /api/plan   body: { pantry: PantryItem[]; profile: Profile; lang: Lang }   returns: MealPlan
// Meal names, `why` and step text come back in `lang`. JSON keys and `slot` values stay in English.
export type PlanRequest = { pantry: PantryItem[]; profile: Profile; lang: Lang };
