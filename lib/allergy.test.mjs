// Run: node --test lib/allergy.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { filterUnsafe, whyUnsafe } from "./allergy.ts";

const p = (allergies, diet = "none") => ({ allergies, diet });
const meal = (name, ingredients = [], steps = []) => ({ name, ingredients, steps: steps.map((text) => ({ text })) });

test("README example: peanut blocks satay with peanut sauce", () => {
  const { safe, removed } = filterUnsafe([meal("Chicken satay", ["chicken", "peanut sauce"]), meal("Fried rice", ["rice", "egg"])], p(["peanut"]));
  assert.deepEqual(safe.map((m) => m.name), ["Fried rice"]);
  assert.equal(removed.length, 1);
  assert.match(removed[0].reason, /peanut/);
});

test("README example: halal blocks pork, in all three languages", () => {
  assert.ok(whyUnsafe(meal("Sweet and sour pork"), p([], "halal")));
  assert.ok(whyUnsafe(meal("Nasi goreng", ["nasi", "daging babi"]), p([], "halal")));
  assert.ok(whyUnsafe(meal("叉烧饭"), p([], "halal")));
  assert.ok(whyUnsafe(meal("Stir fry", ["chicken"], ["Add a splash of Shaoxing wine"]), p([], "halal")));
  assert.equal(whyUnsafe(meal("Chicken rice"), p([], "halal")), null);
  assert.equal(whyUnsafe(meal("Beef hamburger"), p([], "halal")), null); // "ham" inside "hamburger"
});

test("finds allergens in Malay and Chinese meals", () => {
  assert.ok(whyUnsafe(meal("Mi goreng udang"), p(["shellfish"])));
  assert.ok(whyUnsafe(meal("虾仁炒蛋"), p(["shellfish"])));
  assert.ok(whyUnsafe(meal("番茄炒蛋"), p(["egg"])));
  assert.ok(whyUnsafe(meal("Telur dadar"), p(["egg"])));
  assert.ok(whyUnsafe(meal("花生汤"), p(["peanut"])));
  assert.ok(whyUnsafe(meal("Roti bakar", ["roti", "mentega kacang"]), p(["peanut"])));
});

test("finds allergens hidden in steps and ingredients, not only the name", () => {
  assert.ok(whyUnsafe(meal("Kangkung goreng", ["kangkung", "garlic"], ["Add 1 tsp belacan"]), p(["shellfish"])));
  assert.ok(whyUnsafe(meal("Vegetable stir fry", ["bok choy", "oyster sauce"]), p(["shellfish"])));
});

test("seasonings are checked too", () => {
  const m = { name: "Steamed fish", ingredients: ["fish", "ginger"], seasonings: ["soy sauce", "oil"], steps: [{ text: "Steam it" }] };
  assert.ok(whyUnsafe(m, p(["soy"])));
  assert.ok(whyUnsafe(m, p(["gluten"]))); // soy sauce is made with wheat
});

test("safe look-alikes are not blocked", () => {
  assert.equal(whyUnsafe(meal("Eggplant curry", ["eggplant", "coconut milk"]), p(["egg", "dairy"])), null);
  assert.equal(whyUnsafe(meal("Kari sayur", ["santan", "kentang"]), p(["dairy"])), null);
  assert.equal(whyUnsafe(meal("Oyster mushroom stir fry"), p(["shellfish"])), null);
  assert.equal(whyUnsafe(meal("Fried bihun", ["rice vermicelli", "egg"]), p(["gluten"])), null);
  assert.equal(whyUnsafe(meal("Coconut rice"), p(["treenut"])), null); // coconut is not a tree nut here
  assert.equal(whyUnsafe(meal("高蛋白质沙拉", ["生菜"]), p(["egg"])), null); // 蛋白质 = protein
  assert.equal(whyUnsafe(meal("鱿鱼炒饭"), p(["fish"])), null); // squid is shellfish, not fish
  assert.ok(whyUnsafe(meal("鱿鱼炒饭"), p(["shellfish"])));
});

test("look-alikes do not hide the real thing", () => {
  // coconut milk is fine, but the cheese is not
  assert.ok(whyUnsafe(meal("Curry", ["coconut milk", "cheese"]), p(["dairy"])));
});

test("the user's own words work as allergies", () => {
  assert.ok(whyUnsafe(meal("Durian pancake"), p(["durian"])));
  assert.ok(whyUnsafe(meal("芒果糯米饭"), p(["芒果"])));
});

test("vegetarian and vegan", () => {
  assert.ok(whyUnsafe(meal("Ayam masak merah"), p([], "vegetarian")));
  assert.ok(whyUnsafe(meal("Veg noodles", ["noodles", "fish sauce"]), p([], "vegetarian")));
  assert.equal(whyUnsafe(meal("Tofu and egg"), p([], "vegetarian")), null);
  assert.ok(whyUnsafe(meal("Tofu and egg"), p([], "vegan")));
  assert.equal(whyUnsafe(meal("番茄炒鸡蛋", ["牛奶"]), p([], "vegetarian")), null); // 鸡 inside 鸡蛋 is egg, not chicken
  assert.equal(whyUnsafe(meal("牛油果吐司"), p(["dairy"], "vegetarian")), null); // avocado toast
  assert.ok(whyUnsafe(meal("番茄炒鸡蛋"), p([], "vegan")));
  assert.equal(whyUnsafe(meal("Tofu stir fry", ["tofu", "bok choy", "soy sauce"]), p([], "vegan")), null);
});

test("no allergies and no diet: everything is safe", () => {
  const meals = [meal("A"), meal("B")];
  assert.equal(filterUnsafe(meals, p([])).safe.length, 2);
});
