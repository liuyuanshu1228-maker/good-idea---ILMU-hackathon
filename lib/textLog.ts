// P4 (Yuanshu): 🗣️ "say or type what I ate" → entries for the P2 meal log.
// Plain functions (no fetch here), so they're easy to test. The route is app/api/log-text/route.ts.
// Voice comes from the phone keyboard's own dictation: we only ever receive text.
import type { ChatMessage } from "./ilmu";
import { parseNutrition } from "./nutrition";
import type { Lang, Nutrition, Slot } from "./types";

export const MAX_TEXT = 200;
export const MAX_FOODS = 6;
const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];

/** One food or drink the user said they ate, before it is saved. */
export type SaidFood = { name: string; emoji: string; slot: Slot; nutrition?: Nutrition };
/** `error` on /api/log-text is only "empty". /api/log-photo adds the photo ones; then `items` is [] and the screen says "type it instead". */
export type LogTextError = "empty" | "bad_image" | "too_big" | "no_key" | "ai_failed" | "nothing_found";
export type LogTextResult = { items: SaidFood[]; source: "ilmu" | "mock"; error?: LogTextError };

const LANGUAGE_NAME: Record<Lang, string> = {
  en: "English",
  ms: "Bahasa Melayu (Malaysian Malay)",
  zh: "Simplified Chinese (简体中文)",
};

/** Text from the browser: a string, no control characters, at most 200 characters. */
export function cleanText(x: unknown): string {
  if (typeof x !== "string") return "";
  return x.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
}

/** Before 11:00 breakfast, before 16:00 lunch, otherwise dinner (snacks count with the nearest meal). */
export function slotForHour(hour: number): Slot {
  if (!Number.isFinite(hour)) return "lunch";
  return hour < 11 ? "breakfast" : hour < 16 ? "lunch" : "dinner";
}

export function buildLogTextMessages(text: string, lang: Lang, fallbackSlot: Slot): ChatMessage[] {
  const system = `You help a person in Malaysia keep a simple food diary.
They tell you in a few words what they ate or drank. Split it into separate foods and drinks.

Rules:
1. One entry per food or drink actually eaten. Ignore anything they say they did NOT eat.
2. "name": short everyday name in ${LANGUAGE_NAME[lang]}, keep Malaysian dish names as people say them ("nasi lemak", "teh tarik", "roti canai").
3. "emoji": one fitting emoji.
4. "slot": "breakfast", "lunch" or "dinner". Use the words they said ("for lunch", "tadi pagi", "晚饭"); a snack or drink goes to the nearest meal.
   If they don't say, use "${fallbackSlot}".
5. "nutrition": a realistic estimate for ONE usual Malaysian serving (or the amount they said): kcal, and grams of protein, carbs, fat, fibre, sugar, salt. Numbers only.
6. At most ${MAX_FOODS} entries. Answer with JSON only, no markdown:
{"items":[{"name":"nasi lemak","emoji":"🍛","slot":"lunch","nutrition":{"kcal":650,"protein":18,"carbs":80,"fat":28,"fibre":4,"sugar":6,"salt":2.5}}]}
If the text is not about food or drink at all, answer {"items":[]}.`;
  return [
    { role: "system", content: system },
    { role: "user", content: text },
  ];
}

/** Check the AI's answer. Broken entries are dropped; a missing or odd slot becomes `fallbackSlot`. */
export function parseLogText(raw: unknown, fallbackSlot: Slot): SaidFood[] {
  const list = Array.isArray(raw) ? raw : typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>).items : null;
  if (!Array.isArray(list)) return [];
  const out: SaidFood[] = [];
  for (const x of list) {
    if (out.length >= MAX_FOODS) break;
    if (typeof x !== "object" || x === null) continue;
    const o = x as Record<string, unknown>;
    const name = typeof o.name === "string" ? o.name.trim().slice(0, 60) : "";
    if (!name) continue;
    const emoji = typeof o.emoji === "string" && o.emoji.trim() ? [...o.emoji.trim()].slice(0, 2).join("") : "🍽️";
    const slot = SLOTS.includes(o.slot as Slot) ? (o.slot as Slot) : fallbackSlot;
    const nutrition = parseNutrition(o.nutrition);
    out.push({ name, emoji, slot, ...(nutrition ? { nutrition } : {}) });
  }
  return out;
}

/** When ILMU can't help: keep what they typed as one entry with no calorie estimate. */
export function fallbackFoods(text: string, fallbackSlot: Slot): SaidFood[] {
  const name = cleanText(text).slice(0, 60);
  return name ? [{ name, emoji: "🍽️", slot: fallbackSlot }] : [];
}

/**
 * 📸 A photo of a meal eaten out (restaurant, mamak, kopitiam, hawker stall). Same answer shape as the text log,
 * so `parseLogText` checks it. `note` is whatever they also typed ("dinner at the mamak", "shared with 2 friends").
 */
export function buildLogPhotoMessages(image: string, lang: Lang, fallbackSlot: Slot, note = ""): ChatMessage[] {
  const system = `You help a person in Malaysia keep a simple food diary.
They show you a photo of a meal they are eating or just ate, often at a restaurant, mamak, kopitiam or hawker stall.
List each separate dish, side and drink you can see on the table that belongs to this meal.

Rules:
1. One entry per dish or drink you can actually see. Don't guess things that are not in the photo.
2. "name": short everyday name in ${LANGUAGE_NAME[lang]}, keep Malaysian dish names as people say them ("nasi lemak", "char kuey teow", "teh tarik").
3. "emoji": one fitting emoji.
4. "slot": "breakfast", "lunch" or "dinner" if their note says it; otherwise "${fallbackSlot}".
5. "nutrition": a realistic estimate for the amount you see on the plate (restaurant portions, not home-cooked): kcal, and grams of protein, carbs, fat, fibre, sugar, salt. Numbers only.
6. If the note says the food was shared or how much they ate, use that amount.
7. At most ${MAX_FOODS} entries. Answer with JSON only, no markdown:
{"items":[{"name":"char kuey teow","emoji":"🍜","slot":"dinner","nutrition":{"kcal":740,"protein":23,"carbs":76,"fat":38,"fibre":3,"sugar":6,"salt":3.5}}]}
If there is no food or drink in the photo, answer {"items":[]}.`;
  const text = note ? `My note: ${note}` : "What did I eat?";
  return [
    { role: "system", content: system },
    { role: "user", content: [{ type: "text", text }, { type: "image_url", image_url: { url: image, detail: "low" } }] },
  ];
}
