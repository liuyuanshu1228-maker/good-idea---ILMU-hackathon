// Member 2 (Allergy safety): removes unsafe dishes IN CODE, after the AI answers.
// The prompt also asks the AI to avoid them, but a prompt is a request, not a guarantee.
// This filter is the guarantee. When unsure, it blocks (a false alarm is better than a reaction).
//
// The AI can answer in English, Malay or Chinese, so every word list has all three.
// Runs on the server (Member 3 calls it in /api/plan) and in tests. No React, no browser APIs.

import type { Diet, Profile } from "./profile";

/** The parts of a Meal the filter reads. Matches the Meal type in the README contract. */
export type CheckableMeal = {
  name: string;
  ingredients?: string[];
  seasonings?: string[];
  uses?: string[];
  missing?: string[];
  steps?: { emoji?: string; text: string }[];
};

/** A group the user can tick. `words` match the food; `notThis` are look-alikes that are safe. */
type Rule = { words: string[]; notThis?: string[] };

export const ALLERGENS: Record<string, Rule> = {
  peanut: {
    words: ["peanut", "peanuts", "peanut butter", "groundnut", "satay sauce", "kuah kacang", "sos kacang", "kacang tanah", "mentega kacang", "花生", "花生酱"],
  },
  treenut: {
    words: [
      "almond", "almonds", "cashew", "cashews", "walnut", "walnuts", "hazelnut", "pecan", "pistachio",
      "macadamia", "candlenut", "badam", "gajus", "buah keras", "kacang mete",
      "杏仁", "腰果", "核桃", "榛子", "开心果", "夏威夷果",
    ],
  },
  shellfish: {
    words: [
      "shellfish", "prawn", "prawns", "shrimp", "shrimps", "crab", "lobster", "clam", "clams", "mussel",
      "mussels", "oyster", "oysters", "scallop", "squid", "cuttlefish", "octopus", "cockle", "cockles",
      "belacan", "shrimp paste", "dried shrimp", "hae bee",
      "udang", "ketam", "kerang", "lala", "tiram", "sotong", "kupang", "sos tiram",
      "虾", "蟹", "龙虾", "蛤", "蚝", "牡蛎", "扇贝", "鱿鱼", "墨鱼", "章鱼", "螺", "贝", "苏东", "峇拉煎",
    ],
    // "oyster mushroom" is a mushroom; oyster sauce IS shellfish and stays blocked
    notThis: ["oyster mushroom", "oyster mushrooms", "cendawan tiram", "平菇"],
  },
  fish: {
    words: [
      "fish", "salmon", "tuna", "mackerel", "sardine", "sardines", "anchovy", "anchovies", "cod", "tilapia",
      "fish sauce", "fish ball", "fish balls",
      "ikan", "ikan bilis", "budu", "sos ikan",
      "鱼", "三文鱼", "金枪鱼", "江鱼仔", "鱼露", "鱼丸",
    ],
    // squid/cuttlefish are shellfish in Chinese (鱿鱼, 墨鱼) even though they contain 鱼
    notThis: ["鱿鱼", "墨鱼", "章鱼", "fish-free"],
  },
  egg: {
    words: ["egg", "eggs", "omelette", "omelet", "mayonnaise", "mayo", "telur", "蛋", "鸡蛋", "蛋黄酱"],
    notThis: ["eggplant", "eggplants", "蛋白质"], // 蛋白质 = "protein"
  },
  dairy: {
    words: [
      "milk", "cheese", "butter", "cream", "yogurt", "yoghurt", "ghee", "whey", "condensed milk",
      "susu", "keju", "mentega", "krim", "dadih", "minyak sapi",
      "牛奶", "奶", "芝士", "奶酪", "牛油", "黄油", "奶油", "酸奶", "炼奶",
    ],
    notThis: [
      "coconut milk", "coconut cream", "soy milk", "soya milk", "oat milk", "almond milk", "peanut butter",
      "cocoa butter", "santan", "susu soya", "susu kelapa", "susu badam", "susu oat",
      "椰奶", "椰浆", "豆奶", "豆浆", "燕麦奶", "杏仁奶", "花生酱", "牛油果", // 牛油果 = avocado
    ],
  },
  soy: {
    words: [
      "soy", "soya", "soybean", "soybeans", "tofu", "tempeh", "edamame", "miso", "soy sauce",
      "tauhu", "tempe", "kicap", "taucu", "fucuk",
      "大豆", "黄豆", "豆腐", "酱油", "豆浆", "豆奶", "天贝", "味噌", "腐竹",
    ],
  },
  gluten: {
    words: [
      "wheat", "flour", "bread", "pasta", "spaghetti", "noodle", "noodles", "mee", "barley", "rye",
      "soy sauce", "breadcrumbs", "biscuit", "cracker", "tortilla", "roti", "tepung gandum", "gandum", "kicap",
      "mi", "mihun gandum",
      "小麦", "面粉", "面包", "面条", "面", "酱油", "饼干",
    ],
    // rice noodles and rice flour have no gluten
    notThis: [
      "rice noodle", "rice noodles", "rice vermicelli", "rice flour", "bihun", "mihun", "kway teow", "kuey teow",
      "tepung beras", "glass noodles", "tanghoon", "米粉", "粿条", "冬粉", "粉丝", "米粉面",
    ],
  },
  sesame: {
    words: ["sesame", "tahini", "bijan", "芝麻", "麻油"],
  },
};

