// Member 3 (AI brain): the backup plan when there's no API key or ILMU fails.
// It is not random: it picks, per meal, the safe dish that uses the most of your pantry
// (expiring items count double), and translates everything to EN / BM / 中文.
// Member 4 can also use mockPlan() to build the meal cards before the API is ready.

import { whyUnsafe } from "./allergy";
import { daysLeft, todayISO } from "./expiry";
import { foodKey, foodName } from "./foods";
import type { Lang, Meal, MealPlan, PantryItem, Profile, Slot } from "./types";

type T3 = { en: string; ms: string; zh: string };
type Dish = {
  slot: Slot;
  emoji: string;
  minutes: number;
  name: T3;
  ingredients: string[]; // English keys from lib/foods.ts, so they translate
  season: string[]; // seasonings, also English keys; amounts are in the steps
  steps: (T3 & { emoji: string })[];
};

const DISHES: Dish[] = [
  // ---------- breakfast ----------
  {
    slot: "breakfast", emoji: "🍳", minutes: 10,
    name: { en: "Spinach omelette", ms: "Telur dadar bayam", zh: "菠菜煎蛋" },
    ingredients: ["egg", "spinach", "onion"],
    season: ["salt", "black pepper", "cooking oil"],
    steps: [
      { emoji: "🔪", en: "Wash the spinach and chop the onion.", ms: "Basuh bayam dan potong bawang.", zh: "菠菜洗净，洋葱切碎。" },
      { emoji: "🥚", en: "Beat 2 eggs with a pinch of salt and pepper.", ms: "Pukul 2 biji telur dengan secubit garam dan lada hitam.", zh: "2 个鸡蛋加一小撮盐和黑胡椒打散。" },
      { emoji: "🍳", en: "Heat 1 tsp oil. Fry the onion and spinach for 1 minute, then pour in the eggs.", ms: "Panaskan 1 sudu kecil minyak. Tumis bawang dan bayam 1 minit, kemudian tuang telur.", zh: "热 1 茶匙油，先炒洋葱和菠菜 1 分钟，再倒入蛋液。" },
      { emoji: "✨", en: "Fold when the bottom is golden. Enjoy!", ms: "Lipat bila bahagian bawah keemasan. Selamat menikmati!", zh: "底部金黄后对折，开吃！" },
    ],
  },
  {
    slot: "breakfast", emoji: "🥣", minutes: 8,
    name: { en: "Banana oats", ms: "Oat pisang", zh: "香蕉燕麦粥" },
    ingredients: ["oats", "banana", "milk", "honey"],
    season: ["cinnamon"],
    steps: [
      { emoji: "🥛", en: "Warm the milk in a small pot.", ms: "Panaskan susu dalam periuk kecil.", zh: "小锅里把牛奶加热。" },
      { emoji: "🥣", en: "Stir in the oats and cook for 3 minutes.", ms: "Masukkan oat dan masak 3 minit sambil kacau.", zh: "加入燕麦，边搅边煮 3 分钟。" },
      { emoji: "🍌", en: "Slice the banana on top.", ms: "Hiris pisang di atasnya.", zh: "香蕉切片铺在上面。" },
      { emoji: "🍯", en: "Add 1 tsp honey and a pinch of cinnamon. Done!", ms: "Tambah 1 sudu kecil madu dan secubit kayu manis. Siap!", zh: "淋 1 茶匙蜂蜜，撒一点肉桂粉，完成！" },
    ],
  },
  {
    slot: "breakfast", emoji: "🍞", minutes: 10,
    name: { en: "Tomato egg toast", ms: "Roti bakar telur tomato", zh: "番茄鸡蛋吐司" },
    ingredients: ["bread", "egg", "tomato"],
    season: ["salt", "black pepper", "cooking oil"],
    steps: [
      { emoji: "🍞", en: "Toast the bread until crisp.", ms: "Bakar roti sehingga rangup.", zh: "面包烤到酥脆。" },
      { emoji: "🔪", en: "Slice the tomato.", ms: "Hiris tomato.", zh: "番茄切片。" },
      { emoji: "🍳", en: "Fry an egg in 1 tsp oil, sunny side up, with a pinch of salt.", ms: "Goreng telur mata dengan 1 sudu kecil minyak dan secubit garam.", zh: "1 茶匙油煎一个太阳蛋，撒一小撮盐。" },
      { emoji: "✨", en: "Stack tomato and egg on the toast. Add black pepper.", ms: "Susun tomato dan telur atas roti. Tabur lada hitam.", zh: "把番茄和蛋叠在吐司上，撒点黑胡椒。" },
    ],
  },
  {
    slot: "breakfast", emoji: "🌱", minutes: 12,
    name: { en: "Tofu scramble with spinach", ms: "Tauhu hancur dengan bayam", zh: "菠菜炒豆腐碎" },
    ingredients: ["tofu", "spinach", "onion", "garlic"],
    season: ["salt", "turmeric powder", "cooking oil"],
    steps: [
      { emoji: "🔪", en: "Chop the onion and garlic. Crumble the tofu with your hands.", ms: "Potong bawang dan bawang putih. Hancurkan tauhu dengan tangan.", zh: "洋葱、大蒜切碎，豆腐用手捏碎。" },
      { emoji: "🔥", en: "Heat 1 tsp oil and fry the onion and garlic until fragrant.", ms: "Panaskan 1 sudu kecil minyak, tumis bawang hingga wangi.", zh: "热 1 茶匙油，爆香洋葱和蒜。" },
      { emoji: "🍳", en: "Add the tofu, ¼ tsp turmeric and ½ tsp salt. Cook 4 minutes.", ms: "Masukkan tauhu, ¼ sudu kecil serbuk kunyit dan ½ sudu kecil garam. Masak 4 minit.", zh: "加入豆腐、¼ 茶匙黄姜粉和 ½ 茶匙盐，炒 4 分钟。" },
      { emoji: "🥬", en: "Stir in the spinach until it wilts.", ms: "Masukkan bayam sehingga layu.", zh: "放入菠菜炒软即可。" },
    ],
  },
  // ---------- lunch ----------
  {
    slot: "lunch", emoji: "🍛", minutes: 20,
    name: { en: "Chicken fried rice", ms: "Nasi goreng ayam", zh: "鸡肉炒饭" },
    ingredients: ["rice", "chicken", "egg", "carrot", "garlic"],
    season: ["soy sauce", "salt", "white pepper", "cooking oil"],
    steps: [
      { emoji: "🔪", en: "Dice the chicken and carrot, chop the garlic.", ms: "Potong dadu ayam dan lobak merah, cincang bawang putih.", zh: "鸡肉和胡萝卜切丁，大蒜切末。" },
      { emoji: "🔥", en: "Heat 1 tbsp oil, fry the garlic, then the chicken until cooked.", ms: "Panaskan 1 sudu besar minyak, tumis bawang putih, kemudian ayam hingga masak.", zh: "热 1 汤匙油，爆香蒜末，再把鸡肉炒熟。" },
      { emoji: "🥚", en: "Push aside, scramble the egg, add the carrot.", ms: "Tolak ke tepi, hancurkan telur, masukkan lobak merah.", zh: "推到一边，炒散鸡蛋，加入胡萝卜。" },
      { emoji: "🍚", en: "Add the rice, 1 tbsp soy sauce, ½ tsp salt and a pinch of white pepper. Stir-fry 3 minutes.", ms: "Masukkan nasi, 1 sudu besar kicap, ½ sudu kecil garam dan secubit lada putih. Goreng 3 minit.", zh: "加入米饭、1 汤匙酱油、½ 茶匙盐和少许白胡椒，翻炒 3 分钟。" },
    ],
  },
  {
    slot: "lunch", emoji: "🍅", minutes: 15,
    name: { en: "Tomato egg with rice", ms: "Telur masak tomato dengan nasi", zh: "番茄炒蛋盖饭" },
    ingredients: ["tomato", "egg", "rice", "spring onion"],
    season: ["salt", "sugar", "cooking oil"],
    steps: [
      { emoji: "🔪", en: "Cut the tomatoes into wedges, chop the spring onion.", ms: "Potong tomato, hiris daun bawang.", zh: "番茄切块，葱切段。" },
      { emoji: "🥚", en: "Heat 1 tbsp oil, scramble the eggs softly and set aside.", ms: "Panaskan 1 sudu besar minyak, goreng telur hancur lembut, ketepikan.", zh: "热 1 汤匙油，鸡蛋炒到嫩嫩的，先盛出。" },
      { emoji: "🍅", en: "Cook the tomatoes until juicy, add 1 tsp sugar and ½ tsp salt.", ms: "Masak tomato hingga berjus, tambah 1 sudu kecil gula dan ½ sudu kecil garam.", zh: "番茄炒出汁，加 1 茶匙糖和 ½ 茶匙盐。" },
      { emoji: "🍚", en: "Add the eggs back, top with spring onion, serve on rice.", ms: "Masukkan semula telur, tabur daun bawang, hidang atas nasi.", zh: "鸡蛋回锅，撒上葱花，盖在饭上。" },
    ],
  },
  {
    slot: "lunch", emoji: "🍜", minutes: 20,
    name: { en: "Vegetable bihun", ms: "Bihun goreng sayur", zh: "什锦炒米粉" },
    ingredients: ["rice vermicelli", "cabbage", "carrot", "bean sprouts", "garlic"],
    season: ["salt", "white pepper", "cooking oil"],
    steps: [
      { emoji: "💧", en: "Soak the bihun in warm water for 10 minutes, then drain.", ms: "Rendam bihun dalam air suam 10 minit, toskan.", zh: "米粉用温水泡 10 分钟后沥干。" },
      { emoji: "🔪", en: "Slice the cabbage and carrot thinly.", ms: "Hiris nipis kubis dan lobak merah.", zh: "包菜和胡萝卜切丝。" },
      { emoji: "🔥", en: "Heat 1 tbsp oil, fry the garlic, then the vegetables for 2 minutes.", ms: "Panaskan 1 sudu besar minyak, tumis bawang putih, kemudian sayur 2 minit.", zh: "热 1 汤匙油，爆香蒜，再炒蔬菜 2 分钟。" },
      { emoji: "🍜", en: "Add the bihun, bean sprouts, ½ tsp salt and a pinch of white pepper. Toss well.", ms: "Masukkan bihun, taugeh, ½ sudu kecil garam dan secubit lada putih. Gaul rata.", zh: "加入米粉、豆芽、½ 茶匙盐和少许白胡椒，拌炒均匀。" },
    ],
  },
  // ---------- dinner ----------
  {
    slot: "dinner", emoji: "🍗", minutes: 25,
    name: { en: "Ginger chicken with choy sum", ms: "Ayam halia dengan sawi", zh: "姜丝鸡配菜心" },
    ingredients: ["chicken", "ginger", "garlic", "choy sum", "rice"],
    season: ["soy sauce", "salt", "cooking oil"],
    steps: [
      { emoji: "🔪", en: "Slice the chicken, ginger and garlic.", ms: "Hiris ayam, halia dan bawang putih.", zh: "鸡肉、姜、蒜切片。" },
      { emoji: "🔥", en: "Heat 1 tbsp oil and fry the ginger and garlic until fragrant.", ms: "Panaskan 1 sudu besar minyak, tumis halia dan bawang putih hingga wangi.", zh: "热 1 汤匙油，姜蒜爆香。" },
      { emoji: "🍗", en: "Add the chicken, 1 tbsp soy sauce, a pinch of salt and ¼ cup water. Cook 8 minutes.", ms: "Masukkan ayam, 1 sudu besar kicap, secubit garam dan ¼ cawan air. Masak 8 minit.", zh: "放入鸡肉、1 汤匙酱油、一小撮盐和 ¼ 杯水，煮 8 分钟。" },
      { emoji: "🥬", en: "Blanch the choy sum in salted water with a drop of oil. Serve with rice.", ms: "Celur sawi dalam air bergaram dengan setitik minyak. Hidang bersama nasi.", zh: "菜心在加了盐和几滴油的水里烫熟，配饭吃。" },
    ],
  },
  {
    slot: "dinner", emoji: "🐟", minutes: 20,
    name: { en: "Steamed ginger fish", ms: "Ikan kukus halia", zh: "姜葱蒸鱼" },
    ingredients: ["fish", "ginger", "spring onion", "rice"],
    season: ["soy sauce", "salt", "cooking oil"],
    steps: [
      { emoji: "🐟", en: "Pat the fish dry and put it on a plate.", ms: "Keringkan ikan dan letak atas pinggan.", zh: "鱼擦干，放在盘里。" },
      { emoji: "🫚", en: "Top with sliced ginger and a pinch of salt.", ms: "Letak hirisan halia dan sedikit garam di atas.", zh: "铺上姜丝，撒一点盐。" },
      { emoji: "♨️", en: "Steam for 10 to 12 minutes.", ms: "Kukus 10 hingga 12 minit.", zh: "蒸 10 到 12 分钟。" },
      { emoji: "✨", en: "Add spring onion, 1 tbsp soy sauce and 1 tbsp hot oil. Serve with rice.", ms: "Tabur daun bawang, 1 sudu besar kicap dan 1 sudu besar minyak panas. Hidang dengan nasi.", zh: "撒上葱花，淋 1 汤匙酱油和 1 汤匙热油，配饭。" },
    ],
  },
  {
    slot: "dinner", emoji: "🥦", minutes: 15,
    name: { en: "Tofu and broccoli stir-fry", ms: "Tauhu goreng brokoli", zh: "西兰花炒豆腐" },
    ingredients: ["tofu", "broccoli", "carrot", "garlic", "rice"],
    season: ["salt", "black pepper", "cooking oil"],
    steps: [
      { emoji: "🔪", en: "Cube the tofu, cut the broccoli and carrot.", ms: "Potong dadu tauhu, potong brokoli dan lobak merah.", zh: "豆腐切块，西兰花和胡萝卜切小块。" },
      { emoji: "🍳", en: "Pan-fry the tofu in 1 tbsp oil until golden, set aside.", ms: "Goreng tauhu dengan 1 sudu besar minyak hingga keemasan, ketepikan.", zh: "1 汤匙油把豆腐煎到金黄，盛出。" },
      { emoji: "🔥", en: "Fry the garlic, broccoli and carrot with a splash of water.", ms: "Tumis bawang putih, brokoli dan lobak merah dengan sedikit air.", zh: "蒜、西兰花、胡萝卜加少许水翻炒。" },
      { emoji: "🍚", en: "Add the tofu back with ½ tsp salt and a pinch of black pepper. Serve with rice.", ms: "Masukkan semula tauhu dengan ½ sudu kecil garam dan secubit lada hitam. Hidang dengan nasi.", zh: "豆腐回锅，加 ½ 茶匙盐和少许黑胡椒，配饭。" },
    ],
  },
  {
    slot: "dinner", emoji: "🍛", minutes: 30,
    name: { en: "Potato tomato curry", ms: "Kari kentang tomato", zh: "番茄土豆咖喱" },
    ingredients: ["potato", "tomato", "onion", "coconut milk", "rice"],
    season: ["curry powder", "salt", "cooking oil"],
    steps: [
      { emoji: "🔪", en: "Dice the potato, tomato and onion.", ms: "Potong dadu kentang, tomato dan bawang.", zh: "土豆、番茄、洋葱切丁。" },
      { emoji: "🔥", en: "Heat 1 tbsp oil, fry the onion with 2 tbsp curry powder.", ms: "Panaskan 1 sudu besar minyak, tumis bawang dengan 2 sudu besar serbuk kari.", zh: "热 1 汤匙油，洋葱加 2 汤匙咖喱粉炒香。" },
      { emoji: "🥔", en: "Add the potato, tomato and a cup of water. Simmer 15 minutes.", ms: "Masukkan kentang, tomato dan secawan air. Reneh 15 minit.", zh: "加入土豆、番茄和一杯水，小火煮 15 分钟。" },
      { emoji: "🥥", en: "Stir in the coconut milk and 1 tsp salt. Serve with rice.", ms: "Masukkan santan dan 1 sudu kecil garam. Hidang dengan nasi.", zh: "倒入椰浆，加 1 茶匙盐，配饭。" },
    ],
  },
];

