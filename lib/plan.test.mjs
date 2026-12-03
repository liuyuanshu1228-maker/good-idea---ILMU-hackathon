// Run: npx tsx --test lib/plan.test.mjs   (these files import each other without ".ts", which plain node can't follow)
import { test } from "node:test";
import assert from "node:assert/strict";
import { mockAlternative, mockMeals, mockPlan } from "./mockPlan.ts";
import { extractJson, parseMeals } from "./parsePlan.ts";
import { buildMessages, pantryLines } from "./prompt.ts";

const T = "2026-12-04";
const item = (name, expiresOn = null, qty = "") => ({ id: name, name, qty, addedOn: T, expiresOn });
const none = { allergies: [], diet: "none", goal: "healthier" };

test("mock plan: 3 meals, one per slot, in order", () => {
  const plan = mockPlan([], none, "en", T);
  assert.deepEqual(plan.meals.map((m) => m.slot), ["breakfast", "lunch", "dinner"]);
  assert.equal(plan.source, "mock");
  for (const m of plan.meals) assert.ok(m.steps.length >= 5 && m.name && m.emoji);
});

test("every mock tutorial is detailed: 6+ steps, with amounts and times, in all 3 languages", () => {
  for (const lang of ["en", "ms", "zh"]) {
    for (const slot of ["breakfast", "lunch", "dinner"]) {
      for (const diet of ["none", "vegan", "halal"]) {
        for (const m of mockMeals([], { allergies: [], diet }, lang, [slot], T)) {
          assert.ok(m.steps.length >= 6, `${lang} ${m.name} has ${m.steps.length} steps`);
          const all = m.steps.map((s) => s.text).join(" ");
          assert.match(all, /\d/, `${m.name}: no amounts or times`);
          assert.ok(m.steps.every((s) => s.text.length > 4 && s.emoji), `${m.name}: empty step`);
        }
      }
    }
  }
});

test("mock plan picks dishes that use the pantry, expiring first", () => {
  const pantry = [item("spinach", "2026-12-05"), item("eggs", "2026-12-20"), item("fish", "2026-12-05"), item("ginger")];
  const [b, l, d] = mockMeals(pantry, none, "en", undefined, T);
  assert.ok(b.uses.includes("spinach") && b.uses.includes("egg"), b.name);
  assert.match(b.why, /spinach/);
  // fish goes into exactly one meal, with the ginger
  assert.equal([b, l, d].filter((m) => m.uses.includes("fish")).length, 1);
  assert.ok([l, d].some((m) => m.uses.includes("fish") && m.uses.includes("ginger")));
});

test("plan is built from YOUR pantry, not only fixed recipes", () => {
  const pantry = [item("kangkung", "2026-12-05"), item("mushroom", "2026-12-06"), item("eggs"), item("prawn", "2026-12-05"), item("long bean"), item("garlic")];
  const [b, l] = mockMeals(pantry, none, "en", undefined, T);
  assert.equal(b.name, "Kangkung and mushroom egg scramble");
  assert.match(b.steps.map((s) => s.text).join(" "), /Beat 2 eggs/);
  assert.ok(l.uses.includes("prawn") && l.uses.includes("long bean") && l.uses.includes("garlic"), l.name);
  const zh = mockMeals(pantry, none, "zh", ["breakfast"], T)[0];
  assert.match(zh.name, /炒蛋/);
});

test("🎲 reroll gives a different dish each time, never an unsafe one", () => {
  const pantry = [item("chicken", "2026-12-05"), item("fish"), item("choy sum"), item("ginger"), item("rice")];
  const shown = [];
  const avoid = [];
  for (let i = 0; i < 4; i++) {
    const m = mockAlternative("dinner", pantry, none, "en", shown, avoid, T);
    assert.ok(m && !shown.includes(m.name), `repeat: ${m?.name} in ${shown}`);
    shown.push(m.name);
    avoid.push(...m.ingredients);
  }
  // runs out of new dishes: still answers, but not the one on screen right now
  const many = Array.from({ length: 20 }, () => null);
  let last = shown[shown.length - 1];
  for (const _ of many) {
    const m = mockAlternative("dinner", pantry, none, "en", shown, avoid, T);
    assert.ok(m && m.name !== last);
    shown.push(m.name);
    last = m.name;
  }
  const veg = mockAlternative("dinner", pantry, { allergies: ["fish"], diet: "vegetarian" }, "en", [], [], T);
  assert.ok(veg && !veg.ingredients.some((k) => ["chicken", "fish"].includes(k)), veg?.name);
});

