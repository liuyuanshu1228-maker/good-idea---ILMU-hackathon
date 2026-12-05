// Member 3 (AI brain): the backup plan when there's no API key or ILMU fails.
// It is not random: it picks, per meal, the safe dish that uses the most of your pantry
// (expiring items count double), and translates everything to EN / BM / 中文.
// Member 4 can also use mockPlan() to build the meal cards before the API is ready.

import { whyUnsafe } from "./allergy";
import { daysLeft, todayISO } from "./expiry";
import { foodKey, foodName } from "./foods";
import { buildPantryDish } from "./pantryDish";
import { moodBonus } from "./mood";
import { n } from "./nutrition";
import type { Lang, Meal, MealPlan, Mood, Nutrition, PantryItem, Profile, Slot } from "./types";

type T3 = { en: string; ms: string; zh: string };
export type Dish = {
  slot: Slot;
  emoji: string;
  minutes: number;
  name: T3;
  ingredients: string[]; // English keys from lib/foods.ts, so they translate
  season: string[]; // seasonings, also English keys; amounts are in the steps
  steps: (T3 & { emoji: string })[];
  cuisine?: string; // "western", "chinese"... matched against the profile's favourite cuisines
  nutrition?: Nutrition; // per serving, an estimate (lib/nutrition.ts)
};

const st = (emoji: string, en: string, ms: string, zh: string) => ({ emoji, en, ms, zh });

