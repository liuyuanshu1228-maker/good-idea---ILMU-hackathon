// Member 3 (AI brain): builds a stir-fry or egg scramble from WHATEVER is in the pantry,
// so the backup plan isn't limited to fixed recipes. It picks the most urgent safe protein,
// up to 2 vegetables, the aromatics and a carb you have, then writes detailed steps in EN / BM / 中文.

import { whyUnsafe } from "./allergy";
import { daysLeft } from "./expiry";
import { foodKey, foodName } from "./foods";
import { estimateNutrition } from "./nutrition";
import type { Dish } from "./mockPlan";
import type { Lang, PantryItem, Profile, Slot } from "./types";

type T3 = { en: string; ms: string; zh: string };
type Kind = "meat" | "fish" | "seafood" | "tofu" | "egg" | "quick";

const PROTEIN: Record<string, Kind> = {
  chicken: "meat", "chicken breast": "meat", "chicken thigh": "meat", beef: "meat", mutton: "meat", pork: "meat",
  sausage: "meat", fish: "fish", salmon: "fish", mackerel: "fish", prawn: "seafood", squid: "seafood",
  tofu: "tofu", tempeh: "tofu", egg: "egg", "canned tuna": "quick", anchovies: "quick",
};
const LEAFY = new Set(["spinach", "kangkung", "choy sum", "bok choy", "bean sprouts", "lettuce", "cabbage"]);
const HARD = new Set(["carrot", "broccoli", "long bean", "eggplant", "okra", "bell pepper", "corn", "mushroom", "tomato"]);
const AROMATIC = ["garlic", "onion", "shallot", "ginger", "chilli"];
const CARBS = ["rice", "noodles", "rice vermicelli", "kway teow", "pasta", "bread"];
const EMOJI: Record<string, string> = {
  chicken: "🍗", "chicken breast": "🍗", "chicken thigh": "🍗", beef: "🥩", mutton: "🥩", fish: "🐟", salmon: "🐟",
  mackerel: "🐟", prawn: "🦐", squid: "🦑", tofu: "🌱", tempeh: "🌱", egg: "🍳",
};

