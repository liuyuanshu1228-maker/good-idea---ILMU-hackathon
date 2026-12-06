// Run: npx tsx --test lib/p2.test.mjs   (P2: moods, "I ate this" log, weekly summary)
import { test } from "node:test";
import assert from "node:assert/strict";
import { whyUnsafe } from "./allergy.ts";
import { addEntry, cleanLog, entriesFor, makeEntry, MAX_LOG, removeEntry, rescuedItems, totalOf, weekSummary } from "./mealLog.ts";
import { mockAlternative, mockMeals } from "./mockPlan.ts";
import { cleanMood, moodBonus, MOODS } from "./mood.ts";
import { extractJson, parseMeals, splitSteps } from "./parsePlan.ts";
import { buildMessages } from "./prompt.ts";
import { reconcileMeals } from "./reconcile.ts";

const T = "2026-12-04";
const item = (name, expiresOn = null) => ({ id: name, name, qty: "", addedOn: T, expiresOn });
const none = { allergies: [], diet: "none", goal: "healthier" };
const nutri = (kcal) => ({ kcal, protein: 20, carbs: 40, fat: 10, fibre: 4, sugar: 5, salt: 1 });
const meal = (over = {}) => ({ slot: "lunch", name: "Tomato egg", emoji: "🍅", why: "", minutes: 15, ingredients: [], uses: [], missing: [], steps: [], ...over });

// ---------- mood ----------
test("cleanMood: only the three words pass, everything else means no mood", () => {
  for (const m of MOODS) assert.equal(cleanMood(m), m);
  for (const bad of [undefined, null, "", "Lazy", "hungry", 3, {}, ["lazy"]]) assert.equal(cleanMood(bad), undefined);
});

test("prompt: the mood reaches the AI, and without a mood the prompt has no mood line", () => {
  const withMood = buildMessages([], none, "en", T, undefined, "lazy")[1].content;
  assert.match(withMood, /Mood today: LAZY/);
  assert.match(buildMessages([], none, "en", T, { slot: "dinner", exclude: [] }, "craving")[1].content, /Mood today: CRAVING/);
  assert.doesNotMatch(buildMessages([], none, "en", T)[1].content, /Mood today/);
  // the system prompt says a mood never beats the safety rules
  assert.match(buildMessages([], none, "en", T)[0].content, /never overrides rules 1 to 3/);
});

test("backup planner: moods change the dish when the pantry doesn't decide it", () => {
  const key = (mood) => mockMeals([], none, "en", undefined, T, mood).map((m) => m.name).join("|");
  assert.notEqual(key("lazy"), key(undefined));
  assert.notEqual(key("craving"), key("light"));
  const total = (mood, f) => mockMeals([], none, "en", undefined, T, mood).reduce((s, m) => s + f(m), 0);
  assert.ok(total("lazy", (m) => m.minutes) < total("craving", (m) => m.minutes));
  assert.ok(total("light", (m) => m.nutrition?.kcal ?? 0) < total("craving", (m) => m.nutrition?.kcal ?? 0));
});

test("backup planner: a mood never brings back an unsafe dish", () => {
  const profile = { allergies: ["egg", "peanut"], diet: "vegan", goal: "healthier" };
  for (const mood of [undefined, ...MOODS]) {
    for (const lang of ["en", "ms", "zh"]) {
      const metas = mockMeals([item("chicken"), item("eggs")], profile, lang, undefined, T, mood);
      for (const m of metas) assert.equal(whyUnsafe(m, profile), null, `${mood}/${lang}: ${m.name}`);
      const alt = mockAlternative("dinner", [], profile, lang, [], [], T, mood);
      if (alt) assert.equal(whyUnsafe(alt, profile), null, `${mood}/${lang} reroll: ${alt.name}`);
    }
  }
});

test("moodBonus is small next to using an expiring item, and 0 without a mood", () => {
  assert.equal(moodBonus(undefined, { minutes: 5, nutrition: { kcal: 100 } }), 0);
  for (const mood of MOODS) for (const d of [{ minutes: 5, nutrition: { kcal: 100 } }, { minutes: 60, nutrition: { kcal: 900 } }, { minutes: 20 }]) assert.ok(Math.abs(moodBonus(mood, d)) < 3);
});

