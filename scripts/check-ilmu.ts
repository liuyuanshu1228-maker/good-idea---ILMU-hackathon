// One real call to ILMU, to prove the key works before the demo.
// Run:  npm run check:ilmu      (reads ILMU_API_KEY from .env.local; never prints the key)
import { filterUnsafe } from "../lib/allergy";
import { todayISO } from "../lib/expiry";
import { askIlmuJson, hasIlmuKey, IlmuError } from "../lib/ilmu";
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
const pantry = [item("spinach", 1), item("eggs", 7), item("chicken", 2), item("tomato", 3), item("garlic", null), item("rice", null)];
const profile: Profile = { allergies: ["peanut"], diet: "halal", goal: "healthier" };

const HELP: Record<number, string> = {
  401: "The key is wrong or was revoked. Copy it again from console.ilmu.ai into .env.local.",
  402: "The account has no credit. Top up at console.ilmu.ai.",
  404: "Wrong model name? Check ILMU_MODEL in .env.local (default ilmu-mini-v3.3).",
  429: "Too many requests or out of credit. Wait a minute or top up.",
};

async function main() {
  if (!hasIlmuKey()) {
    console.error("❌ No ILMU_API_KEY. Put ILMU_API_KEY=sk-... in .env.local (copy .env.example), then run again.");
    process.exit(1);
  }
  for (const lang of ["en", "ms", "zh"] as const) {
    const t0 = Date.now();
    try {
      const reply = await askIlmuJson(buildMessages(pantry, profile, lang, today));
      const meals = reconcileMeals(parseMeals(extractJson(reply)), pantry, lang);
      const { safe, removed } = filterUnsafe(meals, profile);
      const secs = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`\n✅ ${lang}: ILMU answered in ${secs}s, ${meals.length} meals, ${safe.length} safe`);
      for (const m of safe) console.log(`   ${m.slot.padEnd(9)} ${m.emoji} ${m.name}  (uses: ${m.uses.join(", ") || "-"}; buy: ${m.missing.join(", ") || "-"}; ${m.steps.length} steps)`);
      for (const r of removed) console.log(`   🛡️ removed ${r.name}: ${r.reason}`);
      if (meals.length < 3) console.log("   ⚠️ fewer than 3 meals: the app fills the gap with the backup planner");
    } catch (e) {
      const secs = ((Date.now() - t0) / 1000).toFixed(1);
      if (e instanceof IlmuError) {
        console.error(`\n❌ ${lang}: ${e.message} (after ${secs}s)`);
        if (e.status && HELP[e.status]) console.error(`   ${HELP[e.status]}`);
        if (e.message.includes("timed out")) console.error("   ILMU took over 25 s. The app would show the backup plan.");
      } else {
        console.error(`\n❌ ${lang}: ILMU answered, but not in the JSON shape we need: ${e instanceof Error ? e.message : e}`);
      }
      process.exitCode = 1;
    }
  }
}
main();