// Recipes are for 1 person. Each step says how much, how hot, how long, and how to tell it's done.
const DISHES: Dish[] = [
  // ---------- breakfast ----------
  {
    slot: "breakfast", emoji: "🍳", minutes: 10,
    cuisine: "western",
    name: { en: "Spinach omelette", ms: "Telur dadar bayam", zh: "菠菜煎蛋" },
    ingredients: ["egg", "spinach", "onion"],
    season: ["salt", "black pepper", "cooking oil"],
    nutrition: n(190, 14, 4, 14, 1.5, 1.5, 0.6),
    steps: [
      st("🥬", "Wash a big handful of spinach (about 50 g) under running water. Shake dry and cut into 3 cm pieces.", "Basuh segenggam besar bayam (kira-kira 50 g) di bawah air paip. Kibas sampai kering dan potong 3 cm.", "一大把菠菜（约 50 克）用流水洗净，甩干，切成 3 厘米段。"),
      st("🔪", "Peel ¼ onion and chop it finely.", "Kupas ¼ biji bawang besar dan cincang halus.", "¼ 个洋葱去皮切碎。"),
      st("🥚", "Crack 2 eggs into a bowl. Add a pinch of salt and pepper. Beat with a fork for 30 seconds until no streaks of white are left.", "Pecahkan 2 biji telur ke dalam mangkuk. Tambah secubit garam dan lada hitam. Pukul dengan garpu 30 saat sehingga tiada lagi jalur putih.", "2 个鸡蛋打入碗中，加一小撮盐和黑胡椒，用叉子搅 30 秒，直到看不到蛋白条纹。"),
      st("🔥", "Heat 1 tsp oil in a non-stick pan on medium heat for 1 minute.", "Panaskan 1 sudu kecil minyak dalam kuali tidak melekat, api sederhana, selama 1 minit.", "不粘锅中火加热 1 茶匙油 1 分钟。"),
      st("🧅", "Fry the onion for 1 minute until soft, then add the spinach and stir for 30 seconds until it just wilts.", "Tumis bawang 1 minit sehingga lembut, kemudian masukkan bayam dan kacau 30 saat sehingga baru layu.", "洋葱炒 1 分钟至变软，再放菠菜翻炒 30 秒，刚变软即可。"),
      st("🍳", "Spread the vegetables out and pour the eggs over them. Turn the heat to low. Don't stir.", "Ratakan sayur dan tuang telur di atasnya. Kecilkan api. Jangan kacau.", "把蔬菜铺平，倒入蛋液，转小火，不要搅动。"),
      st("⏱️", "Cook 2 to 3 minutes until the edges are set and the top is almost dry.", "Masak 2 hingga 3 minit sehingga tepinya masak dan bahagian atas hampir kering.", "煎 2 到 3 分钟，边缘凝固、表面快干时就好了。"),
      st("✨", "Fold it in half with a spatula and slide onto a plate. Eat while warm!", "Lipat dua dengan sudip dan pindahkan ke pinggan. Makan selagi panas!", "用锅铲对折，滑到盘里，趁热吃！"),
    ],
  },
  {
    slot: "breakfast", emoji: "🥣", minutes: 8,
    cuisine: "western",
    name: { en: "Banana oats", ms: "Oat pisang", zh: "香蕉燕麦粥" },
    ingredients: ["oats", "banana", "milk", "honey"],
    season: ["cinnamon"],
    nutrition: n(430, 16, 69, 11, 6, 35, 0.3),
    steps: [
      st("🥛", "Pour 1 cup (250 ml) of milk into a small pot.", "Tuang 1 cawan (250 ml) susu ke dalam periuk kecil.", "1 杯（250 毫升）牛奶倒进小锅。"),
      st("🔥", "Heat on medium until small bubbles appear at the edge, about 2 minutes. Don't let it boil over.", "Panaskan dengan api sederhana sehingga buih kecil muncul di tepi, kira-kira 2 minit. Jangan biar melimpah.", "中火加热约 2 分钟，锅边冒小泡即可，别让它溢出。"),
      st("🥣", "Stir in ½ cup (40 g) of rolled oats. Turn to low heat.", "Masukkan ½ cawan (40 g) oat dan kacau. Kecilkan api.", "加入 ½ 杯（40 克）燕麦片搅匀，转小火。"),
      st("⏱️", "Cook 3 to 4 minutes, stirring every 30 seconds, until thick and creamy.", "Masak 3 hingga 4 minit, kacau setiap 30 saat, sehingga pekat dan berkrim.", "煮 3 到 4 分钟，每 30 秒搅一下，直到浓稠顺滑。"),
      st("🍌", "Slice 1 banana into coins. Mash a few slices into the oats for natural sweetness.", "Hiris 1 biji pisang bulat-bulat. Lenyekkan beberapa hirisan ke dalam oat untuk rasa manis semula jadi.", "1 根香蕉切圆片，压碎几片拌进燕麦里，天然的甜。"),
      st("🍯", "Pour into a bowl, top with the rest of the banana, 1 tsp honey and a pinch of cinnamon.", "Tuang ke dalam mangkuk, letak baki pisang, 1 sudu kecil madu dan secubit kayu manis di atas.", "盛进碗里，铺上剩下的香蕉，淋 1 茶匙蜂蜜，撒一点肉桂粉。"),
    ],
  },
  {
    slot: "breakfast", emoji: "🍞", minutes: 10,
    cuisine: "western",
    name: { en: "Tomato egg toast", ms: "Roti bakar telur tomato", zh: "番茄鸡蛋吐司" },
    ingredients: ["bread", "egg", "tomato"],
    season: ["salt", "black pepper", "cooking oil"],
    nutrition: n(350, 19, 35, 15, 3.5, 6, 1.4),
    steps: [
      st("🍞", "Toast 2 slices of bread in a toaster or a dry pan on medium heat, 1 to 2 minutes per side, until golden and crisp.", "Bakar 2 keping roti dalam pembakar roti atau kuali kering, api sederhana, 1 hingga 2 minit setiap belah, sehingga keemasan dan rangup.", "2 片面包用烤面包机或干锅中火烤，每面 1 到 2 分钟，至金黄酥脆。"),
      st("🍅", "Wash 1 tomato and cut into 4 thin round slices.", "Basuh 1 biji tomato dan hiris 4 keping bulat nipis.", "1 个番茄洗净，切 4 片薄圆片。"),
      st("🔥", "Heat 1 tsp oil in the pan on medium heat.", "Panaskan 1 sudu kecil minyak dalam kuali, api sederhana.", "锅里中火热 1 茶匙油。"),
      st("🍳", "Crack in 1 egg. Sprinkle a pinch of salt. Fry 2 to 3 minutes until the white is fully set but the yolk still wobbles.", "Pecahkan 1 biji telur. Tabur secubit garam. Goreng 2 hingga 3 minit sehingga putih telur masak tetapi kuning masih bergoyang.", "打入 1 个鸡蛋，撒一小撮盐，煎 2 到 3 分钟，蛋白全熟、蛋黄还会晃动即可。"),
      st("🍅", "Put the tomato slices in the pan for 30 seconds per side to warm them.", "Letak hirisan tomato dalam kuali 30 saat setiap belah untuk panaskan.", "番茄片放进锅里每面煎 30 秒加热。"),
      st("✨", "Layer tomato, then egg on the toast. Finish with black pepper.", "Susun tomato, kemudian telur di atas roti. Tabur lada hitam.", "吐司上先铺番茄，再放鸡蛋，最后撒黑胡椒。"),
    ],
  },
  {
    slot: "breakfast", emoji: "🌱", minutes: 12,
    cuisine: "western",
    name: { en: "Tofu scramble with spinach", ms: "Tauhu hancur dengan bayam", zh: "菠菜炒豆腐碎" },
    ingredients: ["tofu", "spinach", "onion", "garlic"],
    season: ["salt", "turmeric powder", "cooking oil"],
    nutrition: n(290, 22, 9, 19, 4, 2, 1),
    steps: [
      st("💧", "Drain ½ block of firm tofu (about 150 g). Press it gently with a clean cloth to squeeze out water.", "Toskan ½ keping tauhu keras (kira-kira 150 g). Tekan perlahan dengan kain bersih untuk keluarkan air.", "½ 块老豆腐（约 150 克）沥干，用干净布轻压挤出水分。"),
      st("🤲", "Crumble the tofu with your hands into small, rough pieces about the size of a pea.", "Hancurkan tauhu dengan tangan menjadi kepingan kecil sebesar kacang pis.", "用手把豆腐捏碎成豌豆大小的碎块。"),
      st("🔪", "Chop ¼ onion and 1 clove of garlic finely. Wash a handful of spinach.", "Cincang halus ¼ biji bawang besar dan 1 ulas bawang putih. Basuh segenggam bayam.", "¼ 个洋葱和 1 瓣蒜切碎，一把菠菜洗净。"),
      st("🔥", "Heat 1 tsp oil on medium heat. Fry the onion and garlic for 1 minute until fragrant and soft. Don't let the garlic turn brown.", "Panaskan 1 sudu kecil minyak, api sederhana. Tumis bawang dan bawang putih 1 minit sehingga wangi dan lembut. Jangan biar bawang putih jadi perang.", "中火热 1 茶匙油，炒洋葱和蒜 1 分钟至香软，别让蒜变焦。"),
      st("🟡", "Add the tofu, ¼ tsp turmeric and ½ tsp salt. Stir so the tofu turns evenly yellow.", "Masukkan tauhu, ¼ sudu kecil serbuk kunyit dan ½ sudu kecil garam. Kacau sehingga tauhu kuning sekata.", "加入豆腐、¼ 茶匙黄姜粉和 ½ 茶匙盐，翻炒到豆腐均匀变黄。"),
      st("⏱️", "Cook 4 minutes, stirring now and then, until the tofu is hot and slightly dry.", "Masak 4 minit, kacau sekali-sekala, sehingga tauhu panas dan sedikit kering.", "炒 4 分钟，偶尔翻动，直到豆腐热透、稍微收干。"),
      st("🥬", "Add the spinach and stir 1 minute until it wilts. Taste and add salt if needed.", "Masukkan bayam dan kacau 1 minit sehingga layu. Rasa dan tambah garam jika perlu.", "放入菠菜翻炒 1 分钟至变软，尝一下，不够咸再加盐。"),
    ],
  },
  // ---------- lunch ----------
  {
    slot: "lunch", emoji: "🍛", minutes: 20,
    cuisine: "chinese",
    name: { en: "Chicken fried rice", ms: "Nasi goreng ayam", zh: "鸡肉炒饭" },
    ingredients: ["rice", "chicken", "egg", "carrot", "garlic"],
    season: ["soy sauce", "salt", "white pepper", "cooking oil"],
    nutrition: n(620, 35, 70, 21, 2.5, 3, 2.8),
    steps: [
      st("🍚", "Use 1 bowl of cooked rice, best from yesterday. Break up any lumps with your fingers.", "Guna 1 mangkuk nasi yang sudah dimasak, paling baik nasi semalam. Leraikan ketulan dengan jari.", "准备 1 碗熟米饭，隔夜饭最好，用手把结块抓散。"),
      st("🔪", "Cut 100 g chicken into small cubes. Dice ½ carrot. Chop 2 cloves of garlic.", "Potong 100 g ayam kiub kecil. Potong dadu ½ batang lobak merah. Cincang 2 ulas bawang putih.", "100 克鸡肉切小丁，½ 根胡萝卜切丁，2 瓣蒜切末。"),
      st("🔥", "Heat 1 tbsp oil in a wok on high heat until it shimmers.", "Panaskan 1 sudu besar minyak dalam kuali, api besar, sehingga minyak berkilat.", "炒锅大火烧热 1 汤匙油，油面微微晃动。"),
      st("🍗", "Fry the garlic for 10 seconds, then add the chicken. Stir-fry 4 minutes until no pink is left inside.", "Tumis bawang putih 10 saat, kemudian masukkan ayam. Goreng 4 minit sehingga tiada lagi warna merah jambu di dalam.", "蒜末炒 10 秒，下鸡肉翻炒 4 分钟，切开里面不再粉红。"),
      st("🥕", "Add the carrot and stir 2 minutes until slightly soft.", "Masukkan lobak merah dan kacau 2 minit sehingga sedikit lembut.", "加入胡萝卜翻炒 2 分钟至稍软。"),
      st("🥚", "Push everything to one side. Crack 1 egg into the empty side and scramble until almost set.", "Tolak semua ke tepi. Pecahkan 1 biji telur di ruang kosong dan kacau sehingga hampir masak.", "把料推到一边，在空位打入 1 个鸡蛋，炒到快凝固。"),
      st("🍚", "Add the rice, 1 tbsp soy sauce, ½ tsp salt and a pinch of white pepper. Stir-fry 3 minutes until every grain is coated and hot.", "Masukkan nasi, 1 sudu besar kicap, ½ sudu kecil garam dan secubit lada putih. Goreng 3 minit sehingga setiap butir nasi bersalut dan panas.", "加入米饭、1 汤匙酱油、½ 茶匙盐和少许白胡椒，翻炒 3 分钟，每粒饭都裹上酱汁、热透。"),
      st("✨", "Taste. Add a little more soy sauce if it's bland. Serve hot.", "Rasa. Tambah sedikit kicap jika tawar. Hidang panas-panas.", "尝一下，太淡就再加点酱油，趁热吃。"),
    ],
  },
  {
    slot: "lunch", emoji: "🍅", minutes: 15,
    cuisine: "chinese",
    name: { en: "Tomato egg with rice", ms: "Telur masak tomato dengan nasi", zh: "番茄炒蛋盖饭" },
    ingredients: ["tomato", "egg", "rice", "spring onion"],
    season: ["salt", "sugar", "cooking oil"],
    nutrition: n(520, 17, 64, 22, 2.5, 10, 1.3),
    steps: [
      st("🍅", "Cut 2 tomatoes into 8 wedges each. Chop 1 stalk of spring onion.", "Potong 2 biji tomato kepada 8 bahagian setiap satu. Hiris 1 batang daun bawang.", "2 个番茄各切 8 瓣，1 根葱切葱花。"),
      st("🥚", "Beat 2 eggs with a pinch of salt.", "Pukul 2 biji telur dengan secubit garam.", "2 个鸡蛋加一小撮盐打散。"),
      st("🔥", "Heat 1 tbsp oil on medium-high heat. Pour in the eggs, wait 5 seconds, then push gently.", "Panaskan 1 sudu besar minyak, api sederhana besar. Tuang telur, tunggu 5 saat, kemudian tolak perlahan.", "中大火热 1 汤匙油，倒入蛋液，等 5 秒再轻轻推动。"),
      st("⏱️", "Take the eggs out when they are 80% set and still shiny. They finish cooking later.", "Angkat telur bila 80% masak dan masih berkilat. Ia akan masak sepenuhnya kemudian.", "鸡蛋八成熟、表面还亮亮的就盛出，后面会再熟。"),
      st("🍅", "In the same pan, cook the tomatoes 3 minutes, pressing them with the spatula until juicy.", "Dalam kuali yang sama, masak tomato 3 minit sambil tekan dengan sudip sehingga berjus.", "同一个锅炒番茄 3 分钟，用锅铲压出汁。"),
      st("🧂", "Add 1 tsp sugar, ½ tsp salt and 2 tbsp water. Simmer 1 minute until saucy.", "Tambah 1 sudu kecil gula, ½ sudu kecil garam dan 2 sudu besar air. Reneh 1 minit sehingga berkuah.", "加 1 茶匙糖、½ 茶匙盐和 2 汤匙水，小火煮 1 分钟成酱汁。"),
      st("🍚", "Return the eggs, fold gently 2 or 3 times, sprinkle spring onion and spoon over a bowl of rice.", "Masukkan semula telur, gaul perlahan 2 atau 3 kali, tabur daun bawang dan tuang atas semangkuk nasi.", "鸡蛋回锅轻轻翻 2、3 下，撒葱花，浇在一碗米饭上。"),
    ],
  },
  {
    slot: "lunch", emoji: "🍜", minutes: 20,
    cuisine: "malaysian",
    name: { en: "Vegetable bihun", ms: "Bihun goreng sayur", zh: "什锦炒米粉" },
    ingredients: ["rice vermicelli", "cabbage", "carrot", "bean sprouts", "garlic"],
    season: ["salt", "white pepper", "cooking oil"],
    nutrition: n(440, 7, 78, 12, 5, 6, 1.5),
    steps: [
      st("💧", "Soak 1 bundle of bihun (about 80 g) in warm tap water for 10 minutes until soft and bendy. Drain well.", "Rendam 1 ikat bihun (kira-kira 80 g) dalam air suam 10 minit sehingga lembut dan mudah dibengkokkan. Toskan.", "1 把米粉（约 80 克）用温水泡 10 分钟至变软能弯曲，沥干。"),
      st("🔪", "Slice 2 cabbage leaves and ½ carrot into thin strips. Chop 2 cloves of garlic. Rinse a handful of bean sprouts.", "Hiris nipis 2 helai kubis dan ½ batang lobak merah. Cincang 2 ulas bawang putih. Bilas segenggam taugeh.", "2 片包菜和 ½ 根胡萝卜切丝，2 瓣蒜切末，一把豆芽洗净。"),
      st("🔥", "Heat 1 tbsp oil on high heat. Fry the garlic 10 seconds until fragrant.", "Panaskan 1 sudu besar minyak, api besar. Tumis bawang putih 10 saat sehingga wangi.", "大火热 1 汤匙油，蒜末爆香 10 秒。"),
      st("🥕", "Add the carrot and cabbage. Stir-fry 2 minutes until the cabbage turns bright and slightly soft.", "Masukkan lobak merah dan kubis. Goreng 2 minit sehingga kubis berwarna cerah dan sedikit lembut.", "加入胡萝卜和包菜炒 2 分钟，包菜变亮、稍软。"),
      st("🍜", "Add the bihun and 3 tbsp water. Toss with chopsticks or tongs so it doesn't clump.", "Masukkan bihun dan 3 sudu besar air. Gaul dengan penyepit supaya tidak bergumpal.", "放入米粉和 3 汤匙水，用筷子或夹子挑散，避免结团。"),
      st("🧂", "Season with ½ tsp salt and a pinch of white pepper. Toss 2 minutes until the water is absorbed.", "Perasakan dengan ½ sudu kecil garam dan secubit lada putih. Gaul 2 minit sehingga air diserap.", "加 ½ 茶匙盐和少许白胡椒，翻炒 2 分钟至水分吸干。"),
      st("🌱", "Add the bean sprouts last and toss 30 seconds so they stay crunchy.", "Masukkan taugeh paling akhir dan gaul 30 saat supaya kekal rangup.", "最后放豆芽，翻炒 30 秒，保持爽脆。"),
    ],
  },
  // ---------- dinner ----------
  {
    slot: "dinner", emoji: "🍗", minutes: 25,
    cuisine: "chinese",
    name: { en: "Ginger chicken with choy sum", ms: "Ayam halia dengan sawi", zh: "姜丝鸡配菜心" },
    ingredients: ["chicken", "ginger", "garlic", "choy sum", "rice"],
    season: ["soy sauce", "salt", "cooking oil"],
    nutrition: n(530, 38, 55, 16, 2.5, 2, 2.6),
    steps: [
      st("🔪", "Slice 150 g chicken into bite-size pieces. Cut a thumb of ginger into thin strips and slice 2 cloves of garlic.", "Potong 150 g ayam sebesar suapan. Hiris halus seibu jari halia dan hiris 2 ulas bawang putih.", "150 克鸡肉切一口大小，拇指大的姜切细丝，2 瓣蒜切片。"),
      st("🥣", "Mix the chicken with 1 tbsp soy sauce and leave 5 minutes.", "Gaul ayam dengan 1 sudu besar kicap dan biar 5 minit.", "鸡肉加 1 汤匙酱油抓匀，腌 5 分钟。"),
      st("🔥", "Heat 1 tbsp oil on medium heat. Fry the ginger and garlic 1 minute until fragrant and the ginger edges curl.", "Panaskan 1 sudu besar minyak, api sederhana. Tumis halia dan bawang putih 1 minit sehingga wangi dan tepi halia melengkung.", "中火热 1 汤匙油，姜丝和蒜片炒 1 分钟，香味出来、姜丝边缘卷起。"),
      st("🍗", "Turn to high heat. Add the chicken and spread it out. Leave 1 minute to brown, then stir-fry 3 minutes.", "Besarkan api. Masukkan ayam dan ratakan. Biar 1 minit sehingga perang, kemudian goreng 3 minit.", "转大火，放入鸡肉铺开，先别动 1 分钟让它上色，再翻炒 3 分钟。"),
      st("💧", "Add ¼ cup water and a pinch of salt. Cover and cook 5 minutes on low until the chicken is cooked through.", "Tambah ¼ cawan air dan secubit garam. Tutup dan masak 5 minit dengan api kecil sehingga ayam masak sepenuhnya.", "加 ¼ 杯水和一小撮盐，盖上锅盖小火煮 5 分钟至鸡肉熟透。"),
      st("🥬", "Meanwhile, boil water with a pinch of salt and a few drops of oil. Blanch 1 bunch of choy sum for 1 minute until bright green. Drain.", "Sementara itu, didihkan air dengan secubit garam dan beberapa titik minyak. Celur 1 ikat sawi 1 minit sehingga hijau terang. Toskan.", "同时烧一锅水，加一小撮盐和几滴油，菜心烫 1 分钟至翠绿，捞起沥干。"),
      st("🍽️", "Plate the choy sum, spoon the chicken and sauce on top, and serve with a bowl of rice.", "Letak sawi di pinggan, sudukan ayam dan kuah di atasnya, hidang bersama semangkuk nasi.", "菜心装盘，鸡肉连汁淋在上面，配一碗米饭。"),
    ],
  },
  {
    slot: "dinner", emoji: "🐟", minutes: 20,
    cuisine: "chinese",
    name: { en: "Steamed ginger fish", ms: "Ikan kukus halia", zh: "姜葱蒸鱼" },
    ingredients: ["fish", "ginger", "spring onion", "rice"],
    season: ["soy sauce", "salt", "cooking oil"],
    nutrition: n(430, 32, 53, 9, 1, 1, 2.4),
    steps: [
      st("🐟", "Rinse 1 fish fillet (about 150 g) and pat dry with kitchen paper. Put it on a heatproof plate.", "Bilas 1 fillet ikan (kira-kira 150 g) dan keringkan dengan tisu dapur. Letak atas pinggan tahan panas.", "1 块鱼片（约 150 克）冲洗后用厨房纸擦干，放在耐热盘上。"),
      st("🫚", "Cut a thumb of ginger into thin strips. Scatter half under and half on top of the fish. Sprinkle ¼ tsp salt.", "Hiris halus seibu jari halia. Taburkan separuh di bawah dan separuh di atas ikan. Tabur ¼ sudu kecil garam.", "拇指大的姜切丝，一半垫在鱼下，一半铺在鱼上，撒 ¼ 茶匙盐。"),
      st("♨️", "Bring water to a boil in a pot or wok with a rack. Steam the fish, covered, on high heat for 8 to 10 minutes.", "Didihkan air dalam periuk atau kuali berpengukus. Kukus ikan bertutup dengan api besar 8 hingga 10 minit.", "锅里放蒸架，水烧开后放鱼，盖上锅盖大火蒸 8 到 10 分钟。"),
      st("👀", "It's done when the flesh turns white all the way through and flakes easily with a fork.", "Ia masak bila isi ikan putih sepenuhnya dan mudah dileraikan dengan garpu.", "鱼肉完全变白、用叉子轻轻一拨就散开就熟了。"),
      st("🌿", "Pour away the fishy water on the plate. Top with chopped spring onion and 1 tbsp soy sauce.", "Buang air hanyir di pinggan. Tabur daun bawang dan tuang 1 sudu besar kicap.", "倒掉盘里的腥水，撒上葱花，淋 1 汤匙酱油。"),
      st("🔥", "Heat 1 tbsp oil until smoking and pour it over the spring onion. It should sizzle! Serve with rice.", "Panaskan 1 sudu besar minyak sehingga berasap dan tuang atas daun bawang. Ia akan berdesir! Hidang dengan nasi.", "1 汤匙油烧到冒烟，浇在葱花上，会滋滋响！配饭吃。"),
    ],
  },
  {
    slot: "dinner", emoji: "🥦", minutes: 15,
    cuisine: "chinese",
    name: { en: "Tofu and broccoli stir-fry", ms: "Tauhu goreng brokoli", zh: "西兰花炒豆腐" },
    ingredients: ["tofu", "broccoli", "carrot", "garlic", "rice"],
    season: ["salt", "black pepper", "cooking oil"],
    nutrition: n(560, 26, 68, 20, 6, 4, 1.6),
    steps: [
      st("🔪", "Cut ½ block of firm tofu into 2 cm cubes and pat dry. Cut ½ head of broccoli into small florets and slice ½ carrot. Chop 2 cloves of garlic.", "Potong ½ keping tauhu keras kiub 2 cm dan keringkan. Potong ½ kuntum brokoli kecil-kecil dan hiris ½ batang lobak merah. Cincang 2 ulas bawang putih.", "½ 块老豆腐切 2 厘米方块并擦干，½ 颗西兰花切小朵，½ 根胡萝卜切片，2 瓣蒜切末。"),
      st("🍳", "Heat 1 tbsp oil on medium-high heat. Lay the tofu in one layer and fry 2 minutes per side until golden. Set aside.", "Panaskan 1 sudu besar minyak, api sederhana besar. Susun tauhu satu lapisan dan goreng 2 minit setiap belah sehingga keemasan. Ketepikan.", "中大火热 1 汤匙油，豆腐平铺一层，每面煎 2 分钟至金黄，盛出。"),
      st("🔥", "In the same pan, fry the garlic 10 seconds, then add the broccoli and carrot.", "Dalam kuali yang sama, tumis bawang putih 10 saat, kemudian masukkan brokoli dan lobak merah.", "同一个锅爆香蒜末 10 秒，加入西兰花和胡萝卜。"),
      st("💧", "Add 3 tbsp water and cover for 2 minutes. The steam cooks the broccoli until bright green and just tender.", "Tambah 3 sudu besar air dan tutup 2 minit. Wap akan memasak brokoli sehingga hijau terang dan baru lembut.", "加 3 汤匙水盖上锅盖 2 分钟，用蒸汽把西兰花焖到翠绿、刚好变软。"),
      st("🧂", "Return the tofu. Add ½ tsp salt and a pinch of black pepper. Toss gently 1 minute so the tofu doesn't break.", "Masukkan semula tauhu. Tambah ½ sudu kecil garam dan secubit lada hitam. Gaul perlahan 1 minit supaya tauhu tidak hancur.", "豆腐回锅，加 ½ 茶匙盐和少许黑胡椒，轻轻翻炒 1 分钟，别把豆腐弄碎。"),
      st("🍚", "Serve with a bowl of rice.", "Hidang bersama semangkuk nasi.", "配一碗米饭吃。"),
    ],
  },
  {
    slot: "dinner", emoji: "🍛", minutes: 30,
    cuisine: "indian",
    name: { en: "Potato tomato curry", ms: "Kari kentang tomato", zh: "番茄土豆咖喱" },
    ingredients: ["potato", "tomato", "onion", "coconut milk", "rice"],
    season: ["curry powder", "salt", "cooking oil"],
    nutrition: n(690, 11, 98, 28, 8, 8, 1.6),
    steps: [
      st("🔪", "Peel 1 potato and cut into 2 cm cubes. Cut 1 tomato into chunks. Slice ½ onion.", "Kupas 1 biji kentang dan potong kiub 2 cm. Potong 1 biji tomato kasar. Hiris ½ biji bawang besar.", "1 个土豆去皮切 2 厘米块，1 个番茄切块，½ 个洋葱切丝。"),
      st("🥄", "Mix 2 tbsp curry powder with 3 tbsp water into a paste. This stops it from burning.", "Bancuh 2 sudu besar serbuk kari dengan 3 sudu besar air menjadi pes. Ini supaya ia tidak hangit.", "2 汤匙咖喱粉加 3 汤匙水调成糊，这样不容易炒焦。"),
      st("🔥", "Heat 1 tbsp oil on medium heat. Fry the onion 2 minutes until soft, then add the curry paste and stir 1 minute until the oil turns red and smells fragrant.", "Panaskan 1 sudu besar minyak, api sederhana. Tumis bawang 2 minit sehingga lembut, kemudian masukkan pes kari dan kacau 1 minit sehingga minyak naik merah dan wangi.", "中火热 1 汤匙油，洋葱炒 2 分钟至软，加入咖喱糊炒 1 分钟，炒到出红油、很香。"),
      st("🥔", "Add the potato, tomato and 1 cup (250 ml) water. Bring to a boil.", "Masukkan kentang, tomato dan 1 cawan (250 ml) air. Biar mendidih.", "加入土豆、番茄和 1 杯（250 毫升）水，煮开。"),
      st("⏱️", "Turn to low, cover and simmer 15 minutes. Stir halfway so nothing sticks. A fork should slide into the potato easily.", "Kecilkan api, tutup dan reneh 15 minit. Kacau di pertengahan supaya tidak melekat. Garpu sepatutnya mudah masuk ke dalam kentang.", "转小火盖上锅盖煮 15 分钟，中途搅一下防粘锅。叉子能轻松插进土豆就好了。"),
      st("🥥", "Stir in ½ cup coconut milk and 1 tsp salt. Simmer 2 more minutes without boiling hard, so the santan doesn't split.", "Masukkan ½ cawan santan dan 1 sudu kecil garam. Reneh 2 minit lagi tanpa mendidih kuat supaya santan tidak pecah minyak.", "加入 ½ 杯椰浆和 1 茶匙盐，再小火煮 2 分钟，别大滚，免得椰浆油水分离。"),
      st("🍚", "Taste, adjust the salt, and serve over rice.", "Rasa, tambah garam jika perlu, dan hidang atas nasi.", "尝味道，调整咸淡，浇在米饭上。"),
    ],
  },
  // ---------- more cuisines (vegan breakfast, Italian, Western) ----------
  {
    slot: "breakfast", emoji: "🥣", minutes: 10, cuisine: "western",
    name: { en: "Banana oat porridge", ms: "Bubur oat pisang", zh: "香蕉燕麦粥（纯素）" },
    ingredients: ["oats", "banana"],
    season: ["cinnamon", "salt"],
    nutrition: n(260, 6, 52, 3.5, 6, 15, 0.3),
    steps: [
      st("💧", "Pour 1 cup (250 ml) of water into a small pot and add a tiny pinch of salt.", "Tuang 1 cawan (250 ml) air ke dalam periuk kecil dan tambah secubit kecil garam.", "1 杯（250 毫升）水倒进小锅，加一点点盐。"),
      st("🔥", "Bring to a boil on medium-high heat, about 2 minutes.", "Didihkan dengan api sederhana besar, kira-kira 2 minit.", "中大火煮开，约 2 分钟。"),
      st("🥣", "Stir in ½ cup (40 g) of rolled oats and turn to low heat.", "Masukkan ½ cawan (40 g) oat dan kacau, kemudian kecilkan api.", "加入 ½ 杯（40 克）燕麦片搅匀，转小火。"),
      st("🍌", "Mash half a banana with a fork and stir it in. It makes the porridge sweet without sugar.", "Lenyek separuh biji pisang dengan garpu dan kacau masuk. Ia memaniskan bubur tanpa gula.", "半根香蕉用叉子压成泥拌进去，不加糖也会甜。"),
      st("⏱️", "Cook 3 to 4 minutes, stirring every 30 seconds, until thick and creamy.", "Masak 3 hingga 4 minit, kacau setiap 30 saat, sehingga pekat dan berkrim.", "煮 3 到 4 分钟，每 30 秒搅一下，直到浓稠顺滑。"),
      st("✨", "Pour into a bowl, slice the other half banana on top and add a pinch of cinnamon.", "Tuang ke dalam mangkuk, hiris separuh lagi pisang di atas dan tabur secubit kayu manis.", "盛进碗里，另外半根香蕉切片铺上，撒一点肉桂粉。"),
    ],
  },
  {
    slot: "lunch", emoji: "🍝", minutes: 20, cuisine: "italian",
    name: { en: "Garlic spaghetti with spinach (aglio olio)", ms: "Spageti bawang putih dengan bayam (aglio olio)", zh: "蒜香菠菜意大利面" },
    ingredients: ["pasta", "garlic", "spinach", "chilli"],
    season: ["salt", "black pepper", "cooking oil"],
    nutrition: n(520, 12, 62, 24, 4.5, 3, 1.2),
    steps: [
      st("💧", "Boil 1.5 litres of water in a big pot with 1 tbsp salt. It should taste a little salty, like the sea.", "Didihkan 1.5 liter air dalam periuk besar dengan 1 sudu besar garam. Ia patut rasa sedikit masin.", "大锅里烧 1.5 升水，加 1 汤匙盐，水要有一点咸味。"),
      st("🍝", "Add 100 g spaghetti and cook 1 minute less than the packet says (usually 8 to 9 minutes), stirring now and then so it doesn't stick.", "Masukkan 100 g spageti dan masak 1 minit kurang daripada arahan paket (biasanya 8 hingga 9 minit), kacau sekali-sekala supaya tidak melekat.", "放入 100 克意大利面，煮的时间比包装说明少 1 分钟（一般 8 到 9 分钟），偶尔搅一下防粘。"),
      st("🔪", "Meanwhile slice 4 cloves of garlic thinly, cut 1 chilli into rings and wash a handful of spinach (50 g).", "Sementara itu, hiris nipis 4 ulas bawang putih, potong 1 biji cili bulat-bulat dan basuh segenggam bayam (50 g).", "同时把 4 瓣蒜切薄片，1 个辣椒切圈，洗一把菠菜（50 克）。"),
      st("🔥", "In a pan on LOW heat, warm 3 tbsp oil with the garlic and chilli for 2 to 3 minutes until the garlic is pale gold. Brown garlic tastes bitter, so don't rush.", "Dalam kuali dengan api KECIL, panaskan 3 sudu besar minyak bersama bawang putih dan cili 2 hingga 3 minit sehingga bawang putih keemasan cair. Bawang putih yang perang rasa pahit, jadi jangan tergesa.", "平底锅开小火，3 汤匙油和蒜片、辣椒一起慢慢加热 2 到 3 分钟，蒜片变浅金色即可。蒜炒焦会苦，别急。"),
      st("🥄", "Before draining, save ½ cup of the pasta water. Then drain the spaghetti.", "Sebelum menoskan, simpan ½ cawan air rebusan pasta. Kemudian toskan spageti.", "沥水前先舀出 ½ 杯煮面水留着，再把面捞出沥干。"),
      st("🥬", "Put the spaghetti, spinach and 3 tbsp pasta water into the pan. Toss on medium heat for 1 minute until glossy and the spinach wilts.", "Masukkan spageti, bayam dan 3 sudu besar air pasta ke dalam kuali. Gaul dengan api sederhana 1 minit sehingga berkilat dan bayam layu.", "把面、菠菜和 3 汤匙煮面水放进锅里，中火翻拌 1 分钟，面条油亮、菠菜变软。"),
      st("🧂", "Taste, add a pinch of salt and black pepper if needed, and eat straight away.", "Rasa, tambah secubit garam dan lada hitam jika perlu, dan makan segera.", "尝一下，需要的话加一点盐和黑胡椒，马上吃。"),
    ],
  },
  {
    slot: "dinner", emoji: "🍗", minutes: 30, cuisine: "western",
    name: { en: "Pan-fried chicken with mashed potato", ms: "Ayam goreng kuali dengan kentang lenyek", zh: "香煎鸡肉配土豆泥" },
    ingredients: ["chicken", "potato", "broccoli", "garlic"],
    season: ["salt", "black pepper", "cooking oil"],
    nutrition: n(560, 44, 40, 24, 6, 3, 1.6),
    steps: [
      st("🥔", "Peel 1 large potato, cut into 3 cm cubes and boil in salted water for 12 to 15 minutes, until a fork slides in easily.", "Kupas 1 biji kentang besar, potong kiub 3 cm dan rebus dalam air bergaram 12 hingga 15 minit, sehingga garpu mudah masuk.", "1 个大土豆去皮切 3 厘米块，放盐水里煮 12 到 15 分钟，叉子能轻松插进去。"),
      st("🔪", "Meanwhile pat 150 g chicken dry with kitchen paper and season both sides with ½ tsp salt and black pepper.", "Sementara itu, keringkan 150 g ayam dengan tisu dapur dan perasakan kedua-dua belah dengan ½ sudu kecil garam dan lada hitam.", "同时把 150 克鸡肉用厨房纸擦干，两面抹 ½ 茶匙盐和黑胡椒。"),
      st("🔥", "Heat 1 tbsp oil in a pan on medium-high. Lay the chicken in and DON'T move it for 5 minutes, until the bottom is deep golden.", "Panaskan 1 sudu besar minyak dalam kuali, api sederhana besar. Letak ayam dan JANGAN alihkan selama 5 minit, sehingga bahagian bawah keemasan.", "平底锅中大火热 1 汤匙油，放入鸡肉，5 分钟内别动它，底面煎到金黄。"),
      st("⏱️", "Flip, turn to medium and cook 5 to 6 minutes more. Cut the thickest part: no pink and clear juices means it's done. Rest it 3 minutes.", "Terbalikkan, perlahankan ke api sederhana dan masak 5 hingga 6 minit lagi. Potong bahagian paling tebal: tiada warna merah jambu dan jus jernih bermakna sudah masak. Biar 3 minit.", "翻面转中火再煎 5 到 6 分钟。切开最厚的地方，不粉红、汁是清的就熟了，静置 3 分钟。"),
      st("🥦", "In the same pan, fry 1 chopped garlic clove and a handful of broccoli with 3 tbsp water, covered, for 3 minutes.", "Dalam kuali yang sama, goreng 1 ulas bawang putih cincang dan segenggam brokoli dengan 3 sudu besar air, bertutup, selama 3 minit.", "用同一个锅，炒 1 瓣蒜末和一把西兰花，加 3 汤匙水盖上焖 3 分钟。"),
      st("🥄", "Drain the potato, keep 3 tbsp of its water, and mash with 1 tbsp oil, the potato water, salt and pepper until smooth.", "Toskan kentang, simpan 3 sudu besar airnya, dan lenyek bersama 1 sudu besar minyak, air kentang, garam dan lada sehingga licin.", "土豆沥干，留 3 汤匙煮土豆的水，加 1 汤匙油、这些水、盐和胡椒压成顺滑的泥。"),
      st("🍽️", "Slice the chicken and serve with the mash and broccoli.", "Hiris ayam dan hidang bersama kentang lenyek dan brokoli.", "鸡肉切片，配土豆泥和西兰花上桌。"),
    ],
  },
];

