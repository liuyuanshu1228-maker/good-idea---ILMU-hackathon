// A fake ILMU server: when it sends recipes with too few steps, the plan uses backup recipes for those slots.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";

let reply = {};
const server = createServer((req, res) => {
  req.resume();
  req.on("end", () => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(reply) }, finish_reason: "stop" }] }));
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
process.env.ILMU_BASE_URL = `http://127.0.0.1:${server.address().port}/v1`;
process.env.ILMU_API_KEY = "fake-key-for-test";
after(() => server.close());
const { POST } = await import("../app/api/plan/route.ts");
const post = async (body) => (await POST(new Request("http://x/api/plan", { method: "POST", body: JSON.stringify({ pantry: [], profile: { allergies: [], diet: "none", goal: "healthier" }, lang: "en", ...body }) }))).json();

const full = (slot, name) => ({ slot, name, emoji: "🍽️", why: "", minutes: 10, ingredients: ["egg"], uses: [], missing: [], steps: ["a one", "b two", "c three", "d four", "e five"].map((t) => ({ emoji: "🔪", text: t })) });
const thin = (slot, name) => ({ ...full(slot, name), steps: [{ emoji: "🍳", text: "Cook everything." }] });

test("one 1-step recipe from the AI is replaced by a backup recipe, the good ones stay", async () => {
  reply = { meals: [full("breakfast", "AI breakfast"), thin("lunch", "AI thin lunch"), full("dinner", "AI dinner")] };
  const plan = await post({});
  assert.equal(plan.source, "ilmu");
  assert.deepEqual(plan.meals.map((m) => m.slot), ["breakfast", "lunch", "dinner"]);
  assert.equal(plan.meals[0].name, "AI breakfast");
  assert.equal(plan.meals[2].name, "AI dinner");
  assert.notEqual(plan.meals[1].name, "AI thin lunch");
  for (const m of plan.meals) assert.ok(m.steps.length >= 3, `${m.name}: ${m.steps.length} steps`);
});

test("all recipes too thin: the whole plan is the backup plan, labelled mock", async () => {
  reply = { meals: [thin("breakfast", "x"), thin("lunch", "y"), thin("dinner", "z")] };
  const plan = await post({});
  assert.equal(plan.source, "mock");
  for (const m of plan.meals) assert.ok(m.steps.length >= 5);
});

test("🎲 swap: a 1-step answer is not shown, a backup dish is", async () => {
  reply = { meals: [thin("dinner", "AI thin dinner")] };
  const plan = await post({ slot: "dinner", exclude: [], avoid: [] });
  assert.equal(plan.meals.length, 1);
  assert.notEqual(plan.meals[0].name, "AI thin dinner");
  assert.ok(plan.meals[0].steps.length >= 5);
  reply = { meals: [full("dinner", "AI good dinner")] };
  assert.equal((await post({ slot: "dinner", exclude: [], avoid: [] })).meals[0].name, "AI good dinner");
});
