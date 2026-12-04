// Member 1 (Pantry): common food names and units in English / Bahasa Melayu / 中文.
// Items are saved exactly as the user typed them. We only translate when *showing* them,
// so "spinach", "bayam" and "菠菜" are the same item in every language.
// Unknown words are shown as typed. Add more rows any time: [English, Malay, Chinese, ...extra spellings].

type L = "en" | "ms" | "zh";

const FOODS: string[][] = [
  // vegetables
  ["spinach", "bayam", "菠菜"],
  ["kangkung", "kangkung", "空心菜", "water spinach", "蕹菜"],
  ["choy sum", "sawi", "菜心", "sawi hijau"],
  ["bok choy", "sawi putih", "小白菜", "pak choy"],
  ["cabbage", "kubis", "包菜", "卷心菜"],
  ["broccoli", "brokoli", "西兰花"],
  ["carrot", "lobak merah", "胡萝卜", "carrots"],
  ["potato", "kentang", "马铃薯", "potatoes", "土豆"],
  ["sweet potato", "ubi keledek", "番薯", "地瓜"],
  ["tomato", "tomato", "番茄", "tomatoes", "西红柿"],
  ["cucumber", "timun", "黄瓜"],
  ["onion", "bawang besar", "洋葱", "onions"],
  ["shallot", "bawang merah", "红葱头", "shallots"],
  ["garlic", "bawang putih", "大蒜", "蒜头"],
  ["ginger", "halia", "姜"],
  ["chilli", "cili", "辣椒", "chili", "chillies"],
  ["lettuce", "salad", "生菜", "daun salad"],
  ["long bean", "kacang panjang", "长豆", "long beans"],
  ["eggplant", "terung", "茄子", "brinjal"],
  ["okra", "bendi", "羊角豆", "lady's finger", "秋葵"],
  ["corn", "jagung", "玉米"],
  ["mushroom", "cendawan", "蘑菇", "mushrooms", "香菇"],
  ["bean sprouts", "taugeh", "豆芽"],
  ["spring onion", "daun bawang", "葱"],
  ["coriander", "daun ketumbar", "香菜"],
  ["lemongrass", "serai", "香茅"],
  ["bell pepper", "lada benggala", "灯笼椒", "capsicum"],
  // fruit
  ["banana", "pisang", "香蕉", "bananas"],
  ["apple", "epal", "苹果", "apples"],
  ["orange", "oren", "橙", "oranges"],
  ["lime", "limau nipis", "青柠", "calamansi", "limau kasturi"],
  ["lemon", "lemon", "柠檬"],
  ["papaya", "betik", "木瓜"],
  ["mango", "mangga", "芒果"],
  ["watermelon", "tembikai", "西瓜"],
  ["avocado", "avokado", "牛油果"],
  // protein
  ["egg", "telur", "鸡蛋", "eggs", "蛋"],
  ["chicken", "ayam", "鸡肉", "鸡"],
  ["chicken breast", "dada ayam", "鸡胸肉"],
  ["chicken thigh", "peha ayam", "鸡腿肉", "鸡腿"],
  ["beef", "daging lembu", "牛肉"],
  ["mutton", "daging kambing", "羊肉", "lamb"],
  ["pork", "daging babi", "猪肉"],
  ["fish", "ikan", "鱼"],
  ["salmon", "ikan salmon", "三文鱼"],
  ["mackerel", "ikan kembung", "甘望鱼"],
  ["prawn", "udang", "虾", "prawns", "shrimp"],
  ["squid", "sotong", "苏东", "鱿鱼"],
  ["anchovies", "ikan bilis", "江鱼仔"],
  ["tofu", "tauhu", "豆腐", "taufu"],
  ["tempeh", "tempe", "天贝"],
  ["sausage", "sosej", "香肠", "sausages"],
  ["canned tuna", "tuna tin", "罐头金枪鱼", "tuna"],
  ["peanut", "kacang tanah", "花生", "peanuts"],
  // dairy
  ["milk", "susu", "牛奶"],
  ["cheese", "keju", "芝士", "奶酪"],
  ["butter", "mentega", "牛油", "黄油"],
  ["yogurt", "yogurt", "酸奶", "yoghurt"],
  // staples
  ["rice", "beras", "米", "nasi", "白饭", "米饭", "大米", "白米饭", "nasi putih", "white rice", "cooked rice", "steamed rice"],
  ["bread", "roti", "面包"],
  ["noodles", "mi", "面", "mee", "面条"],
  ["rice vermicelli", "bihun", "米粉", "mihun"],
  ["kway teow", "kuey teow", "粿条"],
  ["pasta", "pasta", "意大利面", "spaghetti"],
  ["oats", "oat", "燕麦"],
  ["flour", "tepung", "面粉"],
  ["instant noodles", "mi segera", "快熟面", "maggi"],
  // pantry
  ["sugar", "gula", "糖"],
  ["black pepper", "lada hitam", "黑胡椒", "pepper"],
  ["white pepper", "lada putih", "白胡椒"],
  ["turmeric powder", "serbuk kunyit", "黄姜粉", "turmeric", "kunyit"],
  ["curry powder", "serbuk kari", "咖喱粉"],
  ["msg", "ajinomoto", "味精", "monosodium glutamate"],
  ["chicken stock powder", "serbuk stok ayam", "鸡精"],
  ["cinnamon", "kayu manis", "肉桂"],
  ["salt", "garam", "盐"],
  ["cooking oil", "minyak masak", "食用油", "oil"],
  ["soy sauce", "kicap", "酱油"],
  ["oyster sauce", "sos tiram", "蚝油"],
  ["ketchup", "sos tomato", "番茄酱", "tomato sauce"],
  ["chilli sauce", "sos cili", "辣椒酱"],
  ["sambal", "sambal", "参巴酱"],
  ["coconut milk", "santan", "椰浆"],
  ["honey", "madu", "蜂蜜"],
  ["coffee", "kopi", "咖啡"],
  ["tea", "teh", "茶"],
];

