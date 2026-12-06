// P1 tests: nutrition, photo scan parsing, shelf life, cloud-sync decisions.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateNutrition, parseNutrition, sumNutrition } from "./nutrition.ts";
import { mockAlternative, mockMeals } from "./mockPlan.ts";
import { parseMeals } from "./parsePlan.ts";
import { buildMessages } from "./prompt.ts";
import { buildScanMessages, checkImage, parseScan, vagueKind, VAGUE_CHOICES } from "./scan.ts";
import { foodKey } from "./foods.ts";
import { estimateExpiry, shelfDays } from "./shelfLife.ts";
import { mergeFirstSignIn, syncDirection, cleanCloud, cleanExtras } from "./syncMerge.ts";
import { authErrorCode, checkInput } from "./authErrors.ts";
import { gateFor } from "./authGate.ts";

const T = "2026-12-04";
const item = (name, expiresOn = null, qty = "", id = name) => ({ id, name, qty, addedOn: T, expiresOn });
let n = 0;
const ids = () => `id${n++}`;

// ---------- nutrition ----------

test("parseNutrition: accepts the AI's numbers, strings and other key names", () => {
  assert.deepEqual(parseNutrition({ kcal: 420, protein: 25, carbs: 45, fat: 14, fibre: 5, sugar: 6, salt: 1.5 }), {
    kcal: 420, protein: 25, carbs: 45, fat: 14, fibre: 5, sugar: 6, salt: 1.5,
  });
  const alt = parseNutrition({ calories: "512.4", protein_g: "30.25", carbohydrates: 50, fiber: 3, sodium_mg: 800 });
  assert.equal(alt.kcal, 512);
  assert.equal(alt.protein, 30.3);
  assert.equal(alt.carbs, 50);
  assert.equal(alt.fibre, 3);
  assert.equal(alt.fat, 0); // missing → 0
  assert.equal(alt.salt, 2); // 800 mg sodium × 2.5 = 2 g salt
});

test("parseNutrition: no panel for missing kcal, absurd or broken values", () => {
  assert.equal(parseNutrition(undefined), undefined);
  assert.equal(parseNutrition("500 kcal"), undefined);
  assert.equal(parseNutrition({ protein: 20 }), undefined);
  assert.equal(parseNutrition({ kcal: 9000, protein: 20 }), undefined);
  assert.equal(parseNutrition({ kcal: 400, salt: 80 }), undefined);
  assert.equal(parseNutrition({ kcal: -5 }), undefined);
});

test("parseMeals keeps nutrition; old plans without it still parse", () => {
  const steps = [{ emoji: "🔪", text: "Cut" }];
  const [a, b] = parseMeals({
    meals: [
      { slot: "breakfast", name: "A", steps, nutrition: { kcal: 300, protein: 12 } },
      { slot: "lunch", name: "B", steps },
    ],
  });
  assert.equal(a.nutrition.kcal, 300);
  assert.equal("nutrition" in b, false);
});

test("sumNutrition adds up today's dishes and skips ones without numbers", () => {
  const s = sumNutrition([{ kcal: 300, protein: 10.15, carbs: 1, fat: 1, fibre: 1, sugar: 1, salt: 1 }, undefined, { kcal: 200, protein: 5, carbs: 1, fat: 1, fibre: 1, sugar: 1, salt: 4.5 }]);
  assert.equal(s.kcal, 500);
  assert.equal(s.protein, 15.2);
  assert.equal(s.salt, 5.5);
  assert.equal(s.count, 2);
});

test("every backup dish has nutrition, including dishes built from the pantry", () => {
  for (const diet of ["none", "vegan", "halal"]) {
    for (const m of mockMeals([], { allergies: [], diet }, "en", undefined, T)) {
      assert.ok(m.nutrition && m.nutrition.kcal > 100 && m.nutrition.kcal < 1200, `${m.name}: ${m.nutrition?.kcal}`);
    }
  }
  // A pantry with only things no fixed recipe uses → the built stir-fry is picked, and it has numbers too
  const pantry = [item("squid", "2026-12-05"), item("kangkung", "2026-12-05"), item("rice")];
  const m = mockAlternative("dinner", pantry, { allergies: [], diet: "none" }, "en", [], [], T);
  assert.match(m.name.toLowerCase(), /squid/);
  assert.ok(m.nutrition.kcal > 300, `stir-fry kcal ${m.nutrition.kcal}`);
  assert.ok(m.nutrition.protein > 20);
});

