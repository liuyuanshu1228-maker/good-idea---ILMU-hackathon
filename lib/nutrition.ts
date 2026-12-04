// P1 (Member 3 + 4): nutrition per serving. Every number here is an ESTIMATE, and the screen says so.
// - ILMU dishes: the AI gives the numbers; parseNutrition() checks them.
// - Backup recipes: hand-written estimates in lib/mockPlan.ts.
// - Dishes built from the pantry: added up from PORTION below.
import type { Nutrition } from "./types";

export const NUTRIENTS = ["kcal", "protein", "carbs", "fat", "fibre", "sugar", "salt"] as const;

// Upper limits for ONE serving. Anything above is the AI making a mistake, so we drop the panel.
const MAX: Nutrition = { kcal: 2500, protein: 200, carbs: 400, fat: 200, fibre: 80, sugar: 200, salt: 20 };

// Names the AI might use for each field
const ALIASES: Record<keyof Nutrition, string[]> = {
  kcal: ["kcal", "calories", "energy", "energy_kcal"],
  protein: ["protein", "protein_g"],
  carbs: ["carbs", "carbs_g", "carbohydrate", "carbohydrates", "carbohydrate_g"],
  fat: ["fat", "fat_g", "total_fat"],
  fibre: ["fibre", "fiber", "fibre_g", "fiber_g"],
  sugar: ["sugar", "sugars", "sugar_g"],
  salt: ["salt", "salt_g"],
};

const round1 = (n: number) => Math.round(n * 10) / 10;