const WHY: Record<Lang, { expiring: string; uses: string; simple: string }> = {
  en: { expiring: "Uses your {item} before it goes bad", uses: "Uses {n} things you already have", simple: "Simple and healthy" },
  ms: { expiring: "Guna {item} anda sebelum rosak", uses: "Guna {n} bahan yang anda sudah ada", simple: "Ringkas dan sihat" },
  zh: { expiring: "趁{item}还新鲜赶快用掉", uses: "用了你家里已有的 {n} 样食材", simple: "简单又健康" },
};

// A pantry item can stand in for a recipe ingredient: chicken breast works for "chicken".
const COUNTS_AS: Record<string, string> = {
  "chicken breast": "chicken",
  "chicken thigh": "chicken",
  salmon: "fish",
  mackerel: "fish",
  "choy sum": "choy sum",
};
const BASICS = new Set(["rice", "garlic", "onion", "ginger", "spring onion", "soy sauce"]);

/** Recipe ingredient key → the pantry item that covers it (expired items don't count). */
function pantryMap(pantry: PantryItem[], today: string): Map<string, PantryItem> {
  const m = new Map<string, PantryItem>();
  for (const p of pantry) {
    const left = daysLeft(p.expiresOn, today);
    if (left !== null && left < 0) continue;
    const k = foodKey(p.name);
    for (const key of [k, COUNTS_AS[k]]) {
      if (!key) continue;
      const cur = m.get(key);
      // keep the batch that expires first
      if (!cur || (daysLeft(p.expiresOn, today) ?? 999) < (daysLeft(cur.expiresOn, today) ?? 999)) m.set(key, p);
    }
  }
  return m;
}