const fill = (t: T3, vars: Record<string, T3>): T3 => {
  const out = { ...t };
  for (const lang of ["en", "ms", "zh"] as const)
    for (const [k, v] of Object.entries(vars)) out[lang] = out[lang].split(`{${k}}`).join(v[lang]);
  return out;
};
const names = (keys: string[]): T3 => ({
  en: keys.map((k) => foodName(k, "en")).join(" and "),
  ms: keys.map((k) => foodName(k, "ms")).join(" dan "),
  zh: keys.map((k) => foodName(k, "zh")).join("和"),
});
const step = (emoji: string, t: T3) => ({ emoji, ...t });
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const T = {
  prep: {
    meat: { en: "Cut 150 g {p} into thin, bite-size slices.", ms: "Hiris 150 g {p} nipis sebesar suapan.", zh: "150 克{p}切成一口大小的薄片。" },
    fish: { en: "Cut 150 g {p} into 3 cm pieces and pat dry with kitchen paper.", ms: "Potong 150 g {p} 3 cm dan keringkan dengan tisu dapur.", zh: "150 克{p}切成 3 厘米块，用厨房纸擦干。" },
    seafood: { en: "Clean 150 g {p}, rinse and pat dry.", ms: "Bersihkan 150 g {p}, bilas dan keringkan.", zh: "150 克{p}处理干净，冲洗后擦干。" },
    tofu: { en: "Cut {p} into 2 cm cubes and pat dry so it fries crisp.", ms: "Potong {p} kiub 2 cm dan keringkan supaya rangup bila digoreng.", zh: "{p}切 2 厘米块，擦干，煎起来才会脆。" },
    egg: { en: "Beat 2 {p} with a pinch of salt until no streaks of white are left.", ms: "Pukul 2 biji {p} dengan secubit garam sehingga tiada jalur putih.", zh: "2 个{p}加一小撮盐打散，直到看不到蛋白条纹。" },
    quick: { en: "Get about 80 g of {p} ready.", ms: "Sediakan kira-kira 80 g {p}.", zh: "准备约 80 克{p}。" },
  } as Record<Kind, T3>,
  vegPrep: { en: "Wash {v} and cut into bite-size pieces. Keep the hard and leafy parts apart.", ms: "Basuh {v} dan potong sebesar suapan. Asingkan bahagian keras dan berdaun.", zh: "{v}洗净，切成一口大小，硬的和叶子分开放。" },
  arom: { en: "Finely chop {a}.", ms: "Cincang halus {a}.", zh: "{a}切碎。" },
  heat: { en: "Heat 1 tbsp oil in a wok on medium-high heat for 1 minute, until it shimmers.", ms: "Panaskan 1 sudu besar minyak dalam kuali, api sederhana besar, 1 minit sehingga berkilat.", zh: "炒锅中大火热 1 汤匙油 1 分钟，油面微微晃动。" },
  aromFry: { en: "Fry {a} for 30 seconds until fragrant. Don't let it turn brown.", ms: "Tumis {a} 30 saat sehingga wangi. Jangan biar jadi perang.", zh: "{a}炒 30 秒出香味，别炒焦。" },
  cook: {
    meat: { en: "Add {p} and spread it out. Leave 1 minute to brown, then stir-fry 4 to 5 minutes until no pink is left inside.", ms: "Masukkan {p} dan ratakan. Biar 1 minit sehingga perang, kemudian goreng 4 hingga 5 minit sehingga tiada warna merah jambu di dalam.", zh: "放入{p}铺开，先别动 1 分钟让它上色，再翻炒 4 到 5 分钟，直到里面不再粉红。" },
    fish: { en: "Pan-fry {p} 2 to 3 minutes per side until white and flaky. Take it out so it doesn't break.", ms: "Goreng {p} 2 hingga 3 minit setiap belah sehingga putih dan mudah dileraikan. Angkat supaya tidak hancur.", zh: "{p}每面煎 2 到 3 分钟，变白、一拨就散，先盛出以免碎掉。" },
    seafood: { en: "Add {p} and stir-fry 2 minutes until it turns pink or white and firm. Don't overcook or it gets rubbery.", ms: "Masukkan {p} dan goreng 2 minit sehingga bertukar warna dan pejal. Jangan terlebih masak nanti liat.", zh: "放入{p}翻炒 2 分钟，变色、变紧实即可，炒太久会变韧。" },
    tofu: { en: "Lay {p} in one layer and fry 2 minutes per side until golden. Take it out.", ms: "Susun {p} satu lapisan dan goreng 2 minit setiap belah sehingga keemasan. Angkat.", zh: "{p}平铺一层，每面煎 2 分钟至金黄，盛出。" },
    egg: { en: "Pour in the {p}, wait 5 seconds, then push gently until 80% set and still shiny. Take them out.", ms: "Tuang {p}, tunggu 5 saat, kemudian tolak perlahan sehingga 80% masak dan masih berkilat. Angkat.", zh: "倒入{p}，等 5 秒再轻推，八成熟、表面还亮时盛出。" },
    quick: { en: "Fry {p} 1 to 2 minutes until hot and fragrant.", ms: "Goreng {p} 1 hingga 2 minit sehingga panas dan wangi.", zh: "{p}炒 1 到 2 分钟，热透出香。" },
  } as Record<Kind, T3>,
  hard: { en: "Add {v} with 3 tbsp water. Cover and cook 3 minutes until tender but still crunchy.", ms: "Masukkan {v} dengan 3 sudu besar air. Tutup dan masak 3 minit sehingga lembut tetapi masih rangup.", zh: "放入{v}加 3 汤匙水，盖上锅盖焖 3 分钟，变软但仍爽脆。" },
  leafy: { en: "Add {v} and stir-fry 1 to 2 minutes until just wilted and bright green.", ms: "Masukkan {v} dan goreng 1 hingga 2 minit sehingga baru layu dan hijau terang.", zh: "放入{v}翻炒 1 到 2 分钟，刚变软、颜色翠绿。" },
  back: { en: "Put {p} back in and toss gently for 1 minute.", ms: "Masukkan semula {p} dan gaul perlahan 1 minit.", zh: "{p}回锅，轻轻翻炒 1 分钟。" },
  season: { en: "Season with {s}. Taste and adjust.", ms: "Perasakan dengan {s}. Rasa dan tambah jika perlu.", zh: "加{s}调味，尝一下再调整。" },
  serveRice: { en: "Serve hot with a bowl of rice.", ms: "Hidang panas dengan semangkuk nasi.", zh: "趁热配一碗米饭。" },
  serveNoodle: { en: "Cook {c} by the packet, drain, toss into the wok for 1 minute and serve.", ms: "Masak {c} ikut arahan paket, toskan, gaul dalam kuali 1 minit dan hidang.", zh: "{c}按包装说明煮好沥干，倒进锅里拌炒 1 分钟即可。" },
  serveBread: { en: "Serve with {c} on the side.", ms: "Hidang bersama {c}.", zh: "配{c}一起吃。" },
  // breakfast scramble
  lowPour: { en: "Turn to low heat. Pour in the eggs and push gently for 2 minutes until just set and still soft.", ms: "Kecilkan api. Tuang telur dan tolak perlahan 2 minit sehingga baru masak dan masih lembut.", zh: "转小火，倒入蛋液，轻轻推 2 分钟，刚凝固、还嫩时关火。" },
  heatSmall: { en: "Heat 1 tsp oil in a non-stick pan on medium heat.", ms: "Panaskan 1 sudu kecil minyak dalam kuali tidak melekat, api sederhana.", zh: "不粘锅中火热 1 茶匙油。" },
};
// "Beat 2 eggs", not "Beat 2 egg"
const EGGS: T3 = { en: "eggs", ms: "telur", zh: "鸡蛋" };
const SOY: T3 = { en: "1 tbsp soy sauce", ms: "1 sudu besar kicap", zh: "1 汤匙酱油" };
const SALT: T3 = { en: "½ tsp salt", ms: "½ sudu kecil garam", zh: "½ 茶匙盐" };
const PEPPER: T3 = { en: "a pinch of black pepper", ms: "secubit lada hitam", zh: "少许黑胡椒" };
const join = (parts: T3[]): T3 => ({
  en: parts.map((p) => p.en).join(", "),
  ms: parts.map((p) => p.ms).join(", "),
  zh: parts.map((p) => p.zh).join("、"),
});

