// P3: recipe videos, Maps links, 7 / 30 days. Decisions: docs/intent/2026-12-05-p3-outside-world.md (R-16).
// No real YouTube call: findVideo gets a fake fetch, and the route runs with no key.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cacheKey, cleanCache, cleanQuery, cleanVideo, findVideo, MAX_CACHED, NO_VIDEO, pickVideo, remember, unescapeHtml, youtubeSearchUrl,
} from "./video.ts";
import { DINE_OUT, dineOutUrl, groceryUrl, mapsSearchUrl } from "./outside.ts";
import { cleanRange, showDateLabel } from "./weekRange.ts";
import { weekSummary } from "./mealLog.ts";

const LANGS = ["en", "ms", "zh"];
const DIETS = ["none", "halal", "vegetarian", "vegan"];
const ID = "dQw4w9WgXcQ";
const ok = (body) => async () => new Response(JSON.stringify(body), { status: 200 });
const ytBody = (id = ID) => ({ items: [{ id: { kind: "youtube#video", videoId: id }, snippet: { title: "Mom&#39;s fried rice &amp; egg", channelTitle: "Kak Ros" } }] });

// ---------- input cleaning ----------
test("video: cleanQuery keeps text only, one line, at most 80 characters", () => {
  assert.equal(cleanQuery("  Nasi\n goreng\t kampung "), "Nasi goreng kampung");
  assert.equal(cleanQuery("<script>x</script>"), "script x /script");
  assert.equal(cleanQuery("a".repeat(200)).length, 80);
  for (const bad of [undefined, null, 5, {}, ["x"]]) assert.equal(cleanQuery(bad), "");
});

test("video: YouTube search link has the dish plus the recipe word, URL-encoded", () => {
  assert.equal(youtubeSearchUrl("Nasi goreng & telur", "en"), "https://www.youtube.com/results?search_query=Nasi%20goreng%20%26%20telur%20recipe");
  assert.ok(youtubeSearchUrl("Nasi goreng", "ms").endsWith("resepi"));
  assert.ok(decodeURIComponent(youtubeSearchUrl("番茄炒蛋", "zh")).endsWith("番茄炒蛋 做法"));
});

test("video: titles are un-escaped; bad ids are refused", () => {
  assert.equal(unescapeHtml("Mom&#39;s &quot;best&quot; &amp; &lt;easy&gt;"), `Mom's "best" & <easy>`);
  assert.deepEqual(cleanVideo({ videoId: "short" }), NO_VIDEO);
  assert.deepEqual(cleanVideo({ videoId: "javascript:1" }), NO_VIDEO);
  assert.deepEqual(cleanVideo(null), NO_VIDEO);
  assert.equal(cleanVideo({ videoId: ID, title: "x".repeat(300) }).title.length, 120);
});

test("video: pickVideo takes the first item with a real video id", () => {
  const body = { items: [{ id: { kind: "youtube#channel", channelId: "x" } }, ytBody().items[0]] };
  assert.deepEqual(pickVideo(body), { videoId: ID, title: "Mom's fried rice & egg", channel: "Kak Ros" });
  for (const bad of [null, {}, { items: "x" }, { items: [] }]) assert.deepEqual(pickVideo(bad), NO_VIDEO);
});

// ---------- findVideo: every failure is { videoId: null } ----------
test("video: no key or empty dish → no call at all", async () => {
  let calls = 0;
  const spy = async () => { calls++; return new Response("{}"); };
  assert.deepEqual(await findVideo("Nasi lemak", "en", { key: "", fetchFn: spy }), NO_VIDEO);
  assert.deepEqual(await findVideo("   ", "en", { key: "k", fetchFn: spy }), NO_VIDEO);
  assert.equal(calls, 0);
});

test("video: a good answer gives the video; only the dish name and safe filters are sent", async () => {
  let sent = "";
  const spy = async (url) => { sent = String(url); return ok(ytBody())(); };
  const v = await findVideo("Nasi lemak", "ms", { key: "test-key", fetchFn: spy });
  assert.equal(v.videoId, ID);
  const p = new URL(sent).searchParams;
  assert.equal(p.get("q"), "Nasi lemak resepi");
  assert.equal(p.get("safeSearch"), "strict");
  assert.equal(p.get("videoEmbeddable"), "true");
  assert.equal(p.get("type"), "video");
  assert.equal(p.get("regionCode"), "MY");
  assert.equal(p.get("relevanceLanguage"), "ms");
});

test("video: HTTP error, quota used up, bad JSON, throw, timeout, no result → { videoId: null }", async () => {
  const cases = [
    async () => new Response("{}", { status: 500 }),
    async () => new Response(JSON.stringify({ error: { code: 403, errors: [{ reason: "quotaExceeded" }] } }), { status: 403 }),
    async () => new Response("not json", { status: 200 }),
    async () => { throw new Error("network down"); },
    // hangs until aborted. The 2 s timer keeps Node 22 alive: AbortSignal.timeout's own timer does not,
    // and without it the runner cancels the rest of this file ("event loop has already resolved").
    (_url, init) =>
      new Promise((resolve, reject) => {
        const hang = setTimeout(() => resolve(new Response("{}")), 2000);
        init.signal.addEventListener("abort", () => {
          clearTimeout(hang);
          reject(init.signal.reason);
        });
      }),
    ok({ items: [] }),
    ok(ytBody("bad")),
  ];
  for (const fetchFn of cases) {
    assert.deepEqual(await findVideo("Nasi lemak", "en", { key: "k", fetchFn, timeoutMs: 30 }), NO_VIDEO);
  }
});

