// P3: GET /api/video?q=<dish name>&lang=en|ms|zh  →  { videoId, title?, channel?, link?, source? } (lib/video.ts VideoAnswer)
// Decisions: docs/intent/2026-12-05-p3-outside-world.md (R-03 to R-05) and docs/intent/2026-12-06-p3-recipe-sources.md.
// 1. Clean the input (text only, at most 80 characters; an unknown lang means "en").
// 2. Look up real links on the server, never from the AI (lib/recipeSource.ts):
//    TheMealDB (no key) → YouTube Data API (YOUTUBE_API_KEY) → Tavily web search (TAVILY_API_KEY).
//    Each step runs only for what is still missing. No key at all: TheMealDB alone, often nothing found.
// 3. Answers that found something are kept in memory (newest 200) to save quota.
// It always answers 200, never logs a key or the query, and sends out nothing but the dish name.

import { NextResponse } from "next/server";
import { isLang } from "@/lib/i18n";
import { findMealDb, findWebSource, findWebVideo } from "@/lib/recipeSource";
import { cacheKey, cleanQuery, cleanVideo, findVideo, found, NO_VIDEO, type VideoAnswer } from "@/lib/video";
import type { Lang } from "@/lib/types";
import type { VideoLink } from "@/lib/recipeSource";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_MEMORY = 200;
const memory = new Map<string, VideoAnswer>();

async function lookUp(q: string, lang: Lang): Promise<VideoAnswer> {
  const answer: VideoAnswer = { videoId: null };
  const meal = await findMealDb(q);
  if (meal.source) answer.source = meal.source;
  if (meal.videoId) Object.assign(answer, { videoId: meal.videoId, title: meal.videoTitle, channel: "TheMealDB" });

  if (!answer.videoId && process.env.YOUTUBE_API_KEY) {
    const yt = await findVideo(q, lang);
    if (yt.videoId) Object.assign(answer, yt);
  }
  if (process.env.TAVILY_API_KEY) {
    const none: { videoId?: string; link?: VideoLink } = {};
    const [source, video] = await Promise.all([
      answer.source ? undefined : findWebSource(q, lang),
      answer.videoId ? none : findWebVideo(q, lang),
    ]);
    if (source) answer.source = source;
    if (video.videoId) Object.assign(answer, { videoId: video.videoId, title: video.link?.title });
    if (video.link) answer.link = video.link;
  }
  return cleanVideo(answer);
}

export async function GET(req: Request) {
  let answer: VideoAnswer = NO_VIDEO;
  try {
    const url = new URL(req.url);
    const q = cleanQuery(url.searchParams.get("q"));
    const langParam = url.searchParams.get("lang");
    const lang = isLang(langParam) ? langParam : "en";
    if (q) {
      const key = cacheKey(q, lang);
      const hit = memory.get(key);
      if (hit) {
        answer = hit;
      } else {
        answer = await lookUp(q, lang);
        if (found(answer)) {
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
