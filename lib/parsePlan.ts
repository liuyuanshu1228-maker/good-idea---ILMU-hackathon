// Member 3 (AI brain): never trust the AI's JSON. Check every field and fix what we can.
import { parseNutrition } from "./nutrition";
import type { Meal, Slot, Step } from "./types";

const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];

function str(x: unknown, max = 200): string {
  return typeof x === "string" ? x.trim().slice(0, max) : "";
}

function strList(x: unknown, maxItems = 20): string[] {
  return Array.isArray(x) ? x.map((s) => str(s, 80)).filter(Boolean).slice(0, maxItems) : [];
}

/** A recipe that comes back with fewer steps than this gets re-cut (the prompt asks for 5 to 8). */
export const MIN_STEPS = 3;

/**
 * The AI sometimes puts the whole recipe in ONE step ("1. Heat oil. 2. Add garlic. ..."), most often in Malay.
 * Cutting that at 300 characters silently lost most of the recipe, so split it back into steps first.
 * Numbered parts win; otherwise split into sentences.
 */
export function splitSteps(text: string): string[] {
  const numbered = text.split(/(?:^|\s)\d{1,2}\s*[.)、]\s*/).map((p) => p.trim()).filter(Boolean);
  if (numbered.length >= MIN_STEPS) return numbered;
  const sentences = text.split(/(?<=[.!?。！？])\s*/).map((p) => p.trim()).filter((p) => p.length >= 8);
  return sentences.length >= MIN_STEPS ? sentences : [text.trim()];
}

function steps(x: unknown): Step[] {
  if (!Array.isArray(x)) return [];
  const list = x
    .map((s): Step | null => {
      if (typeof s === "string") return s.trim() ? { emoji: "👉", text: s.trim().slice(0, 2000) } : null;
      if (typeof s !== "object" || s === null) return null;
      const o = s as Record<string, unknown>;
      const text = str(o.text, 2000);
      return text ? { emoji: str(o.emoji, 8) || "👉", text } : null;
    })
    .filter((s): s is Step => s !== null);
  // Only a recipe that came back as 1 or 2 steps is re-cut; a normal one is left exactly as the AI wrote it
  const cut = list.length < MIN_STEPS ? list.flatMap((s) => splitSteps(s.text).map((text) => ({ emoji: s.emoji, text }))) : list;
  return cut.map((s) => ({ emoji: s.emoji, text: s.text.slice(0, 300) })).slice(0, 10);
}

/** Pull the JSON object out of a reply, even if the model wrapped it in ```json fences or added words. */
export function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("no JSON object in reply");
  return JSON.parse(text.slice(start, end + 1));
}

/**
 * Turn the AI's reply into valid meals. Drops anything broken.
 * Returns at most one meal per slot, in breakfast → lunch → dinner order.
 */
export function parseMeals(raw: unknown): Meal[] {
  const list = Array.isArray(raw) ? raw : typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>).meals : null;
  if (!Array.isArray(list)) return [];
  const bySlot = new Map<Slot, Meal>();
  list.forEach((m, i) => {
    if (typeof m !== "object" || m === null) return;
    const o = m as Record<string, unknown>;
    const slotRaw = str(o.slot).toLowerCase();
    const slot: Slot | undefined = SLOTS.includes(slotRaw as Slot) ? (slotRaw as Slot) : SLOTS[i];
    const name = str(o.name, 80);
    const st = steps(o.steps);
    if (!slot || !name || st.length === 0 || bySlot.has(slot)) return;
    const minutes = Number(o.minutes);
    const nutrition = parseNutrition(o.nutrition);
    bySlot.set(slot, {
      slot,
      name,
      emoji: str(o.emoji, 8) || "🍽️",
      why: str(o.why, 200),
      minutes: Number.isFinite(minutes) && minutes > 0 ? Math.min(Math.round(minutes), 240) : 20,
      ingredients: strList(o.ingredients),
      seasonings: strList(o.seasonings),
      uses: strList(o.uses),
      missing: strList(o.missing),
      steps: st,
      ...(nutrition ? { nutrition } : {}),
    });
  });
  return SLOTS.flatMap((s) => (bySlot.has(s) ? [bySlot.get(s)!] : []));
}
