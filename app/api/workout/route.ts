// P4 (Yuanshu): POST /api/workout
// body: { goal: string, minutes: 10 | 20 | 30, place: "home" | "gym", lang: Lang }  →  Workout
// Never crashes: no key, ILMU error, timeout or a workout we can't use → 200 with our backup workout, source "mock".
// Calories burned are NOT here: the browser computes them from effort × the user's weight (lib/workout.ts),
// so the weight never leaves the phone.

import { NextResponse } from "next/server";
import { isLang } from "@/lib/i18n";
import { askIlmuJson, hasIlmuKey } from "@/lib/ilmu";
import { extractJson } from "@/lib/parsePlan";
import { backupWorkout, buildWorkoutMessages, cleanPrefs, goalKey, parseWorkout, type Workout } from "@/lib/workout";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    // defaults below
  }
  const lang: Lang = isLang(body.lang) ? body.lang : "en";
  const goal = goalKey(body.goal);
  const { minutes, place } = cleanPrefs(body);
  const backup = () => NextResponse.json(backupWorkout(goal, minutes, place, lang) satisfies Workout);

  if (!hasIlmuKey()) return backup();
  try {
    const reply = await askIlmuJson(buildWorkoutMessages(goal, minutes, place, lang), { maxTokens: 2500, temperature: 0.6, timeoutMs: 25_000 });
    const w = parseWorkout(extractJson(reply), minutes, lang);
    if (!w) return backup();
    return NextResponse.json({ ...w, source: "ilmu" } satisfies Workout);
  } catch (e) {
    console.error("[api/workout] AI failed:", e instanceof Error ? e.message : e);
    return backup();
  }
}