// ---------- meal log ----------
test("cleanLog keeps good entries and drops junk", () => {
  const good = { id: "a", date: T, slot: "lunch", name: " Tomato egg ", emoji: "🍅", nutrition: nutri(400), rescued: ["tomato"], loggedAt: `${T}T12:00:00Z` };
  const out = cleanLog([good, null, 5, { ...good, id: 3 }, { ...good, date: "yesterday" }, { ...good, slot: "snack" }, { ...good, name: "  " }, { ...good, id: "b", nutrition: { kcal: 99999 } }]);
  assert.deepEqual(out.map((e) => e.id), ["a", "b"]);
  assert.equal(out[0].name, "Tomato egg");
  assert.equal(out[1].nutrition, undefined, "absurd nutrition is dropped, the entry stays");
  assert.deepEqual(cleanLog("nope"), []);
});

test("rescuedItems: only pantry items 0 to 5 days from expiring, matched by food, not expired", () => {
  const pantry = [item("spinach", "2026-12-05"), item("eggs", "2026-12-20"), item("tofu", "2026-12-03"), item("fish", "2026-12-10"), item("carrot", null)];
  const uses = ["spinach", "egg", "tofu", "fish", "carrot", "salt"];
  assert.deepEqual(rescuedItems({ uses }, pantry, T), ["spinach"]);
  assert.deepEqual(rescuedItems({ uses: ["fish"] }, pantry, "2026-12-05"), ["fish"]); // 5 days left then: the edge counts
  assert.deepEqual(rescuedItems({ uses: ["spinach"] }, [], T), []);
});

test("log: add, cap, remove, per-day list and totals (with a count of dishes that have no estimate)", () => {
  let log = [];
  const a = makeEntry(meal({ slot: "breakfast", nutrition: nutri(300) }), [], T, "a", new Date("2026-12-04T01:00:00Z"));
  const b = makeEntry(meal({ nutrition: nutri(500) }), [], T, "b", new Date("2026-12-04T05:00:00Z"));
  const c = makeEntry(meal({ slot: "dinner" }), [], T, "c", new Date("2026-12-04T11:00:00Z")); // no estimate
  log = [c, b, a].reduce(addEntry, log);
  assert.deepEqual(entriesFor(log, T).map((e) => e.id), ["a", "b", "c"]); // by time eaten, not by order added
  const tot = totalOf(entriesFor(log, T));
  assert.equal(tot.kcal, 800);
  assert.equal(tot.meals, 3);
  assert.equal(tot.count, 2);
  assert.deepEqual(removeEntry(log, "b").map((e) => e.id), ["c", "a"]);
  let big = [];
  for (let i = 0; i < MAX_LOG + 20; i++) big = addEntry(big, { ...a, id: String(i) });
  assert.equal(big.length, MAX_LOG);
  assert.equal(big[big.length - 1].id, String(MAX_LOG + 19), "newest kept");
});

test("weekSummary: 7 days ending today, gaps stay empty, average only over days with an estimate", () => {
  const e = (id, date, kcal, rescued = []) => ({ id, date, slot: "lunch", name: id, emoji: "🍽️", rescued, loggedAt: `${date}T10:00:00Z`, ...(kcal ? { nutrition: nutri(kcal) } : {}) });
  const log = [
    e("old", "2026-11-20", 999), // outside the week
    e("a", "2026-11-28", 600, ["spinach"]), // exactly 6 days ago: first column
    e("b", "2026-12-02", 400),
    e("c", "2026-12-02", 500, ["spinach", "tofu"]),
    e("d", "2026-12-03", null), // eaten but no estimate
    e("f", T, 700),
  ];
  const w = weekSummary(log, T);
  assert.equal(w.days.length, 7);
  assert.equal(w.days[0].date, "2026-11-28");
  assert.equal(w.days[6].date, T);
  assert.deepEqual(w.days.map((d) => d.kcal), [600, 0, 0, 0, 900, 0, 700]);
  assert.deepEqual(w.days.map((d) => d.meals), [1, 0, 0, 0, 2, 1, 1]);
  assert.equal(w.meals, 5);
  assert.equal(w.kcalDays, 3);
  assert.equal(w.avgKcal, Math.round((600 + 900 + 700) / 3));
  assert.equal(w.noEstimate, 1);
  assert.deepEqual(w.rescued.sort(), ["spinach", "tofu"]);
  assert.equal(weekSummary([], T).meals, 0);
});

