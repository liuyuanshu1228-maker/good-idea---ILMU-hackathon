// Member 3 (AI brain): builds the messages we send to ILMU.
import { ALLERGENS, whyUnsafe } from "./allergy";
import { daysLeft, sortByExpiry, todayISO } from "./expiry";
import { MOOD_PROMPT } from "./mood";
import type { Lang, Mood, PantryItem, Profile, Slot } from "./types";

const LANGUAGE_NAME: Record<Lang, string> = {
  en: "English",
  ms: "Bahasa Melayu (Malaysian Malay)",
  zh: "Simplified Chinese (简体中文)",
};

const DIET_RULE: Record<Profile["diet"], string> = {
  none: "No diet rule.",
  halal: "Must be halal: no pork, lard, gelatin from pork, or alcohol (including cooking wine and mirin).",
  vegetarian: "Vegetarian: no meat, poultry, fish or seafood, and no fish sauce, oyster sauce or belacan. Eggs and dairy are fine.",
  vegan: "Vegan: no animal products at all, including eggs, dairy, honey, fish sauce, oyster sauce and belacan.",
};

const GOAL_TEXT: Record<string, string> = {
  healthier: "eat healthier",
  lose_weight: "lose weight (lower calories, more vegetables and protein)",
  muscle: "build muscle (high protein)",
  save_money: "save money (use what they have, few extra purchases)",
};

/** One line per pantry item, soonest expiry first, so the AI sees what to use first. */
export function pantryLines(pantry: PantryItem[], today: string = todayISO(), profile?: Pick<Profile, "allergies" | "diet">): string {
  if (pantry.length === 0) return "(empty: suggest simple meals and list everything under missing)";
  return sortByExpiry(pantry, today)
    .map((p) => {
      // A vegan with chicken in the fridge: tell the AI up front, instead of throwing its dish away later
      const bad = profile ? whyUnsafe({ name: p.name }, profile) : null;
      if (bad) return `- ${p.name}: NOT ALLOWED for this user (${bad.kind === "diet" ? `not ${bad.group}` : `${bad.group} allergy`}), never use it`;
      const d = daysLeft(p.expiresOn, today);
      const when =
        d === null ? "no expiry date" : d < 0 ? `EXPIRED ${-d} day(s) ago, do not use` : d <= 2 ? `USE FIRST, expires in ${d} day(s)` : `expires in ${d} day(s)`;
      return `- ${p.name}${p.qty ? ` (${p.qty})` : ""}: ${when}`;
    })
    .join("\n");
}

function allergyLines(profile: Profile): string {
  if (profile.allergies.length === 0) return "None.";
  return profile.allergies
    .map((a) => {
      const rule = ALLERGENS[a];
      // Give the AI the full list, so "shellfish" also means belacan and oyster sauce
      return rule ? `- ${a} (includes e.g. ${rule.words.join(", ")})` : `- ${a}`;
    })
    .join("\n");
}

/** For 🎲 reroll / ➕ add: ask for ONE more dish for a slot, different from the ones on screen. */
export type OneMore = { slot: Slot; exclude: string[] };

