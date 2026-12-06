// Member 3 (AI brain): POST /api/plan
// body: { pantry: PantryItem[]; profile: Profile; lang: Lang; mood?: "lazy" | "light" | "craving" }  →  MealPlan
// 🌐 switch language: send { translate: Meal[] } → the same meals, in `lang`, same order.
// 🎲 reroll / ➕ add one more: also send { slot, exclude: [names on screen], avoid: [their ingredients] }
//   → a MealPlan with exactly ONE meal for that slot.
//
// 1. Clean the request (never trust the browser).
// 2. Ask ILMU (if there's a key). 3. Check its JSON. 4. Remove unsafe dishes IN CODE.
// 5. Fill any empty meal slot from the mock plan. If anything fails, the whole plan is mock.
// It always answers 200 with a valid MealPlan, so the app never shows a broken screen.

import { NextResponse } from "next/server";
import { filterUnsafe, whyUnsafe } from "@/lib/allergy";
import { todayISO } from "@/lib/expiry";
import { isLang } from "@/lib/i18n";
import { cleanMood } from "@/lib/mood";
import { askIlmuJson, hasIlmuKey } from "@/lib/ilmu";
import { mockAlternative, mockMeals, mockPlan, translateMockMeal } from "@/lib/mockPlan";
import { extractJson, MIN_STEPS, parseMeals } from "@/lib/parsePlan";
import { cleanProfile } from "@/lib/profile";
import { buildMessages, buildTranslateMessages } from "@/lib/prompt";
import { reconcileMeals } from "@/lib/reconcile";
import type { Lang, Meal, MealPlan, Mood, PantryItem, Slot } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // seconds; ILMU can take a while

const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];
// Three full recipes in Chinese or Malay can take ILMU over 25 s (the default in lib/ilmu.ts), which made the live
// site fall back to the built-in recipes. Wait up to 50 s, still inside maxDuration (60 s) so the backup can answer.
const PLAN_TIMEOUT_MS = 50_000;

function cleanPantry(x: unknown): PantryItem[] {
  if (!Array.isArray(x)) return [];
  return x
    .filter((p): p is Record<string, unknown> => typeof p === "object" && p !== null && typeof p.name === "string")
    .slice(0, 100)
    .map((p, i) => ({
      id: typeof p.id === "string" ? p.id.slice(0, 64) : String(i),
      name: (p.name as string).trim().slice(0, 60),
      qty: typeof p.qty === "string" ? p.qty.trim().slice(0, 30) : "",
      addedOn: typeof p.addedOn === "string" ? p.addedOn.slice(0, 10) : todayISO(),
      expiresOn: typeof p.expiresOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.expiresOn) ? p.expiresOn : null,
    }))
    .filter((p) => p.name);
}

// A recipe with 1 or 2 steps is not a tutorial (seen from real ILMU answers): use a backup recipe for that slot instead
const hasTutorial = (m: Meal) => m.steps.length >= MIN_STEPS;

const strings = (x: unknown, max: number): string[] =>
  Array.isArray(x) ? x.filter((s): s is string => typeof s === "string").slice(0, max).map((s) => s.trim().slice(0, 80)) : [];

/** 🎲 / ➕: one different dish for one slot. ILMU if there's a key, otherwise (or on any error) the mock. */
async function oneMore(
  slot: Slot, pantry: PantryItem[], profile: ReturnType<typeof cleanProfile>, lang: Lang, today: string,
  exclude: string[], avoid: string[], mood?: Mood,
): Promise<MealPlan> {
  const mock = (): MealPlan => {
    const m = mockAlternative(slot, pantry, profile, lang, exclude, avoid, today, mood);
    return { date: today, meals: m ? [m] : [], removed: [], source: "mock" };
  };
  if (!hasIlmuKey()) return mock();
  try {
    const reply = await askIlmuJson(buildMessages(pantry, profile, lang, today, { slot, exclude }, mood), { timeoutMs: PLAN_TIMEOUT_MS });
    const shown = new Set(exclude.map((n) => n.toLowerCase()));
    const { safe, removed } = filterUnsafe(reconcileMeals(parseMeals(extractJson(reply)), pantry, lang).filter(hasTutorial), profile);
    const pick = safe.find((m) => !shown.has(m.name.toLowerCase()));
    if (!pick) return { ...mock(), removed };
    return { date: today, meals: [{ ...pick, slot }], removed, source: "ilmu" };
  } catch (e) {
    console.error("[api/plan] ILMU one-more failed, using mock:", e instanceof Error ? e.message : e);
    return mock();
  }
}