const WHY: Record<Lang, { expiring: string; uses: string; simple: string }> = {
  en: { expiring: "Uses your {item} before it goes bad", uses: "Uses {n} of your pantry items", simple: "Simple and healthy" },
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
    ...(d.nutrition ? { nutrition: d.nutrition } : {}),
  };
}

/**
 * Points for how well a dish fits: +1 per pantry item it uses, +2 more if that item expires within 2 days,
 * and -1 (instead of any points) for a main ingredient an earlier meal today already used.
 */
function score(d: Dish, have: Map<string, PantryItem>, today: string, usedToday: Set<string>, likes: string[] = [], mood?: Mood): number {
  let s = (likes.length && d.cuisine && likes.includes(d.cuisine) ? 1.5 : 0) + moodBonus(mood, d); // a favourite cuisine; the mood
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
  // Tie-break: fewer things to buy (a quarter point each, so using your food still matters most)
  const toBuy = [...d.ingredients, ...d.season].filter((k) => !have.has(k) && !STAPLES.has(k)).length;
  return s - toBuy / 4;
}

/** Best safe mock meal for each requested slot. A slot with no safe dish is left out. */
export function mockMeals(
  pantry: PantryItem[],
  profile: Pick<Profile, "allergies" | "diet" | "cuisines">,
  lang: Lang,
  slots: Slot[] = ["breakfast", "lunch", "dinner"],
  today: string = todayISO(),
  mood?: Mood,
): Meal[] {
  const have = pantryMap(pantry, today);
  const usedToday = new Set<string>();
  return slots.flatMap((slot) => {
    // Fixed recipes, plus one dish built from whatever is in your pantry
    const own = buildPantryDish(slot, pantry, profile, usedToday, today);
    // On a tie the hand-written recipe wins (steamed ginger fish beats "stir-fried fish");
    // the pantry dish wins when it uses MORE of what you have.
    const options = [...DISHES.filter((d) => d.slot === slot), ...(own ? [own] : [])].filter(
      (d) => !whyUnsafe(englishMeal(d), profile),
    );
    if (options.length === 0) return [];
    const likes = profile.cuisines ?? [];
    const best = options.reduce((a, b) => (score(b, have, today, usedToday, likes, mood) > score(a, have, today, usedToday, likes, mood) ? b : a));
    best.ingredients.forEach((k) => usedToday.add(k));
    return [toMeal(best, pantry, lang, today)];
  });
}

