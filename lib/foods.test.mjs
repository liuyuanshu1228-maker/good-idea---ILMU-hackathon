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
