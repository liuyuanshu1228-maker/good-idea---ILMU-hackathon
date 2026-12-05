// P4 (Yuanshu): POST /api/log-text
// body: { text: string, lang: Lang, hour?: number }  →  LogTextResult
// "I had nasi lemak and teh tarik for lunch" → one entry per food with a nutrition estimate.
// Never crashes: no key, ILMU error, timeout or bad JSON → 200 with what they typed as one entry, no estimate,
// marked source "mock". Nothing is stored on the server and the text is not logged.

import { NextResponse } from "next/server";
import { isLang } from "@/lib/i18n";
import { askIlmuJson, hasIlmuKey } from "@/lib/ilmu";
import { extractJson } from "@/lib/parsePlan";
import { buildLogTextMessages, cleanText, fallbackFoods, parseLogText, slotForHour, type LogTextResult } from "@/lib/textLog";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    // treated as empty below
  }
  const lang: Lang = isLang(body.lang) ? body.lang : "en";
  const text = cleanText(body.text);
  const hour = typeof body.hour === "number" && body.hour >= 0 && body.hour < 24 ? body.hour : new Date().getHours();
  const slot = slotForHour(hour);
  if (!text) return NextResponse.json({ items: [], source: "mock", error: "empty" } satisfies LogTextResult);

  const backup = (): NextResponse => NextResponse.json({ items: fallbackFoods(text, slot), source: "mock" } satisfies LogTextResult);
  if (!hasIlmuKey()) return backup();
  try {
    const reply = await askIlmuJson(buildLogTextMessages(text, lang, slot), { maxTokens: 1500, temperature: 0.2, timeoutMs: 20_000 });
    const items = parseLogText(extractJson(reply), slot);
    if (items.length === 0) return backup(); // the AI found nothing: keep their words anyway
    return NextResponse.json({ items, source: "ilmu" } satisfies LogTextResult);
  } catch (e) {
    console.error("[api/log-text] AI failed:", e instanceof Error ? e.message : e); // the error only, never the text
    return backup();
  }
}
