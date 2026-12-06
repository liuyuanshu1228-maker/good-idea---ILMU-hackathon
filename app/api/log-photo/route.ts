// P4: POST /api/log-photo
// body: { image: "data:image/jpeg;base64,...", lang: Lang, hour?: number, note?: string }  →  LogTextResult
// A photo of a meal eaten out → one entry per dish with a nutrition estimate, checked by the user before it is saved.
// The browser shrinks the photo first (lib/shrinkPhoto.ts). The photo is NOT stored or logged: it goes to the AI once.
// Never crashes: always 200. Unlike /api/log-text there is nothing to fall back on (we can't read a photo without the AI),
// so a failure answers `items: []` with `error`, and the screen asks them to type it instead.

import { NextResponse } from "next/server";
import { isLang } from "@/lib/i18n";
import { askIlmuJson, hasScanKey, scanTarget } from "@/lib/ilmu";
import { extractJson } from "@/lib/parsePlan";
import { checkImage } from "@/lib/scan";
import { buildLogPhotoMessages, cleanText, parseLogText, slotForHour, type LogTextResult } from "@/lib/textLog";
import type { Lang } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // reading a photo is slower than text

const fail = (error: LogTextResult["error"]): NextResponse => NextResponse.json({ items: [], source: "mock", error } satisfies LogTextResult);

export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return fail("bad_image");
  }
  const lang: Lang = isLang(body.lang) ? body.lang : "en";
  const hour = typeof body.hour === "number" && body.hour >= 0 && body.hour < 24 ? body.hour : new Date().getHours();
  const slot = slotForHour(hour);
  const note = cleanText(body.note);

  const ok = checkImage(body.image);
  if (ok !== "ok") return fail(ok);
  if (!hasScanKey()) return fail("no_key");

  try {
    const reply = await askIlmuJson(buildLogPhotoMessages(body.image as string, lang, slot, note), {
      ...scanTarget(),
      maxTokens: 1500,
      temperature: 0, // same photo → as close to the same answer as the model allows
      timeoutMs: 45_000,
    });
    const items = parseLogText(extractJson(reply), slot);
    return NextResponse.json(items.length ? ({ items, source: "ilmu" } satisfies LogTextResult) : ({ items: [], source: "ilmu", error: "nothing_found" } satisfies LogTextResult));
  } catch (e) {
    console.error("[api/log-photo] AI failed:", e instanceof Error ? e.message : e); // the error only, never the photo
    return fail("ai_failed");
  }
}
