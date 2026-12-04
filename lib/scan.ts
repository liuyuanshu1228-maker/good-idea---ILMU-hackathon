// P1 (Member 3): 📸 photo of a fridge / grocery bag → pantry items with ESTIMATED expiry dates.
// Plain functions (no fetch here), so they're easy to test. The route is app/api/scan/route.ts.
import { addDays, daysLeft, todayISO } from "./expiry";
import { addToPantry } from "./foods";
import type { ChatMessage } from "./ilmu";
import { estimateExpiry } from "./shelfLife";
import type { Lang, PantryItem } from "./types";

/** "meat" is not enough: halal, allergies and translations need to know WHICH meat. */
export type VagueKind = "meat" | "vegetable" | "fruit";

/**
 * A scanned item. `guessed` = the date is an estimate (always true unless the AI read a printed date).
 * `vague` = the AI only said "meat" / "vegetable" / "fruit": the review screen asks the user which one.
 */
export type ScannedItem = PantryItem & { guessed: boolean; vague?: VagueKind };

const VAGUE: Record<VagueKind, string[]> = {
  meat: ["meat", "raw meat", "meats", "daging", "daging mentah", "肉", "生肉", "肉类"],
  vegetable: ["vegetable", "vegetables", "veg", "greens", "leafy greens", "sayur", "sayuran", "sayur-sayuran", "蔬菜", "青菜"],
  fruit: ["fruit", "fruits", "buah", "buah-buahan", "水果"],
};

/** What the user can pick from, as food keys (lib/foods.ts), so they translate and the allergy check knows them. */
export const VAGUE_CHOICES: Record<VagueKind, string[]> = {
  meat: ["chicken", "beef", "pork", "mutton", "fish"],
  vegetable: ["spinach", "cabbage", "lettuce", "choy sum", "broccoli", "kangkung"],
  fruit: ["apple", "orange", "banana", "mango", "papaya"],
};

/** "meat" → "meat"; "chicken" → null. */
export function vagueKind(name: string): VagueKind | null {
  const n = name.trim().toLowerCase();
  for (const k of Object.keys(VAGUE) as VagueKind[]) if (VAGUE[k].includes(n)) return k;
  return null;
}

export type ScanError = "no_key" | "bad_image" | "too_big" | "ai_failed" | "nothing_found";
export type ScanResult = { items: ScannedItem[]; source: "ilmu" | "none"; error?: ScanError };

const LANGUAGE_NAME: Record<Lang, string> = {
  en: "English",
  ms: "Bahasa Melayu (Malaysian Malay)",
  zh: "Simplified Chinese (简体中文)",
};

// ~4 MB of base64. The browser shrinks photos to ~1280 px first (≈200–500 KB), so only a broken client hits this.
export const MAX_IMAGE_CHARS = 4_000_000;
const DATA_URL = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

/** Is this a photo we're willing to send to the AI? */
export function checkImage(x: unknown): "ok" | "bad_image" | "too_big" {
  if (typeof x !== "string") return "bad_image";
  if (x.length > MAX_IMAGE_CHARS) return "too_big";
  return DATA_URL.test(x) ? "ok" : "bad_image";
}

export function buildScanMessages(image: string, lang: Lang, today: string = todayISO()): ChatMessage[] {
  const system = `You help a student in Malaysia keep track of the food in their kitchen.
You look at a photo of a fridge, a kitchen shelf, a table of groceries or a shopping bag, and list the FOOD you can see.

Rules:
1. Only list food and drinks you can actually see. Skip closed containers you can't see into, cleaning products and anything you're unsure about.
2. "name": the everyday grocery name in ${LANGUAGE_NAME[lang]}, lowercase, singular, no brand (e.g. "egg", "spinach", "chicken breast", "milk").
   Be specific. Never write just "meat", "vegetable", "fruit" or "fish": say WHICH one, judging by colour, shape and packaging
   (pale pink raw meat in a tray is usually "chicken"; dark red is "beef"; light pink with white fat layers is "pork";
   a leafy head of pale green leaves is "cabbage" or "lettuce"). This matters: the app checks halal and allergies by name.
   One entry per kind of food: 6 eggs is ONE entry with qty "6".
3. "qty": a NUMBER with an optional unit ("6", "2", "1 bunch", "500 g", "1 bottle"). Count what you can see; never
   write words like "several", "some" or "a few". If you really can't count it, use "".
4. "days_left": whole days from today (${today}) until it goes bad, kept the normal way (fridge for fresh food).
   Judge by how fresh it looks. If you can read a printed expiry date, put it in "expires_on" as YYYY-MM-DD instead.
5. "confidence": 0 to 1, how sure you are it's this food.
6. At most 30 items. Answer with JSON only, no markdown:
{"items":[{"name":"egg","qty":"6","days_left":14,"expires_on":null,"confidence":0.9}]}
If you see no food at all, answer {"items":[]}.`;
  return [
    { role: "system", content: system },
    {
      role: "user",
      content: [
        { type: "text", text: "What food is in this photo?" },
        { type: "image_url", image_url: { url: image, detail: "high" } },
      ],
    },
  ];
}

const str = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");

/**
 * Turn the AI's answer into pantry items. Drops unsure or broken entries and merges duplicates.
 * Date: a printed date the AI read > our shelf-life table (lib/shelfLife.ts) > the AI's days_left > no date.
 * The table comes before the AI because real tests showed the AI gives almost everything "7 days"
 * (carrots and spinach alike), which would hide what really needs cooking first.
 */
export function parseScan(raw: unknown, today: string = todayISO(), newId: () => string = () => crypto.randomUUID()): ScannedItem[] {
  const list = Array.isArray(raw) ? raw : typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>).items : null;
  if (!Array.isArray(list)) return [];
  let out: ScannedItem[] = [];
  for (const x of list.slice(0, 40)) {
    if (typeof x !== "object" || x === null) continue;
    const o = x as Record<string, unknown>;
    const name = str(o.name, 60).toLowerCase();
    if (!name) continue;
    const conf = Number(o.confidence);
    if (Number.isFinite(conf) && conf < 0.35) continue;

    let expiresOn: string | null = null;
    let guessed = true;
    const printed = str(o.expires_on, 10);
    const pd = /^\d{4}-\d{2}-\d{2}$/.test(printed) ? daysLeft(printed, today) : null;
    const dl = Number(o.days_left);
    if (pd !== null && pd >= -30 && pd <= 3650) {
      expiresOn = printed;
      guessed = false; // read from the label
    } else {
      expiresOn = estimateExpiry(name, today);
      if (expiresOn === null && o.days_left !== null && o.days_left !== "" && Number.isFinite(dl) && dl >= 0)
        expiresOn = addDays(today, Math.min(Math.round(dl), 365)); // a food our table doesn't know
    }
    // "several", "some", "一些": not an amount we can add up or show usefully, so leave it empty for the user
    const qty = /\d/.test(str(o.qty, 30)) ? str(o.qty, 30) : "";
    const vague = vagueKind(name);
    out = addToPantry(out, { id: newId(), name, qty, addedOn: today, expiresOn, guessed, ...(vague ? { vague } : {}) });
  }
  return out.slice(0, 30);
}