/** A whole MealPlan from the mock dishes. */
export function mockPlan(pantry: PantryItem[], profile: Profile, lang: Lang, today: string = todayISO(), mood?: Mood): MealPlan {
  return { date: today, meals: mockMeals(pantry, profile, lang, undefined, today, mood), removed: [], source: "mock" };
}

/**
 * 🎲 / ➕: one more dish for a slot that isn't already on screen.
 * `exclude` = names already shown (any language). `avoid` = ingredient keys those dishes use,
 * so the next pantry dish picks a different protein or vegetable.
 * When every option has been shown, it starts again from the best one that isn't the last shown.
 */
export function mockAlternative(
  slot: Slot,
  pantry: PantryItem[],
  profile: Pick<Profile, "allergies" | "diet" | "cuisines">,
  lang: Lang,
  exclude: string[] = [],
  avoid: string[] = [],
  today: string = todayISO(),
  mood?: Mood,
): Meal | null {
  const have = pantryMap(pantry, today);
  const used = new Set(avoid.map((a) => foodKey(a))); // names arrive in the screen language
  const shown = new Set(exclude.map((n) => n.trim().toLowerCase()));
  const isShown = (d: Dish) => [d.name.en, d.name.ms, d.name.zh].some((n) => shown.has(n.toLowerCase()));
  const own = buildPantryDish(slot, pantry, profile, used, today);
  const safe = [...(own ? [own] : []), ...DISHES.filter((d) => d.slot === slot)].filter(
    (d) => !whyUnsafe(englishMeal(d), profile),
  );
  if (safe.length === 0) return null;
  const ranked = safe
    .map((d, i) => ({ d, s: score(d, have, today, used, profile.cuisines ?? [], mood), i }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.d);
  const last = exclude[exclude.length - 1]?.trim().toLowerCase();
  const pick =
    ranked.find((d) => !isShown(d)) ??
    ranked.find((d) => ![d.name.en, d.name.ms, d.name.zh].some((n) => n.toLowerCase() === last)) ??
    ranked[0];
  return toMeal(pick, pantry, lang, today);
}

/**
 * 🌐 Translate a meal the backup planner made into another language, exactly (no AI needed).
 * Works for the fixed recipes and for dishes built from the pantry. Returns null for an AI-made meal.
 */
export function translateMockMeal(meal: Meal, pantry: PantryItem[], lang: Lang, today: string = todayISO()): Meal | null {
  const n = meal.name.trim().toLowerCase();
  const same = (d: Dish) => [d.name.en, d.name.ms, d.name.zh].some((x) => x.toLowerCase() === n);
  const fixed = DISHES.find((d) => d.slot === meal.slot && same(d));
  if (fixed) return toMeal(fixed, pantry, lang, today);
  // A pantry dish: rebuild it from its own ingredients only, which gives the same dish
  const keys = meal.ingredients.map((x) => foodKey(x));
  const only = keys.map((k, i) => ({ id: String(i), name: k, qty: "", addedOn: today, expiresOn: null }));
  const rebuilt = buildPantryDish(meal.slot, only, { allergies: [], diet: "none" }, new Set(), today);
  return rebuilt && same(rebuilt) ? toMeal(rebuilt, pantry, lang, today) : null;
}