// Almost every kitchen has these, so they never go on the shopping list. Everything else does.
const STAPLES = new Set(["salt", "sugar", "cooking oil", "black pepper", "white pepper"]);

/** The dish as an English Meal, used only for the allergy check (word lists are most complete in English). */
function englishMeal(d: Dish): Meal {
  return {
    slot: d.slot, name: d.name.en, emoji: d.emoji, why: "", minutes: d.minutes,
    ingredients: d.ingredients, seasonings: d.season, uses: [], missing: [], steps: d.steps.map((s) => ({ emoji: s.emoji, text: s.en })),
  };
}

function toMeal(d: Dish, pantry: PantryItem[], lang: Lang, today: string): Meal {
  const have = pantryMap(pantry, today);
  const uses = d.ingredients.filter((k) => have.has(k));
  const missing = [...d.ingredients, ...d.season].filter((k) => !have.has(k) && !STAPLES.has(k));
  // The most urgent item this dish rescues, for the "why" line
  const expiring = uses
    .map((k) => ({ k, left: daysLeft(have.get(k)!.expiresOn, today) }))
    .filter((x): x is { k: string; left: number } => x.left !== null && x.left <= 2)
    .sort((a, b) => a.left - b.left)[0]?.k;
  const w = WHY[lang];
  const why = expiring
    ? w.expiring.replace("{item}", foodName(expiring, lang))
    : uses.length > 0
      ? w.uses.replace("{n}", String(uses.length))
      : w.simple;
  return {
    slot: d.slot,
    name: d.name[lang],
    emoji: d.emoji,
    why,
    minutes: d.minutes,
    ingredients: d.ingredients.map((k) => foodName(k, lang)),
    seasonings: d.season.map((k) => foodName(k, lang)),
    uses: uses.map((k) => foodName(have.get(k)!.name, lang)),
    missing: missing.map((k) => foodName(k, lang)),
    steps: d.steps.map((s) => ({ emoji: s.emoji, text: s[lang] })),
  };
}

