// P3 addendum: real recipe sources and direct videos. Decisions: docs/intent/2026-12-06-p3-recipe-sources.md (R-24).
// No real network call: every lookup gets a fake fetch.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cleanSource, cleanUrl, findMealDb, findWebSource, findWebVideo, mealDbQueries, pickMeal, pickWebResult, pickWebVideo, sameDish, siteOf,
  videoPage, youtubeId,
} from "./recipeSource.ts";
import { cleanVideo, NO_VIDEO } from "./video.ts";

const ID = "Ot-dmfBaZrA";
const ok = (body) => async () => new Response(JSON.stringify(body), { status: 200 });
const rendang = { meals: [{ strMeal: "Beef Rendang", strSource: "https://rasamalaysia.com/beef-rendang-recipe-rendang-daging/", strYoutube: `https://www.youtube.com/watch?v=${ID}` }] };

test("links: only https, no login part, at most 300 characters", () => {
  assert.equal(cleanUrl("https://rasamalaysia.com/a"), "https://rasamalaysia.com/a");
  for (const bad of ["http://a.com", "javascript:alert(1)", "data:text/html,x", "https://user:pw@a.com", "https://localhost/x", `https://a.com/${"x".repeat(300)}`, 5, null, "not a url"]) {
    assert.equal(cleanUrl(bad), null, String(bad));
  }
  assert.equal(siteOf("https://www.rasamalaysia.com/a"), "rasamalaysia.com");
});

test("links: YouTube ids from watch, short, embed and youtu.be links; nothing else", () => {
  for (const u of [`https://www.youtube.com/watch?v=${ID}`, `https://youtu.be/${ID}`, `https://m.youtube.com/shorts/${ID}`, `https://www.youtube.com/embed/${ID}`]) assert.equal(youtubeId(u), ID, u);
  for (const u of ["https://www.youtube.com/results?search_query=rendang", "https://www.youtube.com/@KakRos", "https://evil.com/watch?v=Ot-dmfBaZrA", "https://www.youtube.com/watch?v=short"]) {
    assert.equal(youtubeId(u), null, u);
  }
});

test("links: one video page on a free video site; search, channel and login sites refused", () => {
  for (const u of ["https://www.bilibili.com/video/BV1xx411c7mD", "https://vimeo.com/123456789", "https://www.dailymotion.com/video/x8abcde"]) assert.equal(videoPage(u), u, u);
  for (const u of ["https://search.bilibili.com/all?keyword=x", "https://vimeo.com/channels/food", "https://www.facebook.com/watch?v=1", "https://www.tiktok.com/@a/video/1", "https://notbilibili.com/video/BV1xx411c7mD"]) {
    assert.equal(videoPage(u), null, u);
  }
});

test("TheMealDB: same dish only when every main word of its name is in ours; Latin names only", () => {
  assert.ok(sameDish("Beef rendang with brown rice", "Beef Rendang"));
  assert.ok(!sameDish("Chicken rendang", "Beef Rendang"));
  assert.ok(!sameDish("Beef rendang", ""));
  assert.deepEqual(mealDbQueries("泰式柠檬蒸鱼"), []);
  assert.deepEqual(mealDbQueries("Beef rendang with brown rice"), ["Beef rendang with brown rice", "Beef rendang", "brown rice"]);
});

test("TheMealDB: a match gives a real source and its YouTube id", async () => {
  const f = pickMeal(rendang, "Beef rendang with rice");
  assert.equal(f.videoId, ID);
  assert.deepEqual(f.source, { url: "https://rasamalaysia.com/beef-rendang-recipe-rendang-daging/", title: "Beef Rendang", site: "rasamalaysia.com", from: "themealdb" });
  assert.deepEqual(pickMeal(rendang, "Chicken soup"), {});
  assert.deepEqual(pickMeal({ meals: [{ strMeal: "Beef Rendang", strSource: "javascript:x", strYoutube: "" }] }, "Beef Rendang"), {});
  for (const bad of [null, {}, { meals: null }, { meals: "x" }]) assert.deepEqual(pickMeal(bad, "Beef Rendang"), {});
});