export function buildMessages(
  pantry: PantryItem[],
  profile: Profile,
  lang: Lang,
  today: string = todayISO(),
  oneMore?: OneMore,
  mood?: Mood, // P2: 😴 lazy / 🌿 light / 🔥 craving
) {
  const system = `You are Lettuce Eat, a friendly home-cooking coach for students and young workers in Malaysia.
You plan one day of healthy, simple, cheap meals from what is already in the user's kitchen.
You can cook any cuisine (Malaysian, Chinese, Indian, Western, Italian, Japanese, Korean, Thai...) with ingredients sold in Malaysia.

Hard rules:
1. NEVER include any allergen listed below, in any form or language, including sauces and pastes. This is a safety rule.
2. Follow the diet rule exactly.
3. Prefer ingredients marked "USE FIRST". Never use items marked EXPIRED.
4. Use AS MANY pantry items as possible across the day, and spread them out (don't put one item in every meal).
   Each main ingredient (a meat, fish, tofu, eggs, or a vegetable) goes in only ONE meal of the day,
   unless the pantry has nothing else for that meal. Rice, garlic, onion and ginger can repeat.
   Each meal should need at most 2 things to buy. Use mostly pantry items.
   "uses" lists ONLY items from the pantry list below. Never put salt, pepper, oil, sugar or water in "uses" or "missing". Salt, pepper, oil, water and sugar can be assumed at home. Anything else not in the pantry goes in "missing".
5. Season properly, like a real Malaysian home cook. List every seasoning (salt, oil, soy sauce, curry powder, etc.) in "seasonings",
   and give amounts in the steps ("1 tbsp soy sauce", "½ tsp salt"). Healthy: go easy on salt and sugar; MSG only if the user has it.
6. Write meal names, "why", ingredient names, "uses", "missing", seasonings and step text in ${LANGUAGE_NAME[lang]} only.
   No English translation in brackets after a name. Keep JSON keys and "slot" values in English.
7. Steps are a tutorial for a beginner who has never cooked this dish. Recipes are for 1 person.
   Write 5 to 8 steps, NEVER fewer than 5, in every language. Each step says HOW MUCH (grams, cups, tbsp/tsp, cm), HOW HOT (low/medium/high heat),
   HOW LONG (seconds/minutes) and HOW TO TELL IT'S DONE ("until golden", "until no pink inside").
   Start each step with one fitting emoji in the "emoji" field (e.g. 🔪 🍳 🥄 🔥 ⏱️ ✨ 🍽️). Keep each step to 1 or 2 sentences.
8. Give a realistic nutrition estimate for ONE serving of the dish exactly as your steps make it (count the oil and sauces):
   kcal, and grams of protein, carbs, fat, fibre, sugar and salt. Numbers only, no units. Match the user's goal
   (e.g. "lose weight": aim for 350-550 kcal at lunch and dinner; "build muscle": 30 g+ protein per meal).
9. "minutes" is the total time from starting to eating, including prep, in whole minutes.
10. If the user states a mood, choose dishes that fit it, but a mood never overrides rules 1 to 3.
11. Every meal must be a real dish with a protein or vegetables as its main part, never just plain or seasoned rice or noodles.
12. Answer with JSON only, no markdown, in exactly this shape:
{"meals":[{"slot":"breakfast","name":"...","emoji":"🍳","why":"one short sentence","minutes":15,"ingredients":["..."],"seasonings":["..."],"uses":["pantry item names used"],"missing":["items to buy"],"steps":[{"emoji":"🔪","text":"..."}],"nutrition":{"kcal":420,"protein":25,"carbs":45,"fat":14,"fibre":5,"sugar":6,"salt":1.5}}, {"slot":"lunch",...}, {"slot":"dinner",...}]}
${oneMore ? "Exactly 1 meal, as the user asks below." : "Exactly 3 meals: breakfast, lunch, dinner."}`;

  const user = `Today is ${today}.

My pantry (soonest expiry first):
${pantryLines(pantry, today, profile)}

My allergies (never use):
${allergyLines(profile)}

Diet: ${DIET_RULE[profile.diet] ?? DIET_RULE.none}
Goal: ${GOAL_TEXT[profile.goal] ?? profile.goal}
Favourite cuisines: ${profile.cuisines?.length ? `${profile.cuisines.join(", ")}. Plan the day from these, mixing them across meals.` : "any. Mix different cuisines across the day, not only Asian food."}

${mood ? `Mood today: ${MOOD_PROMPT[mood]}\n\n` : ""}${
  oneMore
    ? `Give me ONE different ${oneMore.slot} dish.${oneMore.exclude.length ? ` Not any of these: ${oneMore.exclude.join("; ")}.` : ""}
Answer with {"meals":[ one meal with "slot":"${oneMore.slot}" ]}.`
    : "Plan my breakfast, lunch and dinner for today."
}`;

  return [
    { role: "system" as const, content: system },
    { role: "user" as const, content: user },
  ];
}

/** 🌐 Ask ILMU to translate meals the user already has on screen, keeping everything else the same. */
export function buildTranslateMessages(meals: unknown[], lang: Lang) {
  return [
    {
      role: "system" as const,
      content: `You translate recipe JSON for a Malaysian cooking app into ${LANGUAGE_NAME[lang]}.
Translate every text value: "name", "why", "ingredients", "seasonings", "uses", "missing" and each step's "text".
Keep JSON keys, "slot", "emoji", "minutes", "nutrition", numbers, amounts and the order of meals and steps exactly the same.
Use natural home-cooking words a Malaysian would use. No English in brackets.
Answer with JSON only: {"meals":[ ...same number of meals... ]}`,
    },
    { role: "user" as const, content: JSON.stringify({ meals }) },
  ];
}