// ---------- browser cache ----------
test("video: cache keeps only videos, newest 50, and a repeat moves to newest", () => {
  let c = {};
  for (let i = 0; i < MAX_CACHED + 5; i++) c = remember(c, cacheKey(`dish ${i}`, "en"), { videoId: ID, title: "t", channel: "c" });
  assert.equal(Object.keys(c).length, MAX_CACHED);
  assert.ok(!(cacheKey("dish 0", "en") in c));
  c = remember(c, cacheKey("dish 10", "en"), { videoId: ID });
  assert.equal(Object.keys(c).at(-1), cacheKey("dish 10", "en"));
  assert.equal(remember(c, "x", NO_VIDEO), c);
  assert.equal(cacheKey(" Nasi  LEMAK ", "zh"), "zh:nasi lemak");
  assert.deepEqual(cleanCache({ a: { videoId: "bad" }, b: { videoId: ID } }), { b: { videoId: ID, title: "", channel: "" } });
  for (const bad of [null, [], "x"]) assert.deepEqual(cleanCache(bad), {});
});

// ---------- GET /api/video ----------
test("api/video: no key → 200 { videoId: null } for good and bad input", async () => {
  delete process.env.YOUTUBE_API_KEY;
  const { GET } = await import("../app/api/video/route.ts");
  for (const qs of ["q=Nasi%20lemak&lang=ms", "", "q=&lang=xx", `q=${"a".repeat(500)}`, "lang=zh"]) {
    const res = await GET(new Request(`http://x/api/video?${qs}`));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), NO_VIDEO);
  }
});

// ---------- Maps links ----------
test("maps: links are Google Maps search URLs, encoded, in the screen language", () => {
  assert.equal(mapsSearchUrl(" a & b "), "https://www.google.com/maps/search/?api=1&query=a%20%26%20b");
  for (const lang of LANGS) {
    assert.ok(groceryUrl(lang).startsWith("https://www.google.com/maps/search/?api=1&query="));
    for (const diet of DIETS) assert.equal(dineOutUrl(diet, lang), mapsSearchUrl(DINE_OUT[lang][diet]));
  }
  assert.ok(decodeURIComponent(dineOutUrl("halal", "ms")).includes("halal"));
  assert.ok(decodeURIComponent(dineOutUrl("vegetarian", "zh")).includes("素食"));
});

test("maps: unknown diet counts as none; no allergy word can reach a link", () => {
  for (const lang of LANGS) {
    for (const bad of [undefined, "pork-free", 5, { diet: "halal" }]) assert.equal(dineOutUrl(bad, lang), dineOutUrl("none", lang));
  }
  // links are built only from fixed words, so a profile's allergies have no way in
  const all = LANGS.flatMap((l) => [groceryUrl(l), ...DIETS.map((d) => dineOutUrl(d, l))]).map(decodeURIComponent).join(" ").toLowerCase();
  for (const word of ["peanut", "shellfish", "egg", "milk", "allerg", "alahan", "过敏", "kacang"]) assert.ok(!all.includes(word), word);
});

// ---------- 7 / 30 days ----------
test("week range: only 7 or 30; anything else is 7", () => {
  assert.equal(cleanRange("30"), 30);
  assert.equal(cleanRange(30), 30);
  for (const bad of [null, "7", "31", "month", 0]) assert.equal(cleanRange(bad), 7);
});

test("week range: 30-day labels on today and every 7th day before it; 7-day labels on every day", () => {
  const on = [...Array(30).keys()].filter((i) => showDateLabel(i, 30));
  assert.deepEqual(on, [1, 8, 15, 22, 29]);
  assert.ok([...Array(7).keys()].every((i) => showDateLabel(i, 7)));
});

test("week range: 30-day summary covers 30 days ending today and counts older meals the 7-day one leaves out", () => {
  const e = (date, kcal) => ({ id: date, date, slot: "lunch", name: "x", emoji: "🍽️", rescued: ["spinach"], loggedAt: `${date}T12:00:00Z`, nutrition: { kcal, protein: 1, carbs: 1, fat: 1, fibre: 1, sugar: 1, salt: 0.1 } });
  const log = [e("2026-11-01", 900), e("2026-11-10", 500), e("2026-12-01", 600), e("2026-12-05", 400)];
  const m = weekSummary(log, "2026-12-05", 30);
  assert.equal(m.days.length, 30);
  assert.equal(m.days[0].date, "2026-11-06");
  assert.equal(m.days[29].date, "2026-12-05");
  assert.equal(m.meals, 3); // 1 Nov is older than 30 days
  assert.equal(weekSummary(log, "2026-12-05", 7).meals, 2);
});