/**
 * Points for how well a dish fits: +1 per pantry item it uses, +2 more if that item expires within 2 days,
 * and -1 (instead of any points) for a main ingredient an earlier meal today already used.
 */
function score(d: Dish, have: Map<string, PantryItem>, today: string, usedToday: Set<string>): number {
  let s = 0;
  for (const k of d.ingredients) {
    if (usedToday.has(k) && !BASICS.has(k)) {
      s -= 1; // one block of tofu can't feed breakfast and dinner
      continue;
    }
    const p = have.get(k);
    if (p) {
      const left = daysLeft(p.expiresOn, today);
      s += 1 + (left !== null && left <= 2 ? 2 : 0);
    }
  }
  return s;
}

/** Best safe mock meal for each requested slot. A slot with no safe dish is left out. */
export function mockMeals(
  pantry: PantryItem[],
  profile: Pick<Profile, "allergies" | "diet">,
  lang: Lang,
  slots: Slot[] = ["breakfast", "lunch", "dinner"],
  today: string = todayISO(),
): Meal[] {
  const have = pantryMap(pantry, today);
  const usedToday = new Set<string>();
  return slots.flatMap((slot) => {
    const options = DISHES.filter((d) => d.slot === slot && !whyUnsafe(englishMeal(d), profile));
    if (options.length === 0) return [];
    const best = options.reduce((a, b) => (score(b, have, today, usedToday) > score(a, have, today, usedToday) ? b : a));
    best.ingredients.forEach((k) => usedToday.add(k));
    return [toMeal(best, pantry, lang, today)];
  });
}

/** A whole MealPlan from the mock dishes. */
export function mockPlan(pantry: PantryItem[], profile: Profile, lang: Lang, today: string = todayISO()): MealPlan {
  return { date: today, meals: mockMeals(pantry, profile, lang, undefined, today), removed: [], source: "mock" };
}