test("mock plan: chicken breast counts as chicken, most urgent item named, variety across meals", () => {
  const pantry = [item("chicken breast", "2026-12-06"), item("tofu", "2026-12-06"), item("spinach", "2026-12-05"), item("rice")];
  const meals = mockMeals(pantry, none, "en", undefined, T);
  const lunch = meals[1];
  assert.ok(lunch.uses.includes("chicken breast") && !lunch.missing.includes("chicken"));
  assert.match(meals[0].why, /spinach/); // spinach (1 day) beats tofu (2 days)
  assert.equal(meals.filter((m) => m.ingredients.includes("tofu")).length, 1);
});

test("every mock dish lists seasonings, staples never go on the shopping list", () => {
  const meals = mockMeals([], none, "en", undefined, T);
  for (const m of meals) assert.ok(m.seasonings.length > 0, m.name);
  const fish = mockMeals([item("fish"), item("ginger"), item("spring onion")], { allergies: ["egg"], diet: "none" }, "en", ["dinner"], T)[0];
  assert.equal(fish.name, "Steamed ginger fish");
  assert.ok(fish.seasonings.includes("soy sauce") && fish.missing.includes("soy sauce"));
  assert.ok(!fish.missing.includes("salt") && !fish.missing.includes("cooking oil"));
  assert.match(fish.steps.map((s) => s.text).join(" "), /1 tbsp soy sauce/);
  const zh = mockMeals([], none, "zh", ["lunch"], T)[0];
  assert.ok(zh.seasonings.includes("盐"));
});

test("soy allergy also removes dishes whose only soy is the soy sauce seasoning", () => {
  const meals = mockMeals([item("fish"), item("ginger")], { allergies: ["soy"], diet: "none" }, "en", ["dinner"], T);
  assert.ok(!meals.some((m) => m.seasonings.includes("soy sauce")));
});

test("mock plan respects allergies and diet", () => {
  const veganNoSoy = { allergies: ["soy"], diet: "vegan", goal: "healthier" };
  const meals = mockMeals([], veganNoSoy, "en", undefined, T);
  const names = meals.map((m) => m.name);
  assert.ok(!names.includes("Spinach omelette") && !names.includes("Tofu and broccoli stir-fry"));
  assert.ok(names.includes("Potato tomato curry"));
  // egg + gluten + dairy: only the tofu scramble or the water-based oat porridge are safe
  const strict = mockMeals([], { allergies: ["egg", "gluten", "dairy"], diet: "none" }, "en", ["breakfast"], T);
  assert.ok(["Tofu scramble with spinach", "Banana oat porridge"].includes(strict[0].name), strict[0].name);
});

test("mock plan speaks Malay and Chinese, pantry typed in any language", () => {
  const zh = mockMeals([item("菠菜", "2026-12-05")], none, "zh", ["breakfast"], T)[0];
  assert.equal(zh.name, "菠菜煎蛋");
  assert.ok(zh.uses.includes("菠菜"));
  assert.match(zh.why, /菠菜/);
  const ms = mockMeals([], none, "ms", ["lunch"], T)[0];
  assert.ok(ms.steps[0].text.length > 0 && /[a-z]/i.test(ms.name));
});

test("parseMeals keeps good meals and drops broken ones", () => {
  const raw = extractJson('Sure! ```json\n{"meals":[' +
    '{"slot":"breakfast","name":"Roti telur","emoji":"🍳","minutes":"10","ingredients":["roti","telur"],"steps":[{"emoji":"🍳","text":"Goreng"}]},' +
    '{"slot":"lunch","name":"","steps":[{"text":"x"}]},' +
    '{"slot":"dinner","name":"Sup sayur","steps":["Rebus sayur"]},' +
    '{"slot":"dinner","name":"Duplicate","steps":["x"]}]}\n```');
  const meals = parseMeals(raw);
  assert.deepEqual(meals.map((m) => m.name), ["Roti telur", "Sup sayur"]);
  assert.equal(meals[0].minutes, 10);
  assert.deepEqual(meals[1].steps, [{ emoji: "👉", text: "Rebus sayur" }]);
  assert.deepEqual(meals[0].seasonings, []);
  assert.deepEqual(parseMeals("nonsense"), []);
  assert.throws(() => extractJson("no json here"));
});

