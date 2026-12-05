// P3 (Yunxi Kang): GET /api/video?q=<dish name>&lang=en|ms|zh  →  { videoId, title, channel } or { videoId: null }
// Decisions: docs/intent/2026-12-05-p3-outside-world.md (R-03 to R-05).
// 1. Clean the input (text only, at most 80 characters; an unknown lang means "en").
// 2. No YOUTUBE_API_KEY → { videoId: null } at once: the card shows a YouTube search link instead.
// 3. Ask YouTube once per dish + language; answers with a video are kept in memory (newest 200) to save quota.
// It always answers 200, never logs the key or the query, and sends YouTube nothing but the dish name.

import { NextResponse } from "next/server";
import { isLang } from "@/lib/i18n";
import { cacheKey, cleanQuery, findVideo, NO_VIDEO, type VideoAnswer } from "@/lib/video";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MEMORY = 200;
const memory = new Map<string, VideoAnswer>();

export async function GET(req: Request) {
  let answer: VideoAnswer = NO_VIDEO;
  try {
    const url = new URL(req.url);
    const q = cleanQuery(url.searchParams.get("q"));
    const langParam = url.searchParams.get("lang");
    const lang = isLang(langParam) ? langParam : "en";
    if (q && process.env.YOUTUBE_API_KEY) {
      const key = cacheKey(q, lang);
      const hit = memory.get(key);
      if (hit) {
        answer = hit;
      } else {
        answer = await findVideo(q, lang);
        if (answer.videoId) {
          memory.set(key, answer);
          if (memory.size > MAX_MEMORY) memory.delete(memory.keys().next().value as string);
        }
      }
    }
  } catch {
    answer = NO_VIDEO;
  }
  return NextResponse.json(answer, { headers: { "Cache-Control": "no-store" } });
}
