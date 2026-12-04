// Member 3 (AI brain): the AI's "uses" and "missing" lists can't be trusted.
// Real ILMU replies put salt, oil and curry powder under "uses" even when they aren't in the pantry.
// This fixes both lists against the REAL pantry, so the shopping list is always right.
import { foodKey, foodName } from "./foods";
import type { Lang, Meal, PantryItem } from "./types";

// Things every kitchen has: never "from your pantry", never "to buy". EN / BM / 中文.
const STAPLE = new Set([
  "salt", "sugar", "oil", "cooking oil", "pepper", "black pepper", "white pepper", "water",
  "garam", "gula", "minyak", "minyak masak", "lada", "lada hitam", "lada putih", "air",
  "盐", "糖", "油", "食用油", "胡椒", "胡椒粉", "黑胡椒", "白胡椒", "水",
]);

const clean = (s: string) => s.trim().toLowerCase();

// The AI sometimes writes "none" as an item ("buy": ["none", "onion"]); it must never reach the shopping list. EN / BM / 中文.
const PLACEHOLDER = /^(none|nothing|nil|n\/a|na|no|-|–|—|tiada|tidak ada|tiada apa|无|没有|不用|无需)$/;
const real = (s: string) => clean(s) !== "" && !PLACEHOLDER.test(clean(s));
/** "leek (or spring onion)" and "leek" are the same thing to buy: compare without the bracketed part. */
const sameThing = (s: string) => clean(s).replace(/\s*[(（][^)）]*[)）]/g, "").trim();
export const isStaple = (s: string) => STAPLE.has(clean(s)) || STAPLE.has(foodKey(s));

/** "Telur dadar bayam (Spinach Omelette)" → "Telur dadar bayam": the AI sometimes adds English in brackets. */
function dropEnglishBrackets(name: string, lang: Lang): string {
  if (lang === "en") return name;
  const cut = name.replace(/\s*[(（][A-Za-z][^)）]*[)）]\s*$/, "").trim();
  return cut || name;
}

export function reconcileMeals(meals: Meal[], pantry: PantryItem[], lang: Lang = "en"): Meal[] {
  const names = pantry.map((p) => clean(p.name)).filter(Boolean);
  const keys = new Set(pantry.map((p) => foodKey(p.name)));
  const inPantry = (s: string) => {
    const n = clean(s);
    if (!n) return false;
    if (keys.has(foodKey(n))) return true;
    // "chicken thigh" vs pantry "chicken", "eggs" vs "egg": either name contains the other
    return names.some((p) => p.length >= 2 && n.length >= 2 && (p.includes(n) || n.includes(p)));
  };
  // keep the first spelling of each thing
  const dedupe = (xs: string[]) => [...new Map(xs.filter(real).reverse().map((x) => [sameThing(x), x])).values()].reverse();

  return meals.map((m) => {
    const uses = dedupe(m.uses.filter((u) => inPantry(u) && !isStaple(u)));
    const notReally = m.uses.filter((u) => !inPantry(u) && !isStaple(u));
    const missing = dedupe([...m.missing, ...notReally].filter((x) => !inPantry(x) && !isStaple(x)));
    // Known foods are shown in the screen's language ("eggs" → "鸡蛋"); unknown words stay as the AI wrote them
    const say = (x: string) => foodName(foodKey(x), lang);
    return { ...m, name: dropEnglishBrackets(m.name, lang), uses: dedupe(uses.map(say)), missing: dedupe(missing.map(say)) };
  });
}