function num(x: unknown): number | null {
  const n = typeof x === "string" ? parseFloat(x) : typeof x === "number" ? x : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/**
 * Check the AI's nutrition object. Returns undefined (no panel) if kcal is missing or anything is absurd.
 * Missing smaller fields become 0. Accepts "sodium_mg" and turns it into salt (salt = sodium × 2.5).
 */
export function parseNutrition(x: unknown): Nutrition | undefined {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return undefined;
  const o = x as Record<string, unknown>;
  const out = {} as Nutrition;
  for (const k of NUTRIENTS) {
    const v = ALIASES[k].map((a) => num(o[a])).find((n) => n !== null) ?? null;
    if (v !== null && v > MAX[k]) return undefined;
    out[k] = v === null ? 0 : round1(k === "kcal" ? Math.round(v) : v);
  }
  if (!out.salt) {
    const sodium = num(o.sodium_mg) ?? num(o.sodium);
    if (sodium !== null && sodium <= 8000) out.salt = round1((sodium * 2.5) / 1000);
  }
  if (!out.kcal) return undefined;
  return out;
}

/** Add up several servings (today's total). Meals without nutrition are skipped. */
export function sumNutrition(list: (Nutrition | undefined)[]): Nutrition & { count: number } {
  const total = { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, sugar: 0, salt: 0, count: 0 };
  for (const n of list) {
    if (!n) continue;
    total.count++;
    for (const k of NUTRIENTS) total[k] += n[k];
  }
  for (const k of NUTRIENTS) total[k] = k === "kcal" ? Math.round(total[k]) : round1(total[k]);
  return total;
}

type Row = [kcal: number, protein: number, carbs: number, fat: number, fibre: number, sugar: number, salt: number];

// One portion as the pantry-dish recipe uses it (lib/pantryDish.ts): 150 g meat or fish, 2 eggs,
// about 80 g of each vegetable, 1 cup cooked rice, a small handful of aromatics.
// Rough values from common food tables (USDA / Malaysian food composition), rounded.
const PORTION: Record<string, Row> = {
  // protein
  chicken: [240, 38, 0, 9, 0, 0, 0.2],
  "chicken breast": [180, 34, 0, 4, 0, 0, 0.2],
  "chicken thigh": [220, 28, 0, 12, 0, 0, 0.2],
  beef: [250, 39, 0, 10, 0, 0, 0.2],
  mutton: [300, 37, 0, 16, 0, 0, 0.2],
  pork: [290, 38, 0, 15, 0, 0, 0.2],
  sausage: [240, 10, 3, 21, 0, 1, 1.5],
  fish: [140, 30, 0, 2, 0, 0, 0.2],
  salmon: [310, 30, 0, 20, 0, 0, 0.1],
  mackerel: [300, 28, 0, 20, 0, 0, 0.2],
  prawn: [120, 27, 1, 1, 0, 0, 0.8],
  squid: [140, 24, 5, 2, 0, 0, 0.6],
  tofu: [210, 22, 4, 12, 2, 1, 0],
  tempeh: [190, 19, 9, 11, 6, 0, 0],
  egg: [140, 12, 1, 10, 0, 0.4, 0.3],
  "canned tuna": [90, 20, 0, 1, 0, 0, 0.6],
  anchovies: [180, 37, 0, 3, 0, 0, 5],
  // vegetables, ~80 g
  spinach: [18, 2.3, 2.9, 0.3, 1.8, 0.3, 0.1],
  kangkung: [15, 2, 2.5, 0.2, 1.7, 0, 0.1],
  "choy sum": [13, 1.5, 2, 0.2, 1.5, 0.5, 0],
  "bok choy": [10, 1.2, 1.7, 0.2, 0.8, 0.9, 0.1],
  cabbage: [20, 1, 4.6, 0.1, 2, 2.6, 0],
  broccoli: [27, 2.3, 5.3, 0.3, 2.1, 1.4, 0],
  carrot: [33, 0.7, 7.7, 0.2, 2.2, 3.8, 0.1],
  "long bean": [38, 2.2, 6.6, 0.3, 2.5, 1, 0],
  eggplant: [20, 0.8, 4.7, 0.1, 2.4, 2.8, 0],
  okra: [26, 1.5, 5.7, 0.2, 2.6, 1.2, 0],
  "bell pepper": [21, 0.8, 4.8, 0.2, 1.7, 3.4, 0],
  corn: [69, 2.6, 15, 1, 1.6, 5, 0],
  mushroom: [18, 2.5, 2.6, 0.3, 0.8, 1.6, 0],
  tomato: [14, 0.7, 3.1, 0.2, 1, 2.1, 0],
  "bean sprouts": [25, 2.4, 4.8, 0.1, 1.4, 3.3, 0],
  lettuce: [12, 1, 2.3, 0.1, 1, 0.6, 0],
  // aromatics, a small handful
  garlic: [15, 0.6, 3.3, 0, 0.2, 0, 0],
  onion: [20, 0.6, 4.7, 0, 0.9, 2.1, 0],
  shallot: [14, 0.5, 3.4, 0, 0.6, 1.6, 0],
  ginger: [8, 0.2, 1.8, 0.1, 0.2, 0.2, 0],
  chilli: [2, 0.1, 0.4, 0, 0.1, 0.3, 0],
  "spring onion": [3, 0.2, 0.7, 0, 0.3, 0.2, 0],
  // carbs, one serving
  rice: [235, 4.3, 51, 0.5, 0.7, 0, 0],
  noodles: [210, 7, 42, 1.5, 2, 1, 0.5],
  "rice vermicelli": [215, 3.5, 48, 0.5, 1, 0, 0],
  "kway teow": [230, 3.5, 52, 0.5, 1, 0, 0.1],
  pasta: [290, 10, 59, 1.2, 2.6, 2, 0],
  bread: [160, 6, 30, 2, 2, 3, 0.8],
  // seasonings, as the pantry-dish steps use them
  "oil tsp": [40, 0, 0, 4.5, 0, 0, 0],
  "oil tbsp": [120, 0, 0, 13.6, 0, 0, 0],
  "salt pinch": [0, 0, 0, 0, 0, 0, 0.5],
  "salt half tsp": [0, 0, 0, 0, 0, 0, 3],
  "soy sauce": [9, 1.3, 0.8, 0, 0, 0.1, 2.5],
};

/**
 * Add up portions by key (keys from lib/foods.ts, plus the seasoning keys above).
 * Unknown keys count as 0. Returns undefined if nothing was known.
 */
export function estimateNutrition(keys: string[]): Nutrition | undefined {
  const rows = keys.map((k) => PORTION[k]).filter((r): r is Row => Boolean(r));
  if (!rows.some((r) => r[0] > 50)) return undefined; // only garlic and oil known: not worth showing
  const n: Nutrition = { kcal: 0, protein: 0, carbs: 0, fat: 0, fibre: 0, sugar: 0, salt: 0 };
  for (const r of rows) NUTRIENTS.forEach((k, i) => (n[k] += r[i]));
  for (const k of NUTRIENTS) n[k] = k === "kcal" ? Math.round(n[k]) : round1(n[k]);
  return n;
}

/** Hand-written estimate: n(kcal, protein, carbs, fat, fibre, sugar, salt). */
export const n = (kcal: number, protein: number, carbs: number, fat: number, fibre: number, sugar: number, salt: number): Nutrition => ({
  kcal, protein, carbs, fat, fibre, sugar, salt,
});
