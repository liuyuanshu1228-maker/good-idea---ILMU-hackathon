// P2: three real ILMU calls, one per mood, same pantry and profile, to see whether the AI follows the mood.
// Run:  npm run check:mood      (reads ILMU_API_KEY from .env.local; never prints the key; costs 3 calls)
import { filterUnsafe } from "../lib/allergy";
import { todayISO } from "../lib/expiry";
import { askIlmuJson, hasIlmuKey } from "../lib/ilmu";
import { MOODS } from "../lib/mood";
import { extractJson, parseMeals } from "../lib/parsePlan";
import { buildMessages } from "../lib/prompt";
import { reconcileMeals } from "../lib/reconcile";
import type { PantryItem, Profile } from "../lib/types";

const today = todayISO();
const item = (name: string, days: number | null): PantryItem => {
  const d = new Date();
  if (days !== null) d.setDate(d.getDate() + days);
  return { id: name, name, qty: "", addedOn: today, expiresOn: days === null ? null : d.toISOString().slice(0, 10) };
};
const pantry = [item("spinach", 1), item("eggs", 7), item("chicken", 2), item("tomato", 3), item("garlic", null), item("rice", null), item("tofu", 4)];
const profile: Profile = { allergies: ["peanut"], diet: "halal", goal: "healthier" };

async function main() {
  if (!hasIlmuKey()) {
    console.error("❌ No ILMU_API_KEY in .env.local");
    process.exit(1);
  }
  for (const mood of MOODS) {
    const t0 = Date.now();
    try {
      const reply = await askIlmuJson(buildMessages(pantry, profile, "en", today, undefined, mood));
      const meals = reconcileMeals(parseMeals(extractJson(reply)), pantry, "en");
      const { safe, removed } = filterUnsafe(meals, profile);
      const mins = safe.reduce((s, m) => s + m.minutes, 0);
      const kcal = safe.reduce((s, m) => s + (m.nutrition?.kcal ?? 0), 0);
      console.log(`\n✅ ${mood}: ${((Date.now() - t0) / 1000).toFixed(1)}s, ${meals.length} meals, ${safe.length} safe, ${removed.length} removed | total ${mins} min, ${kcal} kcal`);
      for (const m of safe) console.log(`   ${m.slot.padEnd(9)} ${m.emoji} ${m.name} | ${m.minutes} min | ${m.nutrition?.kcal ?? "?"} kcal | ${m.steps.length} steps | buy: ${m.missing.join(", ") || "-"}`);
    } catch (e) {
      console.log(`\n❌ ${mood}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}
main();