/** 🌐 Same meals in another language. Backup-planner meals translate exactly; AI meals go to ILMU. */
async function translate(
  raw: unknown[], pantry: PantryItem[], profile: ReturnType<typeof cleanProfile>, lang: Lang, today: string,
): Promise<MealPlan> {
  // Check each meal the browser sent, one by one, keeping the order (several dishes can share a slot)
  const meals = raw.slice(0, 15).map((m) => parseMeals([m])[0]).filter((m): m is Meal => Boolean(m));
  const out: Meal[] = meals.map((m) => translateMockMeal(m, pantry, lang, today) ?? m);
  const needAi = meals.map((m, i) => (out[i] === m ? i : -1)).filter((i) => i >= 0);
  let source: MealPlan["source"] = "mock";
  if (needAi.length && hasIlmuKey()) {
    try {
      const reply = await askIlmuJson(buildTranslateMessages(needAi.map((i) => meals[i]), lang), { timeoutMs: PLAN_TIMEOUT_MS });
      const list = (extractJson(reply) as { meals?: unknown[] }).meals;
      if (Array.isArray(list) && list.length === needAi.length) {
        list.forEach((x, j) => {
          const orig = meals[needAi[j]];
          const tr = parseMeals([{ ...(x as object), slot: orig.slot }])[0];
          // keep the original if the translation is broken, or somehow became unsafe
          // Numbers don't change with the language: always keep the original nutrition
          const keep = { ...tr, slot: orig.slot, nutrition: orig.nutrition ?? tr?.nutrition };
          if (tr && !whyUnsafe(tr, profile)) out[needAi[j]] = reconcileMeals([keep], pantry, lang)[0];
        });
        source = "ilmu";
      }
    } catch (e) {
      console.error("[api/plan] ILMU translate failed, keeping the old language:", e instanceof Error ? e.message : e);
    }
  }
  return { date: today, meals: out, removed: [], source };
}

export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    // empty or broken body: carry on with defaults, still answer with a plan
  }
  const pantry = cleanPantry(body.pantry);
  const profile = cleanProfile(body.profile);
  const lang: Lang = isLang(body.lang) ? body.lang : "en";
  // The browser sends its own date, so "expires tomorrow" matches the user's time zone, not the server's.
  const mood = cleanMood(body.mood); // anything else means "no mood"
  const today = typeof body.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : todayISO();

  if (Array.isArray(body.translate)) {
    return NextResponse.json(await translate(body.translate, pantry, profile, lang, today));
  }

  if (typeof body.slot === "string" && (SLOTS as string[]).includes(body.slot)) {
    const plan = await oneMore(body.slot as Slot, pantry, profile, lang, today, strings(body.exclude, 30), strings(body.avoid, 60), mood);
    return NextResponse.json(plan);
  }

  if (!hasIlmuKey()) return NextResponse.json(mockPlan(pantry, profile, lang, today, mood));

  try {
    const reply = await askIlmuJson(buildMessages(pantry, profile, lang, today, undefined, mood), { timeoutMs: PLAN_TIMEOUT_MS });
    const aiMeals = reconcileMeals(parseMeals(extractJson(reply)), pantry, lang).filter(hasTutorial);
    const { safe, removed } = filterUnsafe(aiMeals, profile);

    // Any slot the AI missed, or whose dish we removed, gets a safe mock dish instead.
    const missingSlots = SLOTS.filter((s) => !safe.some((m) => m.slot === s));
    const filled: Meal[] = [...safe, ...mockMeals(pantry, profile, lang, missingSlots, today, mood)];
    filled.sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot));

    const plan: MealPlan = { date: today, meals: filled, removed, source: safe.length > 0 ? "ilmu" : "mock" };
    return NextResponse.json(plan);
  } catch (e) {
    console.error("[api/plan] ILMU failed, using mock plan:", e instanceof Error ? e.message : e);
    return NextResponse.json(mockPlan(pantry, profile, lang, today, mood));
  }
}
