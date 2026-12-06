// P4: 📸 log a meal eaten out from a photo (POST /api/log-photo). No real ILMU here: fetch is faked.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLogPhotoMessages } from "./textLog.ts";

const IMG = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";

test("log-photo prompt: photo and note go in the user message, language and fallback slot in the rules", () => {
  const [sys, user] = buildLogPhotoMessages(IMG, "zh", "dinner", "shared with 2 friends");
  assert.match(sys.content, /简体中文/);
  assert.match(sys.content, /"dinner"/);
  assert.ok(Array.isArray(user.content));
  assert.equal(user.content[0].text, "My note: shared with 2 friends");
  assert.equal(user.content[1].image_url.url, IMG);
  const [, bare] = buildLogPhotoMessages(IMG, "en", "lunch");
  assert.equal(bare.content[0].text, "What did I eat?");
});

const realFetch = globalThis.fetch;
const ilmuReply = (content, status = 200) => async () =>
  new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: "stop" }] }), { status });
let sent = null;
async function withFetch(fake, fn) {
  process.env.ILMU_API_KEY = "sk-test";
  globalThis.fetch = async (url, init) => {
    sent = JSON.parse(init.body);
    return fake();
  };
  try {
    return await fn();
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.ILMU_API_KEY;
  }
}
const mod = await import("../app/api/log-photo/route.ts");
const post = (body) => mod.POST(new Request("http://x", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));

test("api/log-photo: bad input and no key answer 200 with an error and no items", async () => {
  delete process.env.ILMU_API_KEY;
  delete process.env.SCAN_API_KEY;
  const cases = [
    ["{broken", "bad_image"],
    [{ image: "not a photo", lang: "en" }, "bad_image"],
    [{ image: "data:image/gif;base64,AAAA", lang: "en" }, "bad_image"],
    [{ image: `data:image/jpeg;base64,${"A".repeat(4_000_001)}`, lang: "en" }, "too_big"],
    [{ image: IMG, lang: "en" }, "no_key"],
  ];
  for (const [body, error] of cases) {
    const res = await post(body);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { items: [], source: "mock", error });
  }
});

test("api/log-photo: ILMU errors → ai_failed, empty answer → nothing_found, good answer → ilmu", async () => {
  for (const fake of [ilmuReply("", 500), ilmuReply("not json"), async () => { throw new Error("network"); }]) {
    const j = await (await withFetch(fake, () => post({ image: IMG, lang: "ms", hour: 20 }))).json();
    assert.deepEqual(j, { items: [], source: "mock", error: "ai_failed" });
  }
  let j = await (await withFetch(ilmuReply('{"items":[]}'), () => post({ image: IMG, lang: "en", hour: 20 }))).json();
  assert.deepEqual(j, { items: [], source: "ilmu", error: "nothing_found" });

  const reply = '{"items":[{"name":"char kuey teow","emoji":"🍜","nutrition":{"kcal":740,"protein":23}},{"name":"teh ais","emoji":"🧋","slot":"lunch"}]}';
  j = await (await withFetch(ilmuReply(reply), () => post({ image: IMG, lang: "en", hour: 20, note: "at the mamak" }))).json();
  assert.equal(j.source, "ilmu");
  assert.equal(j.items.length, 2);
  assert.equal(j.items[0].slot, "dinner"); // no slot from the AI → from the hour
  assert.equal(j.items[0].nutrition.kcal, 740);
  assert.equal(j.items[1].slot, "lunch");
  // the photo really went to the AI, with the note
  const userMsg = sent.messages[1].content;
  assert.equal(userMsg[1].image_url.url, IMG);
  assert.equal(userMsg[0].text, "My note: at the mamak");
});

test("moveEntry: a logged food moves to another meal; bad slot or unknown id change nothing", async () => {
  const { moveEntry, makeSaidEntry } = await import("./mealLog.ts");
  const a = makeSaidEntry({ name: "char kuey teow", emoji: "🍜", slot: "dinner" }, "2026-12-06", "a");
  const b = makeSaidEntry({ name: "teh ais", emoji: "🧋", slot: "dinner" }, "2026-12-06", "b");
  const moved = moveEntry([a, b], "a", "lunch");
  assert.deepEqual(moved.map((e) => e.slot), ["lunch", "dinner"]);
  assert.deepEqual(moveEntry([a, b], "zzz", "lunch"), [a, b]);
  assert.deepEqual(moveEntry([a, b], "a", "supper"), [a, b]);
});

test("photo memo: same photo + language + note → same key; remember keeps the newest 20, one per key", async () => {
  const { photoKey, remember, recall, MAX_MEMO } = await import("./photoMemo.ts");
  const k1 = await photoKey(IMG, "zh", "lunch");
  assert.equal(k1, await photoKey(IMG, "zh", " lunch "));
  assert.notEqual(k1, await photoKey(IMG, "en", "lunch"));
  assert.notEqual(k1, await photoKey(IMG + "A", "zh", "lunch"));
  const berry = [{ name: "蓝莓", emoji: "🫐", slot: "lunch", nutrition: { kcal: 80 } }];
  let memo = remember([], k1, berry);
  memo = remember(memo, k1, berry);
  assert.equal(memo.length, 1);
  assert.deepEqual(recall(memo, k1), berry);
  assert.equal(recall(memo, "nope"), null);
  for (let i = 0; i < 30; i++) memo = remember(memo, `k${i}`, berry);
  assert.equal(memo.length, MAX_MEMO);
  assert.equal(recall(memo, k1), null);
});

test("log routes ask ILMU with temperature 0", async () => {
  const j = await withFetch(ilmuReply('{"items":[{"name":"x","emoji":"🍽️"}]}'), () => post({ image: IMG, lang: "en", hour: 12 }));
  await j.json();
  assert.equal(sent.temperature, 0);
});