test("TheMealDB: sends only the dish name; errors, throws and no match → nothing", async () => {
  const urls = [];
  const spy = async (u) => (urls.push(String(u)), new Response(JSON.stringify(rendang)));
  assert.equal((await findMealDb("Beef rendang", { fetchFn: spy })).videoId, ID);
  assert.equal(urls[0], "https://www.themealdb.com/api/json/v1/1/search.php?s=Beef%20rendang");
  assert.deepEqual(await findMealDb("Beef rendang", { fetchFn: async () => new Response("x", { status: 500 }) }), {});
  assert.deepEqual(await findMealDb("Beef rendang", { fetchFn: async () => { throw new Error("down"); } }), {});
  assert.deepEqual(await findMealDb("Beef rendang", { fetchFn: async () => new Response("not json") }), {});
  let calls = 0;
  assert.deepEqual(await findMealDb("番茄炒蛋", { fetchFn: async () => (calls++, new Response("{}")) }), {});
  assert.equal(calls, 0);
});

test("web: source skips video and social sites; video takes YouTube or a free video page", () => {
  const body = { results: [
    { url: "https://www.youtube.com/watch?v=" + ID, title: "yt" },
    { url: "https://www.facebook.com/x", title: "fb" },
    { url: "javascript:alert(1)", title: "bad" },
    { url: "https://kuali.com/recipe/steamed-fish", title: "Steamed fish  with lime" },
  ] };
  assert.deepEqual(pickWebResult(body), { url: "https://kuali.com/recipe/steamed-fish", title: "Steamed fish with lime", site: "kuali.com", from: "web" });
  assert.equal(pickWebVideo(body).videoId, ID);
  assert.deepEqual(pickWebVideo({ results: [{ url: "https://search.bilibili.com/all?keyword=x" }, { url: "https://www.bilibili.com/video/BV1xx411c7mD", title: "泰式柠檬鱼" }] }), {
    link: { url: "https://www.bilibili.com/video/BV1xx411c7mD", site: "bilibili.com", title: "泰式柠檬鱼" },
  });
  for (const bad of [null, {}, { results: "x" }, { results: [] }]) {
    assert.equal(pickWebResult(bad), undefined);
    assert.deepEqual(pickWebVideo(bad), {});
  }
});

test("web: no key → no call; the key goes in the header, only the dish name in the query; failures → nothing", async () => {
  let calls = 0;
  const count = async () => (calls++, new Response("{}"));
  assert.equal(await findWebSource("Nasi lemak", "ms", { key: "", fetchFn: count }), undefined);
  assert.deepEqual(await findWebVideo("Nasi lemak", "ms", { key: "", fetchFn: count }), {});
  assert.equal(calls, 0);
  let sent;
  const spy = async (u, init) => ((sent = { u, init }), new Response(JSON.stringify({ results: [{ url: "https://kuali.com/nasi-lemak", title: "Nasi lemak" }] })));
  assert.equal((await findWebSource("Nasi lemak", "ms", { key: "tvly-test", fetchFn: spy })).site, "kuali.com");
  assert.equal(sent.u, "https://api.tavily.com/search");
  assert.equal(sent.init.headers.Authorization, "Bearer tvly-test");
  assert.equal(JSON.parse(sent.init.body).query, "Nasi lemak resepi");
  assert.ok(!sent.init.body.includes("tvly-test"));
  for (const fetchFn of [async () => new Response("x", { status: 429 }), async () => { throw new Error("t"); }, async () => new Response("not json")]) {
    assert.equal(await findWebSource("Nasi lemak", "en", { key: "k", fetchFn }), undefined);
    assert.deepEqual(await findWebVideo("Nasi lemak", "en", { key: "k", fetchFn }), {});
  }
});

test("answer: cleanVideo keeps a checked link and source, drops bad ones", () => {
  const v = cleanVideo({ videoId: null, link: { url: "https://vimeo.com/123456789", title: "t" }, source: { url: "https://kuali.com/a", title: "A", from: "web" } });
  assert.deepEqual(v, { videoId: null, link: { url: "https://vimeo.com/123456789", site: "vimeo.com", title: "t" }, source: { url: "https://kuali.com/a", title: "A", site: "kuali.com", from: "web" } });
  assert.deepEqual(cleanVideo({ videoId: null, link: { url: "javascript:1" }, source: { url: "https://a.com", from: "ai" } }), NO_VIDEO);
  assert.equal(cleanSource({ url: "https://a.com/x", title: "", from: "web" }).title, "a.com");
});
