// P3 addendum (Isaac, 6 Dec): a real recipe source and a step-by-step video for each dish, from any website.
// Decisions: docs/intent/2026-12-06-p3-recipe-sources.md (S-01 to S-08).
// The dish itself is written by ILMU, so it has no source of its own. What we show is a *similar* recipe that
// really exists online, found by a lookup on our server. ILMU is never asked for links: a model invents URLs.
//   1. TheMealDB (free, no key): a recipe with a matching name gives its source page and its YouTube video.
//   2. TAVILY_API_KEY (optional, server-only): two web searches in the screen language, for dishes TheMealDB
//      does not know (most Malaysian and Chinese names): a recipe page, and one video page on a free video site.
// No search-results pages (Isaac: the user should not have to scroll): if nothing real is found, nothing is shown.
// Every link is checked (https only, short, a real video id) before it reaches the browser. Nothing here throws:
// any failure means "nothing found".
// Only the dish name leaves our server: never the pantry, profile, allergies or diet.
import type { Lang } from "./types";

export type RecipeSource = { url: string; title: string; site: string; from: "themealdb" | "web" };

/** What a lookup found. Either part may be missing. */
export type SourceFind = { source?: RecipeSource; videoId?: string; videoTitle?: string };

/** One video page on a site other than YouTube (opened in a new tab; only YouTube plays inside the app). */
export type VideoLink = { url: string; site: string; title: string };

export const SOURCE_TIMEOUT_MS = 5000;
const MAX_URL = 300;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

/** Search words, in the screen language, for the video search. */
export const VIDEO_WORD: Record<Lang, string> = { en: "recipe step by step", ms: "resepi langkah demi langkah", zh: "做法 步骤" };
export const SOURCE_WORD: Record<Lang, string> = { en: "recipe", ms: "resepi", zh: "做法" };

/** Social and video sites are not recipe pages: the web search skips them for the source link. */
export const NOT_A_SOURCE = ["youtube.com", "youtu.be", "facebook.com", "instagram.com", "tiktok.com", "pinterest.com", "x.com", "twitter.com"];

/** An https link we are willing to show, or null. No other scheme (javascript:, data:, http:) gets through. */
export function cleanUrl(x: unknown): string | null {
  if (typeof x !== "string" || x.length > MAX_URL) return null;
  try {
    const u = new URL(x.trim());
    if (u.protocol !== "https:" || !u.hostname.includes(".") || u.username || u.password) return null;
    return u.toString();
  } catch {
    return null;
  }
}

/** "rasamalaysia.com" from "https://www.rasamalaysia.com/..." */
export function siteOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

const isHost = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`);

/** The 11-character id in a YouTube watch, short, embed or youtu.be link; else null. */
export function youtubeId(x: unknown): string | null {
  const url = cleanUrl(x);
  if (!url) return null;
  const u = new URL(url);
  const host = u.hostname.replace(/^(www|m)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = u.pathname.split("/")[1] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1] ?? null;
  }
  return id && VIDEO_ID.test(id) ? id : null;
}

/** Free video sites that need no login, and the address shape that proves a link is one video (not a channel or a search). */
export const VIDEO_SITES: { domain: string; path: RegExp }[] = [
  { domain: "bilibili.com", path: /^\/video\/(BV[A-Za-z0-9]{10}|av\d+)\/?$/ },
  { domain: "vimeo.com", path: /^\/\d{6,12}\/?$/ },
  { domain: "dailymotion.com", path: /^\/video\/[A-Za-z0-9]{5,12}\/?$/ },
];

/** A direct link to one video on a free video site, or null. YouTube links are handled by youtubeId instead. */
export function videoPage(x: unknown): string | null {
  const url = cleanUrl(x);
  if (!url) return null;
  const u = new URL(url);
  const host = u.hostname.replace(/^(www|m)\./, "");
  return VIDEO_SITES.some((v) => isHost(host, v.domain) && v.path.test(u.pathname)) ? url : null;
}

const text = (v: unknown, max = 120) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** A source we are willing to show, or undefined. */
export function cleanSource(x: unknown): RecipeSource | undefined {
  if (typeof x !== "object" || x === null) return undefined;
  const o = x as Record<string, unknown>;
  const url = cleanUrl(o.url);
  if (!url || (o.from !== "themealdb" && o.from !== "web")) return undefined;
  return { url, title: text(o.title) || siteOf(url), site: siteOf(url), from: o.from };
}

// ---------- TheMealDB ----------

const words = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length >= 3);
const FILLER = new Set(["with", "and", "the", "style", "dengan", "dan"]);

/** TheMealDB's dish counts as the same dish only if every main word of its name is in ours ("Beef Rendang" ⊂ "Beef rendang with rice"). */
export function sameDish(ours: string, theirs: string): boolean {
  const mine = new Set(words(ours));
  const need = words(theirs).filter((w) => !FILLER.has(w));
  return need.length > 0 && need.every((w) => mine.has(w));
}

/** TheMealDB searches names by substring, so try the whole name, then its first and last two words. Latin script only. */
export function mealDbQueries(dish: string): string[] {
  if (!/^[\x20-\x7e]+$/.test(dish)) return [];
  const w = dish.split(/\s+/).filter((x) => x && !FILLER.has(x.toLowerCase()));
  const out = [dish, w.slice(0, 2).join(" "), w.slice(-2).join(" ")].filter((q) => q.split(" ").join("").length >= 4);
  return [...new Set(out)];
}

/** The first meal in a TheMealDB answer whose name matches our dish. */
export function pickMeal(body: unknown, dish: string): SourceFind {
  const meals = (body as { meals?: unknown })?.meals;
  if (!Array.isArray(meals)) return {};
  for (const m of meals) {
    const o = (m ?? {}) as Record<string, unknown>;
    const name = text(o.strMeal);
    if (!name || !sameDish(dish, name)) continue;
    const found: SourceFind = {};
    const src = cleanSource({ url: o.strSource, title: name, from: "themealdb" });
    if (src) found.source = src;
    const vid = youtubeId(o.strYoutube);
    if (vid) {
      found.videoId = vid;
      found.videoTitle = name;
    }
    if (found.source || found.videoId) return found;
  }
  return {};
}

type Opts = { fetchFn?: typeof fetch; timeoutMs?: number };

export async function findMealDb(dish: string, opts: Opts = {}): Promise<SourceFind> {
  for (const q of mealDbQueries(dish)) {
    try {
      const res = await (opts.fetchFn ?? fetch)(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`, {
        signal: AbortSignal.timeout(opts.timeoutMs ?? SOURCE_TIMEOUT_MS),
      });
      if (!res.ok) return {};
      const found = pickMeal(await res.json(), dish);
      if (found.source || found.videoId) return found;
    } catch {
      return {}; // down or slow: don't try the other queries
    }
  }
  return {};
}

