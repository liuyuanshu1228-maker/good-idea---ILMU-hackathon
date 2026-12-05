// P1 (Member 3): POST /api/scan
// body: { image: "data:image/jpeg;base64,...", lang: Lang, today: "YYYY-MM-DD" }  →  ScanResult
// The browser shrinks the photo first (components/pantry/ScanCard.tsx). The photo is NOT stored anywhere:
// it goes to the AI once, and only the list of foods comes back.
// Like /api/plan it always answers 200 with a valid ScanResult; `error` says what went wrong,
// so the screen can tell the user to type items instead.

import { NextResponse } from "next/server";
import { todayISO } from "@/lib/expiry";
import { isLang } from "@/lib/i18n";
import { askIlmuJson, hasScanKey, scanTarget } from "@/lib/ilmu";
import { extractJson } from "@/lib/parsePlan";
import { buildScanMessages, checkImage, parseScan, type ScanResult } from "@/lib/scan";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // reading a photo is slower than planning

const fail = (error: ScanResult["error"]): NextResponse => NextResponse.json({ items: [], source: "none", error } satisfies ScanResult);

export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return fail("bad_image");
  }
  const lang: Lang = isLang(body.lang) ? body.lang : "en";
  const today = typeof body.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : todayISO();

  const ok = checkImage(body.image);
  if (ok !== "ok") return fail(ok);
  if (!hasScanKey()) return fail("no_key");

  try {
    const target = scanTarget();
    const reply = await askIlmuJson(buildScanMessages(body.image as string, lang, today), {
      ...target,
      timeoutMs: 45_000,
      maxTokens: 3000,
      temperature: 0.2, // read what's there, don't be creative
    });
    const items = parseScan(extractJson(reply), today);
    const result: ScanResult = items.length ? { items, source: "ilmu" } : { items: [], source: "ilmu", error: "nothing_found" };
    return NextResponse.json(result);
  } catch (e) {
    console.error("[api/scan] AI failed:", e instanceof Error ? e.message : e);
    return fail("ai_failed");
  }
}