test("estimateNutrition: unknown foods count as 0, and nothing known → no panel", () => {
  assert.equal(estimateNutrition(["durian", "oil tsp"]), undefined);
  assert.equal(estimateNutrition(["egg", "durian"]).kcal, 140);
});

test("the ILMU prompt asks for nutrition, and the user's goal shapes it", () => {
  const [sys] = buildMessages([], { allergies: [], diet: "none", goal: "lose_weight" }, "en", T);
  assert.match(sys.content, /"nutrition":\{"kcal"/);
});

// ---------- photo scan ----------

test("checkImage: only small-enough JPG/PNG/WEBP data URLs", () => {
  assert.equal(checkImage("data:image/jpeg;base64,/9j/4AAQ"), "ok");
  assert.equal(checkImage("data:image/png;base64,iVBORw0KGgo="), "ok");
  assert.equal(checkImage("data:image/svg+xml;base64,PHN2Zz4="), "bad_image");
  assert.equal(checkImage("https://example.com/a.jpg"), "bad_image");
  assert.equal(checkImage(42), "bad_image");
  assert.equal(checkImage("data:image/jpeg;base64," + "A".repeat(4_100_000)), "too_big");
});

test("scan prompt sends the photo as image_url and asks in the user's language", () => {
  const [sys, user] = buildScanMessages("data:image/jpeg;base64,AAAA", "zh", T);
  assert.match(sys.content, /简体中文/);
  assert.match(sys.content, /2026-12-04/);
  assert.equal(user.content[1].type, "image_url");
  assert.equal(user.content[1].image_url.url, "data:image/jpeg;base64,AAAA");
});

test("parseScan: dates from the label, then the shelf-life table, then the AI", () => {
  const items = parseScan(
    {
      items: [
        { name: "Milk", qty: "1 carton", expires_on: "2026-12-10", confidence: 0.9 },
        { name: "egg", qty: "6", days_left: 7, confidence: 0.9 }, // AI says 7 days; the table knows eggs keep 21
        { name: "spinach", qty: "1 bunch", days_left: 7 }, // table: 4 days
        { name: "dragon fruit", days_left: 6 }, // not in the table → the AI's guess
        { name: "mystery jar", days_left: null }, // unknown food, no guess → no date
      ],
    },
    T,
    ids,
  );
  const by = Object.fromEntries(items.map((i) => [i.name, i]));
  assert.deepEqual([by.milk.expiresOn, by.milk.guessed], ["2026-12-10", false]);
  assert.deepEqual([by.egg.expiresOn, by.egg.guessed], ["2026-12-25", true]);
  assert.equal(by.spinach.expiresOn, "2026-12-08");
  assert.equal(by["dragon fruit"].expiresOn, "2026-12-10");
  assert.equal(by["mystery jar"].expiresOn, null);
  assert.ok(items.every((i) => i.addedOn === T && i.id));
});

test("parseScan: drops unsure and broken entries, merges duplicates, caps silly numbers", () => {
  const items = parseScan(
    [
      { name: "egg", qty: "6", days_left: 14 },
      { name: "eggs", qty: "2", days_left: 14 }, // same food, same date → one row "8"
      { name: "  ", qty: "1" },
      { name: "ghost", confidence: 0.1 },
      "not an object",
      { name: "durian", days_left: 99999 },
      { name: "chicken", expires_on: "1999-01-01", days_left: 2 }, // impossible label date → use days_left
    ],
    T,
    ids,
  );
  assert.deepEqual(items.map((i) => i.name), ["egg", "durian", "chicken"]);
  assert.equal(items[0].qty, "8");
  assert.equal(items[1].expiresOn, "2027-12-04"); // the AI's guess, capped at 365 days
  assert.equal(items[2].expiresOn, "2026-12-06");
  assert.deepEqual(parseScan("garbage", T, ids), []);
  assert.deepEqual(parseScan({ items: "nope" }, T, ids), []);
});

test("parseScan: amounts without a number ('several', 'some') become empty", () => {
  const items = parseScan({ items: [{ name: "tomato", qty: "several", days_left: 5 }, { name: "carrot", qty: "一些" }, { name: "apple", qty: "2" }] }, T, ids);
  assert.deepEqual(items.map((i) => i.qty), ["", "", "2"]);
});

test("scan prompt asks for a specific meat, not just 'meat'", () => {
  const [sys] = buildScanMessages("data:image/jpeg;base64,AAAA", "en", T);
  assert.match(sys.content, /Never write just "meat"/);
  assert.match(sys.content, /never\s+write words like "several"/);
});

test("vague names ('meat', '水果') are flagged so the user picks the exact food", () => {
  assert.equal(vagueKind("Meat"), "meat");
  assert.equal(vagueKind("daging"), "meat");
  assert.equal(vagueKind("蔬菜"), "vegetable");
  assert.equal(vagueKind("buah"), "fruit");
  assert.equal(vagueKind("chicken"), null);
  assert.equal(vagueKind("fish"), null); // fish is specific enough for halal and the fish allergy
  const [meat, chicken] = parseScan([{ name: "meat", qty: "1 container" }, { name: "chicken" }], T, ids);
  assert.equal(meat.vague, "meat");
  assert.equal("vague" in chicken, false);
  // every choice is a known food, so it translates and has a shelf life
  for (const keys of Object.values(VAGUE_CHOICES)) for (const k of keys) {
    assert.equal(foodKey(k), k, `${k} is not in lib/foods.ts`);
    assert.ok(shelfDays(k), `${k} has no shelf life`);
  }
});

test("shelf life: known foods in any language, unknown → null", () => {
  assert.equal(shelfDays("spinach"), 4);
  assert.equal(shelfDays("菠菜"), 4);
  assert.equal(shelfDays("Ayam"), 2);
  assert.equal(shelfDays("durian"), null);
  assert.equal(estimateExpiry("telur", T), "2026-12-25");
  assert.equal(estimateExpiry("durian", T), null);
});

// ---------- cloud sync decisions ----------

const P = { allergies: ["peanut"], diet: "halal", goal: "healthier", cuisines: [] };

test("first sign-in merges: cloud items + local-only items, cloud profile wins", () => {
  const cloud = { pantry: [item("rice", null, "1 kg", "a")], profile: P, updatedAt: "2026-12-04T01:00:00Z" };
  const local = { pantry: [item("rice", null, "1 kg", "a"), item("egg", "2026-12-10", "6", "b")], profile: { ...P, allergies: [] } };
  const m = mergeFirstSignIn(local, cloud, true);
  assert.deepEqual(m.pantry.map((p) => p.id).sort(), ["a", "b"]);
  assert.deepEqual(m.profile.allergies, ["peanut"]);
  // no cloud row yet → keep what this device has
  assert.deepEqual(mergeFirstSignIn(local, null, true), local);
  // cloud has no profile → keep the device's
  assert.deepEqual(mergeFirstSignIn(local, { ...cloud, profile: null }, true).profile.allergies, []);
});

test("first sign-in after SOMEONE ELSE used this device: don't mix their food into my account", () => {
  const local = { pantry: [item("beer")], profile: P };
  assert.deepEqual(mergeFirstSignIn(local, null, false), { pantry: [], profile: null, extras: {} });
  const cloud = { pantry: [item("egg")], profile: null, updatedAt: "x" };
  assert.deepEqual(mergeFirstSignIn(local, cloud, false).pantry.map((p) => p.name), ["egg"]);
});

test("sync direction: unsent local edits push, newer cloud pulls, otherwise nothing", () => {
  const cloud = { pantry: [], profile: null, updatedAt: "2026-12-04T10:00:00Z" };
  assert.equal(syncDirection(false, null, null), "push");
  assert.equal(syncDirection(true, "2026-12-04T09:00:00Z", cloud), "push");
  assert.equal(syncDirection(false, "2026-12-04T09:00:00Z", cloud), "pull");
  assert.equal(syncDirection(false, null, cloud), "pull");
  assert.equal(syncDirection(false, "2026-12-04T10:00:00Z", cloud), "none");
});

test("cleanCloud: rejects rows without a time, drops broken pantry items", () => {
  assert.equal(cleanCloud(null), null);
  assert.equal(cleanCloud({ pantry: [] }), null);
  const c = cleanCloud({ pantry: [item("egg"), { name: "no id" }, 5], profile: { diet: "nonsense" }, updated_at: "2026-12-04T10:00:00Z" });
  assert.deepEqual(c.pantry.map((p) => p.name), ["egg"]);
  assert.equal(c.profile.diet, "none");
});

// ---------- accounts with a password (6 Dec) ----------

test("extras: meal log, plan, workouts... follow the account; unknown keys and huge values are dropped", () => {
  const ex = cleanExtras({ "lettuce.mealLog": "[1]", "lettuce.lang": "zh", "lettuce.plan": 5, "lettuce.sleep": "x".repeat(300_000), evil: "1" });
  assert.deepEqual(ex, { "lettuce.mealLog": "[1]" });
  assert.deepEqual(cleanExtras(null), {});
  assert.deepEqual(cleanExtras(["a"]), {});
  const c = cleanCloud({ pantry: [], profile: null, extras: { "lettuce.mood": "lazy" }, updated_at: "2026-12-06T10:00:00Z" });
  assert.deepEqual(c.extras, { "lettuce.mood": "lazy" });
});

test("extras merge: guest data is kept on first sign-in; the cloud wins per item; someone else's data is never mixed in", () => {
  const local = { pantry: [], profile: null, extras: { "lettuce.mealLog": "[local]", "lettuce.mood": "lazy" } };
  const cloud = { pantry: [], profile: null, extras: { "lettuce.mealLog": "[cloud]" }, updatedAt: "x" };
  assert.deepEqual(mergeFirstSignIn(local, cloud, true).extras, { "lettuce.mealLog": "[cloud]", "lettuce.mood": "lazy" });
  assert.deepEqual(mergeFirstSignIn(local, null, true).extras, local.extras);
  assert.deepEqual(mergeFirstSignIn(local, cloud, false).extras, { "lettuce.mealLog": "[cloud]" });
});

test("login errors map to messages the user understands", () => {
  assert.equal(authErrorCode(null), "ok");
  assert.equal(authErrorCode({ code: "invalid_credentials", message: "Invalid login credentials" }), "wrongPassword");
  assert.equal(authErrorCode({ message: "Invalid login credentials" }), "wrongPassword");
  assert.equal(authErrorCode({ code: "user_already_exists" }), "taken");
  assert.equal(authErrorCode({ code: "weak_password" }), "weakPassword");
  assert.equal(authErrorCode({ code: "email_not_confirmed" }), "notConfirmed");
  assert.equal(authErrorCode({ code: "over_request_rate_limit", status: 429 }), "tooMany");
  assert.equal(authErrorCode({ message: "Failed to fetch" }), "error");
  assert.equal(checkInput("nope", "123456"), "badEmail");
  assert.equal(checkInput("a@b.co", "12345"), "weakPassword");
  assert.equal(checkInput(" a@b.co ", "123456"), null);
});

test("login required: nothing shows until signed in; first sync waits so no other records flash", () => {
  assert.equal(gateFor({ state: "off", at: null }), "off");
  assert.equal(gateFor({ state: "checking", at: null }), "wait");
  assert.equal(gateFor({ state: "signedOut", at: null }), "out");
  assert.equal(gateFor({ state: "syncing", at: null }), "wait");
  assert.equal(gateFor({ state: "syncing", at: "2026-12-06T08:00:00Z" }), "in");
  assert.equal(gateFor({ state: "synced", at: "2026-12-06T08:00:00Z" }), "in");
  assert.equal(gateFor({ state: "error", at: null }), "in");
});

test("first sign-in of an account on a device takes only the account's records, never the device's", () => {
  const own = mergeFirstSignIn({ pantry: [], profile: null, extras: {} }, null, false);
  assert.deepEqual(own, { pantry: [], profile: null, extras: {} });
});