const DIETS: Record<Exclude<Diet, "none">, Rule> = {
  halal: {
    words: [
      "pork", "bacon", "ham", "lard", "gelatin", "gelatine", "char siu", "chorizo", "pepperoni", "salami",
      "wine", "beer", "rum", "sake", "mirin", "shaoxing", "brandy", "whisky", "alcohol",
      "babi", "daging babi", "lemak babi", "arak", "wain", "bir",
      "猪", "猪肉", "叉烧", "培根", "火腿", "猪油", "腊肉", "酒", "料酒", "啤酒",
    ],
    notThis: ["hamburger", "graham"],
  },
  vegetarian: {
    words: [
      "meat", "chicken", "beef", "pork", "mutton", "lamb", "duck", "bacon", "ham", "sausage", "fish", "prawn",
      "shrimp", "crab", "squid", "anchovies", "anchovy", "tuna", "salmon", "fish sauce", "oyster sauce",
      "belacan", "gelatin", "lard",
      "ayam", "daging", "lembu", "kambing", "itik", "babi", "ikan", "udang", "ketam", "sotong", "ikan bilis",
      "sosej", "sos tiram",
      "肉", "鸡", "牛", "猪", "羊", "鸭", "鱼", "虾", "蟹", "鱿鱼", "江鱼仔", "火腿", "香肠", "蚝油", "鱼露",
    ],
    notThis: [
      "oyster mushroom", "cendawan tiram", "平菇", "eggplant",
      "鸡蛋", "牛奶", "牛油", "牛油果", "肉桂", "椰肉", // egg, milk, butter, avocado, cinnamon, coconut flesh
    ],
  },
  vegan: { words: [] }, // filled below: vegetarian + egg + dairy + honey
};
const veganExtra = [...ALLERGENS.egg.words, ...ALLERGENS.dairy.words, "honey", "madu", "蜂蜜"];
DIETS.vegan = {
  words: [...DIETS.vegetarian.words, ...veganExtra],
  // vegetarian lets "鸡蛋" (egg) and "牛奶" (milk) through; vegan must not
  notThis: [...(DIETS.vegetarian.notThis ?? []), ...(ALLERGENS.egg.notThis ?? []), ...(ALLERGENS.dairy.notThis ?? [])].filter(
    (n) => !veganExtra.includes(n),
  ),
};

const CJK = /[㐀-鿿]/;

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Does `text` contain `word`? English/Malay words must match whole words ("ham" does not match "shami").
 * Chinese has no spaces between words, so Chinese words match anywhere.
 */
function hasWord(text: string, word: string): boolean {
  const w = word.toLowerCase();
  if (CJK.test(w)) return text.includes(w);
  return new RegExp(`(^|[^a-z])${escapeRe(w)}($|[^a-z])`).test(text);
}

/** Remove the safe look-alikes first, so "coconut milk" is not caught by "milk". */
function stripSafe(text: string, notThis: string[] = []): string {
  let t = text;
  for (const n of [...notThis].sort((a, b) => b.length - a.length)) t = t.split(n.toLowerCase()).join(" ");
  return t;
}

/** First word from the rule found in the text, or null. */
function findWord(text: string, rule: Rule): string | null {
  const t = stripSafe(text, rule.notThis);
  for (const w of rule.words) if (hasWord(t, w)) return w;
  return null;
}

function mealText(m: CheckableMeal): string {
  return [m.name, ...(m.ingredients ?? []), ...(m.seasonings ?? []), ...(m.uses ?? []), ...(m.missing ?? []), ...(m.steps ?? []).map((s) => s.text)]
    .join(" \n ")
    .toLowerCase();
}

export type Reason = { kind: "allergy" | "diet"; group: string; word: string };

/** Why this meal is unsafe for this profile, or null if it is safe. */
export function whyUnsafe(meal: CheckableMeal, profile: Pick<Profile, "allergies" | "diet">): Reason | null {
  const text = mealText(meal);
  for (const a of profile.allergies) {
    const key = a.trim().toLowerCase();
    if (!key) continue;
    const rule = ALLERGENS[key] ?? { words: [key] }; // the user's own words, e.g. "durian"
    const word = findWord(text, rule);
    if (word) return { kind: "allergy", group: key, word };
  }
  if (profile.diet !== "none") {
    const word = findWord(text, DIETS[profile.diet]);
    if (word) return { kind: "diet", group: profile.diet, word };
  }
  return null;
}

/** English sentence for logs and the README contract's `removed[].reason`. The UI can translate from `Reason`. */
export function reasonText(r: Reason): string {
  return r.kind === "allergy" ? `contains ${r.word} (${r.group} allergy)` : `contains ${r.word} (not ${r.group})`;
}

/**
 * The function from the README contract: split meals into safe ones and removed ones.
 * Member 3 calls this in /api/plan after ILMU answers, before sending the plan to the phone.
 */
export function filterUnsafe<T extends CheckableMeal>(
  meals: T[],
  profile: Pick<Profile, "allergies" | "diet">,
): { safe: T[]; removed: { name: string; reason: string }[] } {
  const safe: T[] = [];
  const removed: { name: string; reason: string }[] = [];
  for (const m of meals) {
    const r = whyUnsafe(m, profile);
    if (r) removed.push({ name: m.name, reason: reasonText(r) });
    else safe.push(m);
  }
  return { safe, removed };
}
