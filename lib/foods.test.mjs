import { test } from "node:test";
import assert from "node:assert/strict";
import { foodName, foodQty, foodSuggestions } from "./foods.ts";

test("foodName translates known foods from any language", () => {
  assert.equal(foodName("spinach", "zh"), "菠菜");
  assert.equal(foodName("Spinach ", "ms"), "bayam");
  assert.equal(foodName("菠菜", "en"), "spinach");
  assert.equal(foodName("bawang putih", "zh"), "大蒜");
  assert.equal(foodName("eggs", "ms"), "telur"); // plural spelling
  assert.equal(foodName("ketchup", "zh"), "番茄酱");
  assert.equal(foodName("durian cake", "zh"), "durian cake"); // unknown stays as typed
});

test("foodQty translates the unit and keeps the number", () => {
  assert.equal(foodQty("1 bunch", "zh"), "1 把");
  assert.equal(foodQty("1 bottle", "ms"), "1 botol");
  assert.equal(foodQty("300 g", "zh"), "300 克");
  assert.equal(foodQty("1.5kg", "zh"), "1.5 公斤");
  assert.equal(foodQty("6", "zh"), "6");
  assert.equal(foodQty("3 biji", "en"), "3 pieces");
  assert.equal(foodQty("1 ikat", "en"), "1 bunch");
  assert.equal(foodQty("a handful", "zh"), "a handful");
  assert.equal(foodQty("", "zh"), "");
});

test("every food row has all three languages", () => {
  for (const lang of ["en", "ms", "zh"]) assert.ok(foodSuggestions(lang).every((s) => s.length > 0));
});

import { addToPantry, foodKey, mergeQty } from "./foods.ts";

test("foodKey: same food in any language", () => {
  assert.equal(foodKey("菠菜"), "spinach");
  assert.equal(foodKey(" Bayam"), "spinach");
  assert.equal(foodKey("Durian Cake"), "durian cake");
});

test("mergeQty adds numbers when units match", () => {
  assert.equal(mergeQty("1 bunch", "1 bunch"), "2 bunch");
  assert.equal(mergeQty("1 把", "2 bunches"), "3 把");
  assert.equal(mergeQty("6", "4"), "10");
  assert.equal(mergeQty("", ""), "2");
  assert.equal(mergeQty("0.5 kg", "0.25kg"), "0.75 kg");
  assert.equal(mergeQty("1 bunch", "200 g"), "1 bunch + 200 g");
  assert.equal(mergeQty("a handful", "1 bunch"), "a handful + 1 bunch");
});

test("addToPantry merges same food + same date only", () => {
  const a = { id: "a", name: "菠菜", qty: "1 把", expiresOn: "2026-12-05" };
  const b = { id: "b", name: "spinach", qty: "1 bunch", expiresOn: "2026-12-05" };
  const c = { id: "c", name: "spinach", qty: "1 bunch", expiresOn: "2026-12-09" };
  const one = addToPantry([a], b);
  assert.equal(one.length, 1);
  assert.equal(one[0].id, "a");
  assert.equal(one[0].qty, "2 把");
  assert.equal(addToPantry(one, c).length, 2); // different date, separate batch
});
