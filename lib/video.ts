// P3 (Yunxi Kang): recipe videos. Decisions: docs/intent/2026-12-05-p3-outside-world.md (R-01 to R-06).
// 6 Dec addendum (docs/intent/2026-12-06-p3-recipe-sources.md): GET /api/video also answers a real recipe page
// (`source`) and a direct video on another free site (`link`), found by lib/recipeSource.ts. No search-page links.
// With YOUTUBE_API_KEY on the server, findVideo asks YouTube Data API v3 for one embeddable video. findVideo
// never throws: every failure is { videoId: null }.
// Only the dish name goes to YouTube: never the pantry, profile, allergies or diet.
import type { Lang } from "./types";
import { cleanSource, cleanUrl, siteOf, type RecipeSource, type VideoLink } from "./recipeSource";

/** What GET /api/video answers. Not part of lib/types.ts: only the video card uses it.
 *  videoId: a YouTube video that plays in the app. link: one video page, opened in a new tab. source: a similar real recipe. */
export type VideoAnswer = { videoId: string | null; title?: string; channel?: string; link?: VideoLink; source?: RecipeSource };

export const NO_VIDEO: VideoAnswer = { videoId: null };
export const MAX_QUERY = 80;
export const VIDEO_TIMEOUT_MS = 5000;
export const VIDEO_CACHE_KEY = "lettuce.videos";
export const MAX_CACHED = 50;

/** Added after the dish name so the search finds cooking videos, in the screen language. */
export const RECIPE_WORD: Record<Lang, string> = { en: "recipe", ms: "resepi", zh: "做法" };
const RELEVANCE: Record<Lang, string> = { en: "en", ms: "ms", zh: "zh-Hans" };

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** A dish name from the browser: text only, no control characters, one line, at most 80 characters. */
export function cleanQuery(x: unknown): string {
  if (typeof x !== "string") return "";
  return x.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY).trim();
}

export const searchTerms = (dish: string, lang: Lang): string => `${cleanQuery(dish)} ${RECIPE_WORD[lang]}`.trim();

/** R-03: privacy-enhanced player (no tracking cookies until the video plays). */
export const embedUrl = (videoId: string): string => `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;

/** YouTube titles come HTML-escaped ("Mom&#39;s fried rice"); React escapes again, so undo the common ones. */
export function unescapeHtml(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const text = (v: unknown) => (typeof v === "string" ? unescapeHtml(v).trim().slice(0, 120) : "");

/** A video link we are willing to show: https, with its site taken from the URL itself. */
export function cleanLink(x: unknown): VideoLink | undefined {
  if (typeof x !== "object" || x === null) return undefined;
  const o = x as Record<string, unknown>;
  const url = cleanUrl(o.url);
  return url ? { url, site: siteOf(url), title: text(o.title) } : undefined;
}

/** Keep only a well-formed answer: an 11-character video id plus short title and channel, a checked link and source. */
export function cleanVideo(x: unknown): VideoAnswer {
  if (typeof x !== "object" || x === null) return NO_VIDEO;
  const o = x as Record<string, unknown>;
  const out: VideoAnswer =
    typeof o.videoId === "string" && VIDEO_ID.test(o.videoId) ? { videoId: o.videoId, title: text(o.title), channel: text(o.channel) } : { videoId: null };
  const link = cleanLink(o.link);
  if (link) out.link = link;
  const source = cleanSource(o.source);
  if (source) out.source = source;
  return out;
}

/** True when an answer has anything to show (worth caching). */
export const found = (v: VideoAnswer): boolean => Boolean(v.videoId || v.link || v.source);

/** The first usable video in a YouTube search.list answer. */
export function pickVideo(body: unknown): VideoAnswer {
  const items = (body as { items?: unknown })?.items;
  if (!Array.isArray(items)) return NO_VIDEO;
  for (const it of items) {
    const id = (it as { id?: { videoId?: unknown } })?.id?.videoId;
    const sn = (it as { snippet?: { title?: unknown; channelTitle?: unknown } })?.snippet;
    const v = cleanVideo({ videoId: id, title: sn?.title, channel: sn?.channelTitle });
    if (v.videoId) return v;
  }
  return NO_VIDEO;
}

type FindOptions = { key?: string; fetchFn?: typeof fetch; timeoutMs?: number };

/** R-03 / R-05: one YouTube search. No key, an HTTP error, quota used up, a timeout or no result → NO_VIDEO. */
export async function findVideo(dish: string, lang: Lang, opts: FindOptions = {}): Promise<VideoAnswer> {
  const key = opts.key ?? process.env.YOUTUBE_API_KEY;
  const q = cleanQuery(dish);
  if (!key || !q) return NO_VIDEO;
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: "3",
    videoEmbeddable: "true",
    safeSearch: "strict",
    regionCode: "MY",
    relevanceLanguage: RELEVANCE[lang],
    q: searchTerms(q, lang),
    key,
  });
  try {
    const res = await (opts.fetchFn ?? fetch)(`https://www.googleapis.com/youtube/v3/search?${params}`, {
      signal: AbortSignal.timeout(opts.timeoutMs ?? VIDEO_TIMEOUT_MS),
    });
    if (!res.ok) return NO_VIDEO;
    return pickVideo(await res.json());
  } catch {
    return NO_VIDEO; // never log the error: the URL holds the key
  }
}

/** Cache key: the same dish in the same language costs one search, however often it is tapped. */
export const cacheKey = (dish: string, lang: Lang): string => `${lang}:${cleanQuery(dish).toLowerCase()}`;

/** R-04: browser cache, newest MAX_CACHED dishes. Only answers that found something are kept (a miss may work later). */
export type VideoCache = Record<string, VideoAnswer>;

export function cleanCache(x: unknown): VideoCache {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return {};
  const out: VideoCache = {};
  for (const [k, v] of Object.entries(x).slice(-MAX_CACHED)) {
    const c = cleanVideo(v);
    if (found(c) && k.length <= MAX_QUERY + 4) out[k] = c;
  }
  return out;
}

export function remember(cache: VideoCache, key: string, v: VideoAnswer): VideoCache {
  if (!found(v)) return cache;
  const next = { ...cache };
  delete next[key]; // re-insert so it counts as the newest
  next[key] = v;
  const keys = Object.keys(next);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_CACHED))) delete next[k];
  return next;
}

export function loadVideoCache(): VideoCache {
  if (typeof window === "undefined") return {};
  try {
    return cleanCache(JSON.parse(localStorage.getItem(VIDEO_CACHE_KEY) ?? "{}"));
  } catch {
    return {};
  }
}

export function saveVideoCache(c: VideoCache): void {
  try {
    localStorage.setItem(VIDEO_CACHE_KEY, JSON.stringify(c));
  } catch {
    // storage full or blocked: the video still shows, it just isn't cached
  }
}