// ---------- AI output fixes found with the real ILMU check on 4 Dec ----------
test("a whole recipe in ONE step is split back into steps, not cut at 300 characters", () => {
  const long = "1. Panaskan 1 sudu besar minyak dalam kuali dengan api sederhana selama 1 minit. 2. Masukkan bawang putih cincang dan tumis 30 saat sehingga wangi. 3. Pecahkan 2 biji telur dan kacau 2 minit sehingga hampir masak. 4. Masukkan bayam dan gaul 1 minit sehingga layu. 5. Perasakan dengan secubit garam dan hidangkan panas dengan nasi.";
  assert.ok(long.length > 300);
  const parts = splitSteps(long);
  assert.equal(parts.length, 5);
  assert.match(parts[4], /hidangkan panas/);
  const [m] = parseMeals({ meals: [{ slot: "breakfast", name: "Telur tumis", steps: [{ emoji: "🍳", text: long }] }] });
  assert.equal(m.steps.length, 5);
  assert.ok(m.steps.every((s) => s.emoji === "🍳" && s.text.length <= 300));
  // without numbers: split into sentences
  assert.ok(splitSteps("Heat the oil in a pan. Fry the garlic for 30 seconds. Add the eggs and stir for 2 minutes. Serve hot with rice.").length >= 3);
});

test("a normal recipe, and a short real one-step recipe, are left as the AI wrote them", () => {
  const five = ["a", "b", "c", "d", "e"].map((x) => ({ emoji: "🔪", text: `1. Step ${x} with a number inside 2. and more words here` }));
  assert.equal(parseMeals({ meals: [{ slot: "lunch", name: "X", steps: five }] })[0].steps.length, 5);
  assert.deepEqual(parseMeals({ meals: [{ slot: "lunch", name: "X", steps: [{ emoji: "🔪", text: "Cut it" }] }] })[0].steps, [{ emoji: "🔪", text: "Cut it" }]);
});

test("cooked rice in any language is the rice you have: it is not put on the shopping list", () => {
  const pantry = [item("rice"), item("spinach")];
  for (const word of ["米饭", "白米饭", "大米", "nasi putih", "cooked rice", "White Rice"]) {
    const [m] = reconcileMeals([meal({ uses: [word, "spinach"], missing: [word] })], pantry, "zh");
    assert.deepEqual(m.missing, [], `${word} wrongly to buy`);
    assert.equal(m.uses.length, 2, `${word} should be from the pantry`);
  }
});

test('"none" and repeats never reach the shopping list', () => {
  const pantry = [item("tomato")];
  const [m] = reconcileMeals([meal({ uses: ["tomato", "None"], missing: ["none", "leek (or spring onion)", "leek", "onion", "tiada", "无", "-", ""] })], pantry, "en");
  assert.deepEqual(m.missing, ["leek (or spring onion)", "onion"]);
  assert.deepEqual(m.uses, ["tomato"]);
  const [z] = reconcileMeals([meal({ missing: ["无", "没有", "咖喱粉"] })], pantry, "zh");
  assert.deepEqual(z.missing, ["咖喱粉"]);
});

test("light mood asks for proper portions, not tiny ones", () => {
  assert.match(buildMessages([], none, "en", T, undefined, "light")[1].content, /never below 250 kcal/);
});

test("mood banner: every mood has banner text in en, ms and zh, and the light prompt asks for less oil, salt and spice", async () => {
  const { meals } = await import("./i18n/meals.ts");
  const { MOODS, MOOD_PROMPT } = await import("./mood.ts");
  for (const lang of ["en", "ms", "zh"]) {
    for (const m of MOODS) assert.ok(meals[lang][`moodBanner_${m}`]?.length > 20, `${lang} moodBanner_${m}`);
  }
  assert.match(MOOD_PROMPT.light, /less oil/i);
  assert.match(MOOD_PROMPT.light, /less salt/i);
  assert.match(MOOD_PROMPT.light, /not spicy/i);
});