// ---------- Web search (Tavily, optional key) ----------

/** The first result that is a recipe page on a normal website. */
export function pickWebResult(body: unknown): RecipeSource | undefined {
  const results = (body as { results?: unknown })?.results;
  if (!Array.isArray(results)) return undefined;
  for (const r of results) {
    const o = (r ?? {}) as Record<string, unknown>;
    const src = cleanSource({ url: o.url, title: o.title, from: "web" });
    if (src && !NOT_A_SOURCE.some((d) => isHost(src.site, d))) return src;
  }
  return undefined;
}

export async function findWebSource(dish: string, lang: Lang, opts: Opts & { key?: string } = {}): Promise<RecipeSource | undefined> {
  const key = opts.key ?? process.env.TAVILY_API_KEY;
  if (!key || !dish.trim()) return undefined;
  try {
    const res = await (opts.fetchFn ?? fetch)("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        query: `${dish} ${SOURCE_WORD[lang]}`,
        max_results: 5,
        search_depth: "basic",
        exclude_domains: NOT_A_SOURCE,
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? SOURCE_TIMEOUT_MS),
    });
    if (!res.ok) return undefined;
    return pickWebResult(await res.json());
  } catch {
    return undefined; // never log: the request holds the key
  }
}

/** The first result that is one video: YouTube (id, plays in the app) or another free video site (link). */
export function pickWebVideo(body: unknown): { videoId?: string; link?: VideoLink } {
  const results = (body as { results?: unknown })?.results;
  if (!Array.isArray(results)) return {};
  for (const r of results) {
    const o = (r ?? {}) as Record<string, unknown>;
    const title = text(o.title);
    const id = youtubeId(o.url);
    if (id) return { videoId: id, link: { url: `https://www.youtube.com/watch?v=${id}`, site: "youtube.com", title } };
    const page = videoPage(o.url);
    if (page) return { link: { url: page, site: siteOf(page), title } };
  }
  return {};
}

export async function findWebVideo(dish: string, lang: Lang, opts: Opts & { key?: string } = {}): Promise<{ videoId?: string; link?: VideoLink }> {
  const key = opts.key ?? process.env.TAVILY_API_KEY;
  if (!key || !dish.trim()) return {};
  try {
    const res = await (opts.fetchFn ?? fetch)("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        query: `${dish} ${VIDEO_WORD[lang]}`,
        max_results: 10,
        search_depth: "basic",
        include_domains: ["youtube.com", ...VIDEO_SITES.map((v) => v.domain)],
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? SOURCE_TIMEOUT_MS),
    });
    if (!res.ok) return {};
    return pickWebVideo(await res.json());
  } catch {
    return {};
  }
}
