// POST /api/plan with a mood: no ILMU key here, so this checks the backup path answers 200 with a valid plan.
import { test } from "node:test";
import assert from "node:assert/strict";

delete process.env.ILMU_API_KEY;
const { POST } = await import("../app/api/plan/route.ts");
const post = (body) => POST(new Request("http://x/api/plan", { method: "POST", body: JSON.stringify(body) }));

test("api: a mood is accepted, a bad mood is ignored, both give 3 safe meals", async () => {
  for (const mood of ["lazy", "light", "craving", "angry", 5, undefined]) {
    const res = await post({ pantry: [], profile: { allergies: ["peanut"], diet: "none", goal: "healthier" }, lang: "en", mood });
    assert.equal(res.status, 200);
    const plan = await res.json();
    assert.equal(plan.source, "mock");
    assert.deepEqual(plan.meals.map((m) => m.slot), ["breakfast", "lunch", "dinner"]);
  }
});

test("api: 🎲 swap with a mood still answers one dish for that slot", async () => {
  const res = await post({ pantry: [], profile: { allergies: [], diet: "none", goal: "healthier" }, lang: "en", mood: "lazy", slot: "dinner", exclude: [], avoid: [] });
  const plan = await res.json();
  assert.equal(plan.meals.length, 1);
  assert.equal(plan.meals[0].slot, "dinner");
});