test("prompt lists expiring food first and names allergies and language", () => {
  const lines = pantryLines([item("rice"), item("milk", "2026-12-05"), item("old tofu", "2026-12-01")], T);
  assert.match(lines.split("\n")[0], /old tofu.*EXPIRED/);
  assert.match(lines.split("\n")[1], /milk.*USE FIRST/);
  const [sys, user] = buildMessages([item("milk", "2026-12-05")], { allergies: ["shellfish"], diet: "halal", goal: "muscle" }, "zh", T);
  assert.match(sys.content, /Simplified Chinese/);
  assert.match(user.content, /shellfish \(includes e\.g\. .*belacan/);
  assert.match(user.content, /halal/);
  assert.match(user.content, /high protein/);
  assert.match(sys.content, /"seasonings"/);
});

test("AI's uses / missing are fixed against the real pantry (seen in a real ILMU reply)", async () => {
  const { reconcileMeals } = await import("./reconcile.ts");
  const pantry = [item("spinach"), item("eggs"), item("chicken"), item("garlic")];
  const ai = [{
    slot: "lunch", name: "x", emoji: "🍛", why: "", minutes: 10, ingredients: [], seasonings: [],
    uses: ["chicken thigh", "garlic", "salt", "pepper", "oil", "curry powder"],
    missing: ["spinach", "garam", "tomato"], steps: [{ emoji: "🔪", text: "cut" }],
  }];
  const [m] = reconcileMeals(ai, pantry);
  assert.deepEqual(m.uses, ["chicken thigh", "garlic"]);
  assert.deepEqual(m.missing.sort(), ["curry powder", "tomato"]);
  const [zh] = reconcileMeals([{ ...ai[0], uses: ["鸡蛋", "盐", "食用油"], missing: ["菠菜", "番茄"] }], pantry, "zh");
  assert.deepEqual(zh.uses, ["鸡蛋"]);
  assert.deepEqual(zh.missing, ["番茄"]);
  // real ILMU BM reply: English in brackets, pantry names in English
  const [ms] = reconcileMeals([{ ...ai[0], name: "Telur Dadar Bayam (Spinach Omelette)", uses: ["eggs", "spinach"], missing: [] }], pantry, "ms");
  assert.equal(ms.name, "Telur Dadar Bayam");
  assert.deepEqual(ms.uses, ["telur", "bayam"]);
  const [zh2] = reconcileMeals([{ ...ai[0], name: "番茄鸡肉汤", uses: ["chicken"], missing: ["tomato"] }], pantry, "zh");
  assert.deepEqual([zh2.name, zh2.uses, zh2.missing], ["番茄鸡肉汤", ["鸡肉"], ["番茄"]]);
});

test("🌐 switching language translates backup-planner meals exactly, swapped and added ones too", async () => {
  const { translateMockMeal } = await import("./mockPlan.ts");
  const pantry = [item("kangkung", "2026-12-05"), item("mushroom"), item("eggs"), item("prawn", "2026-12-05"), item("long bean"), item("garlic")];
  const en = mockMeals(pantry, none, "en", undefined, T);
  const extra = mockAlternative("dinner", pantry, none, "en", en.map((m) => m.name), en.flatMap((m) => m.ingredients), T);
  for (const m of [...en, extra]) {
    const zh = translateMockMeal(m, pantry, "zh", T);
    assert.ok(zh, `could not translate ${m.name}`);
    const direct = [...mockMeals(pantry, none, "zh", undefined, T)].find((x) => x.slot === m.slot && x.emoji === m.emoji);
    assert.ok(/[一-鿿]/.test(zh.name), zh.name);
    assert.equal(zh.steps.length, m.steps.length);
    if (direct && m !== extra) assert.equal(zh.name, direct.name);
    const back = translateMockMeal(zh, pantry, "en", T);
    assert.equal(back.name, m.name);
  }
  const ai = { ...en[0], name: "Nasi lemak special" };
  assert.equal(translateMockMeal(ai, pantry, "zh", T), null);
});

test("vegan + soy allergy: backup planner still finds a breakfast; favourite cuisine wins", () => {
  const strict = { allergies: ["soy"], diet: "vegan" };
  const pantry = [item("chicken breast"), item("eggs"), item("spinach"), item("tomato"), item("garlic"), item("rice")];
  const meals = mockMeals(pantry, strict, "en", undefined, T);
  assert.deepEqual(meals.map((m) => m.slot), ["breakfast", "lunch", "dinner"]);
  assert.ok(!meals.some((m) => m.ingredients.some((k) => ["chicken", "chicken breast", "egg"].includes(k))));
  const italian = mockMeals([item("pasta"), item("garlic")], { allergies: [], diet: "none", cuisines: ["italian"] }, "en", ["lunch"], T)[0];
  assert.match(italian.name, /spaghetti/i);
});

test("prompt marks pantry items the user can't eat, and passes favourite cuisines", () => {
  const p = { allergies: ["soy"], diet: "vegan", goal: "healthier", cuisines: ["western", "italian"] };
  const [, user] = buildMessages([item("chicken breast"), item("tofu"), item("spinach")], p, "en", T);
  assert.match(user.content, /chicken breast: NOT ALLOWED .*not vegan/);
  assert.match(user.content, /tofu: NOT ALLOWED .*soy allergy/);
  assert.doesNotMatch(user.content, /spinach: NOT ALLOWED/);
  assert.match(user.content, /Favourite cuisines: western, italian/);
});