const UNITS: string[][] = [
  ["bunch", "ikat", "把", "bunches"],
  ["bottle", "botol", "瓶", "bottles"],
  ["block", "keping", "块", "blocks"],
  ["piece", "biji", "个", "pieces", "pcs", "pc"],
  ["pack", "bungkus", "包", "packs", "packet", "packets", "paket"],
  ["can", "tin", "罐", "cans"],
  ["bulb", "ulas besar", "头", "bulbs"],
  ["carton", "kotak", "盒", "cartons", "box", "boxes"],
  ["loaf", "buku", "条", "loaves"],
  ["tray", "papan", "盘", "trays"],
  ["bag", "beg", "袋", "bags"],
  ["cup", "cawan", "杯", "cups"],
  ["tbsp", "sudu besar", "汤匙"],
  ["tsp", "sudu kecil", "茶匙"],
  ["g", "g", "克", "gram", "grams"],
  ["kg", "kg", "公斤", "kilo"],
  ["ml", "ml", "毫升"],
  ["L", "L", "升", "litre", "liter", "l"],
];

const EN_PLURAL: Record<string, string> = {
  bunch: "bunches", bottle: "bottles", block: "blocks", piece: "pieces", pack: "packs", can: "cans",
  bulb: "bulbs", carton: "cartons", loaf: "loaves", tray: "trays", bag: "bags", cup: "cups",
};

const IDX: Record<L, number> = { en: 0, ms: 1, zh: 2 };

function buildIndex(rows: string[][]): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const row of rows) for (const word of row) if (!m.has(word.toLowerCase())) m.set(word.toLowerCase(), row);
  return m;
}
const FOOD_INDEX = buildIndex(FOODS);
const UNIT_INDEX = buildIndex(UNITS);

/** "spinach" → "菠菜" in zh. Unknown names come back unchanged. */
export function foodName(name: string, lang: L): string {
  const row = FOOD_INDEX.get(name.trim().toLowerCase());
  return row ? row[IDX[lang]] : name;
}

/**
 * "1 bunch" → "1 把", "300 g" → "300 克", "6" → "6". Unknown units come back unchanged.
 * Format understood: a number, optional space, a unit (e.g. "2 packs", "1.5kg", "3 biji").
 */
export function foodQty(qty: string, lang: L): string {
  const m = qty.trim().match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!m) return qty;
  const [, num, unit] = m;
  if (!unit) return num;
  const row = UNIT_INDEX.get(unit.toLowerCase());
  if (!row) return qty;
  let word = row[IDX[lang]];
  if (lang === "en" && Number(num.replace(",", ".")) !== 1) word = EN_PLURAL[word] ?? word;
  return `${num} ${word}`;
}

/** Suggestions for the "Item" box, in the chosen language. */
export function foodSuggestions(lang: L): string[] {
  return FOODS.map((row) => row[IDX[lang]]);
}

// ---------- merging duplicates ----------

/** Same food in any language → same key: "菠菜", "Bayam" and "spinach" all give "spinach". */
export function foodKey(name: string): string {
  const n = name.trim().toLowerCase();
  return FOOD_INDEX.get(n)?.[0] ?? n;
}

function parseQty(qty: string): { num: number; unitKey: string; unitWord: string } | null {
  const q = qty.trim();
  if (!q) return { num: 1, unitKey: "", unitWord: "" }; // "spinach" with no amount counts as 1
  const m = q.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!m) return null; // "a handful": can't do maths on it
  const unitWord = m[2].trim();
  const unitKey = unitWord ? (UNIT_INDEX.get(unitWord.toLowerCase())?.[0] ?? unitWord.toLowerCase()) : "";
  return { num: Number(m[1].replace(",", ".")), unitKey, unitWord };
}

/**
 * Add two amounts. Same unit (in any language) → add the numbers: "1 bunch" + "1 把" = "2 bunch".
 * Different or unknown units → keep both: "1 bunch" + "200 g" = "1 bunch + 200 g".
 */
export function mergeQty(a: string, b: string): string {
  const pa = parseQty(a);
  const pb = parseQty(b);
  if (pa && pb && pa.unitKey === pb.unitKey) {
    const sum = Math.round((pa.num + pb.num) * 100) / 100;
    return pa.unitWord ? `${sum} ${pa.unitWord}` : String(sum);
  }
  return [a.trim(), b.trim()].filter(Boolean).join(" + ");
}

type Mergeable = { id: string; name: string; qty: string; expiresOn: string | null };

/**
 * Add an item to the list. If the same food with the same expiry date is already there,
 * merge into that row (amounts added) instead of making a second row.
 * Same food with a *different* date stays a separate row, because the two batches go bad on different days.
 */
export function addToPantry<T extends Mergeable>(items: T[], item: T): T[] {
  const key = foodKey(item.name);
  const i = items.findIndex((x) => x.id !== item.id && foodKey(x.name) === key && x.expiresOn === item.expiresOn);
  if (i === -1) return [...items, item];
  const merged = { ...items[i], qty: mergeQty(items[i].qty, item.qty) };
  return items.map((x, j) => (j === i ? merged : x));
}
