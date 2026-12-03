// Member 3 (AI brain): POST /api/plan
// body: { pantry: PantryItem[]; profile: Profile; lang: Lang }  →  MealPlan
//
// 1. Clean the request (never trust the browser).
// 2. Ask ILMU (if there's a key). 3. Check its JSON. 4. Remove unsafe dishes IN CODE.
// 5. Fill any empty meal slot from the mock plan. If anything fails, the whole plan is mock.
// It always answers 200 with a valid MealPlan, so the app never shows a broken screen.

import { NextResponse } from "next/server";
import { filterUnsafe } from "@/lib/allergy";
import { todayISO } from "@/lib/expiry";
import { isLang } from "@/lib/i18n";
import { askIlmuJson, hasIlmuKey } from "@/lib/ilmu";
import { mockMeals, mockPlan } from "@/lib/mockPlan";
import { extractJson, parseMeals } from "@/lib/parsePlan";
import { cleanProfile } from "@/lib/profile";
import { buildMessages } from "@/lib/prompt";
import type { Lang, Meal, MealPlan, PantryItem, Slot } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // seconds; ILMU can take a while

const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];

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
  const today = typeof body.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : todayISO();

  if (!hasIlmuKey()) return NextResponse.json(mockPlan(pantry, profile, lang, today));

  try {
    const reply = await askIlmuJson(buildMessages(pantry, profile, lang, today));
    const aiMeals = parseMeals(extractJson(reply));
    const { safe, removed } = filterUnsafe(aiMeals, profile);

    // Any slot the AI missed, or whose dish we removed, gets a safe mock dish instead.
    const missingSlots = SLOTS.filter((s) => !safe.some((m) => m.slot === s));
    const filled: Meal[] = [...safe, ...mockMeals(pantry, profile, lang, missingSlots, today)];
    filled.sort((a, b) => SLOTS.indexOf(a.slot) - SLOTS.indexOf(b.slot));

    const plan: MealPlan = { date: today, meals: filled, removed, source: safe.length > 0 ? "ilmu" : "mock" };
    return NextResponse.json(plan);
  } catch (e) {
    console.error("[api/plan] ILMU failed, using mock plan:", e instanceof Error ? e.message : e);
    return NextResponse.json(mockPlan(pantry, profile, lang, today));
  }
}