type Item = { key: string; left: number };

/** Pantry items you can safely use today, most urgent first. */
function usable(pantry: PantryItem[], profile: Pick<Profile, "allergies" | "diet">, today: string): Item[] {
  const seen = new Set<string>();
  return pantry
    .map((p) => ({ key: foodKey(p.name), left: daysLeft(p.expiresOn, today) ?? 999 }))
    .filter((x) => x.left >= 0 && !seen.has(x.key) && (seen.add(x.key), true))
    .filter((x) => !whyUnsafe({ name: x.key }, profile))
    .sort((a, b) => a.left - b.left);
}

/** A dish made from your own pantry, or null if there isn't enough to cook with. */
export function buildPantryDish(
  slot: Slot,
  pantry: PantryItem[],
  profile: Pick<Profile, "allergies" | "diet">,
  usedToday: Set<string>,
  today: string,
): Dish | null {
  const items = usable(pantry, profile, today).filter((x) => !usedToday.has(x.key) || AROMATIC.includes(x.key) || CARBS.includes(x.key));
  const has = (k: string) => pantry.some((p) => foodKey(p.name) === k);
  const vegs = items.filter((x) => LEAFY.has(x.key) || HARD.has(x.key)).slice(0, 2).map((x) => x.key);
  const arom = AROMATIC.filter((k) => items.some((x) => x.key === k)).slice(0, 2);
  const seasonParts = [has("soy sauce") && !whyUnsafe({ name: "soy sauce" }, profile) ? SOY : SALT, PEPPER];
  const season = [has("soy sauce") && !whyUnsafe({ name: "soy sauce" }, profile) ? "soy sauce" : "salt", "black pepper", "cooking oil"];
  const hardV = vegs.filter((k) => HARD.has(k));
  const leafyV = vegs.filter((k) => LEAFY.has(k));

  if (slot === "breakfast") {
    if (!items.some((x) => x.key === "egg") || vegs.length === 0) return null;
    const v = names(vegs);
    const steps = [
      step("🔪", fill(T.vegPrep, { v })),
      step("🥚", fill(T.prep.egg, { p: EGGS })),
      step("🔥", T.heatSmall),
      ...(hardV.length ? [step("🥕", fill(T.hard, { v: names(hardV) }))] : []),
      ...(leafyV.length ? [step("🥬", fill(T.leafy, { v: names(leafyV) }))] : []),
      step("🍳", T.lowPour),
      step("🧂", fill(T.season, { s: PEPPER })),
      ...(has("bread") ? [step("🍞", fill(T.serveBread, { c: names(["bread"]) }))] : []),
    ];
    return {
      slot, emoji: "🍳", minutes: 10, cuisine: "western",
      name: { en: `${cap(v.en)} egg scramble`, ms: `Telur hancur ${v.ms}`, zh: `${v.zh}炒蛋` },
      ingredients: ["egg", ...vegs, ...(has("bread") ? ["bread"] : [])],
      season: ["salt", "black pepper", "cooking oil"],
      steps,
      nutrition: estimateNutrition(["egg", ...vegs, ...(has("bread") ? ["bread"] : []), "oil tsp", "salt pinch"]),
    };
  }

  // lunch / dinner: stir-fry
  const protein = items.find((x) => PROTEIN[x.key])?.key;
  if (!protein && vegs.length === 0) return null;
  const carb = CARBS.find((k) => items.some((x) => x.key === k) && k !== "bread") ?? "rice";
  const kind = protein ? PROTEIN[protein] : null;
  const p = protein ? (protein === "egg" ? EGGS : names([protein])) : null;
  const v = names(vegs);
  const a = names(arom);
  const takeOut = kind === "fish" || kind === "tofu" || kind === "egg";
  const steps = [
    ...(p && kind ? [step("🔪", fill(T.prep[kind], { p }))] : []),
    ...(vegs.length ? [step("🥬", fill(T.vegPrep, { v }))] : []),
    ...(arom.length ? [step("🧄", fill(T.arom, { a }))] : []),
    step("🔥", T.heat),
    ...(p && kind && takeOut ? [step("🍳", fill(T.cook[kind], { p }))] : []),
    ...(arom.length ? [step("✨", fill(T.aromFry, { a }))] : []),
    ...(p && kind && !takeOut ? [step(EMOJI[protein!] ?? "🥘", fill(T.cook[kind], { p }))] : []),
    ...(hardV.length ? [step("🥕", fill(T.hard, { v: names(hardV) }))] : []),
    ...(leafyV.length ? [step("🥬", fill(T.leafy, { v: names(leafyV) }))] : []),
    ...(p && takeOut ? [step("🔁", fill(T.back, { p }))] : []),
    step("🧂", fill(T.season, { s: join(seasonParts) })),
    carb === "rice" ? step("🍚", T.serveRice) : step("🍜", fill(T.serveNoodle, { c: names([carb]) })),
  ];
  const name: T3 = p
    ? vegs.length
      ? { en: `${cap(p.en)} and ${foodName(vegs[0], "en")} stir-fry`, ms: `Tumis ${foodName(vegs[0], "ms")} dengan ${p.ms}`, zh: `${foodName(vegs[0], "zh")}炒${p.zh}` }
      : { en: `Stir-fried ${p.en}`, ms: `Tumis ${p.ms}`, zh: `小炒${p.zh}` }
    : { en: `Stir-fried ${v.en}`, ms: `Tumis ${v.ms}`, zh: `清炒${v.zh}` };
  return {
    slot,
    cuisine: "chinese",
    emoji: protein ? (EMOJI[protein] ?? "🥘") : "🥬",
    minutes: kind === "meat" ? 20 : 15,
    name,
    ingredients: [...(protein ? [protein] : []), ...vegs, ...arom, carb],
    season,
    steps,
    nutrition: estimateNutrition([
      ...(protein ? [protein] : []), ...vegs, ...arom, carb, "oil tbsp", season[0] === "soy sauce" ? "soy sauce" : "salt half tsp",
    ]),
  };
}
