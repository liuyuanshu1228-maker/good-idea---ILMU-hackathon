# Lettuce Eat 🥬📸

> **Snap your fridge, get healthy meals from what you already have, and stop throwing food away.**

*ILMUcode "Jom Bina" 2026 · Status: **P0 live (3 Dec), P1 code done (4 Dec)***

**🌐 Live app: https://lettuce-eat-eta.vercel.app**

### Status

| Tier | State | What works |
|---|---|---|
| **P0** | ✅ Done 3 Dec, live | Profile (allergies, diet, goal, favourite cuisines) → Pantry (expiry colours, EN/BM/中文 names) → **Plan my day** with ILMU AI: breakfast, lunch, dinner from your pantry, allergy filter in code, detailed emoji steps, 🎲 swap dish, ➕ add dish, shopping list, switch language without losing the plan. Backup planner (14 recipes + one built from your pantry) if ILMU is down. |
| **P1** | ✅ Code done 4 Dec (branch `p1`) | 📸 **Fridge scan** (photo → AI lists food + estimated expiry → user checks and fixes → saved; foods you're allergic to start unticked). 📊 **Nutrition** per dish (kcal, protein, carbs, fat, fibre, sugar, salt) + today's total with a salt warning. 🛒 **"Bought"** on the shopping list puts the item in the pantry with an estimated expiry (undo works). 👤 **Login + cloud sync** (Supabase, email link, optional). |
| P2 | Next | "I ate this" log, mood tabs, weekly dashboard |

**Run it yourself:** `npm install`, copy `.env.example` to `.env.local` and add `ILMU_API_KEY`, then `npm run dev`. Check the key with `npm run check:ilmu`. Tests: `npm test`.

**P1 checks before the demo:**
1. `npm run check:scan` (or `npm run check:scan -- my-fridge.jpg` with a real photo). ✅ = ILMU reads images. ❌ HTTP 400 = this model can't; set `SCAN_MODEL` (or `SCAN_BASE_URL` / `SCAN_API_KEY` / `SCAN_MODEL` for another OpenAI-compatible vision model) in `.env.local` and on Vercel. No code change needed.
2. **Login (optional):** create a free Supabase project → SQL Editor → paste and run `supabase/schema.sql` → Authentication → URL Configuration: set Site URL to the Vercel link and add `https://lettuce-eat-eta.vercel.app/account` (and `http://localhost:3000/account`) to Redirect URLs → copy Project URL + anon key into `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` on Vercel → redeploy. Without these the app works exactly as before (no 👤 button, data stays in the browser).

**P1 design decisions:** the photo is never stored (sent to the AI once, then dropped), so no Supabase Storage. Sync uses one `user_state` row per user (pantry + profile as JSON, same shape as localStorage) instead of the separate tables in section 6: localStorage stays the working copy and the app still works offline; we add real tables when P2 needs history (meal logs). All nutrition numbers are shown as estimates.

---

## 1. The name

We considered five funny English names:

| Name | The joke | Verdict |
|---|---|---|
| **Lettuce Eat** 🥬 | "Let us eat", but with lettuce | ✅ **Picked** |
| Kale Me Maybe | A pun on the pop song "Call Me Maybe" | Funny, but long and the joke is about a song, not the app |
| The Fridge Whisperer | The app "talks" to your fridge | Good, but sounds like a fridge repair service |
| Expiry Date Night | Dinner from food that's about to expire | Clever, but sounds like a dating app |
| Use It Or Lose It | Use the food before it goes bad | Clear, but it's a saying, not a name |

**Why Lettuce Eat:** it's short, easy to say, the pun is obvious in one second, and it says exactly what the app does: help you eat (healthy). Tagline: *"Lettuce eat what's in your fridge."*

---

## 2. The real user

> ⚠️ **TO FILL IN (Isaac):** The rules need a real person and proof that they used the app.

- **Who:** `[NAME]`, `[AGE]`, `[e.g. a busy uni student at Monash Malaysia who lives in a rented room / shared house]`
- **How we know them:** `[e.g. housemate / sibling / course mate]`
- **Their real problem (in their words):** `"[e.g. I buy vegetables, forget them, and they rot. Then I just order GrabFood.]"`
- **Allergies / diet:** `[e.g. none / peanuts / halal / vegetarian]`
- **Proof of use we will collect:** screenshots of their account, a short clip of them scanning their own fridge, and a one-line quote after 3 days.

**The problem we solve:** students and young workers buy groceries, forget what they have, let food expire, and then spend money on delivery. They also don't know what healthy meal they can cook from the random things left in the fridge.

---

## 3. Features, in priority order

### 🥇 P0: Core loop (target: Thu 4 Dec night)

| Feature | What the user does | What the app does |
|---|---|---|
| **Pantry list** ✏️ | Types in ingredients (name, amount, expiry date) | Saves them; sorts "use soon" first (🔴 ≤2 days, 🟡 ≤5 days, 🟢 later) |
| **Allergy & diet profile** 🚫🥜 | Short onboarding: allergies, halal, vegetarian, goal | Blocked ingredients are filtered **in code**, never suggested |
| **Today's meals** 🍳🍱🍲 | Taps "Plan my day" | ILMU suggests **breakfast, lunch and dinner** from the pantry, expiring items first |
| **Cute cooking steps** 👩‍🍳 | Taps "How to cook" | Step-by-step with emoji ("🔪 Dice the onion", "🍳 Fry until golden ✨") |

**If we stop here, the product is:** *"Tell me what's in my fridge and I'll tell you 3 safe meals to cook today, with steps."* Already useful on its own.

### 🥈 P1: The wow + health (target: Fri 5 Dec) → **this is our MVP**

| Feature | What it adds |
|---|---|
| **Fridge scan** 📸 | Photo of fridge or grocery bag → AI fills the pantry with ingredients and **estimated expiry dates**; the user fixes mistakes (P0 typing stays as the backup) |
| **Nutrition panel** 📊 | kcal, protein, carbs, fat, fibre, sugar, salt per serving for each dish |
| **Missing ingredients list** 🛒 | One shopping list for the chosen meals; "I bought it" adds items back to the pantry |

**If we stop here, the product is:** *"Snap your fridge → 3 healthy meals with nutrition → shopping list for what's missing."* This is the full story we demo.

### 🥉 P2: Habit tracking (target: Sat 6 Dec)

| Feature | What it adds |
|---|---|
| **"I ate this" log** 📝 | Today's calories and nutrients add up on the home screen |
| **Mood tabs** 😴🌿🔥 | Lazy / light / craving filters on the meal plan (from the design reference) |
| **Weekly dashboard** 📈 | Calories per day, meals cooked at home, food used before it expired |

**If we stop here, the product is:** a daily healthy-eating habit tool, not just a one-time recipe finder.

### 🏅 P3: Connect the outside world (Sun 7 Dec, only if P0–P2 are stable)

| Feature | What it adds |
|---|---|
| **Recipe videos** 🎥 | YouTube Data API: "how to cook {dish}", top video embedded |
| **Where to buy** 🛍️ | Google Places: nearest grocery shops, opens the route in Google Maps |
| **Dine-out mode** 🍽️ | Google Places: healthy places nearby when the user doesn't want to cook |
| **Monthly view** 📅 | Same dashboard, month range |

### 🔮 P4: Future (Sun 7 Dec）

- 🏋️ **Workout suggestions** from a goal the user picks (e.g. "stronger triceps", "lose 3 kg"), plus calories burned in the dashboard.
- 🏃 **Body-shape camera** (see the risks below before building this).
- 😴 **Sleep and wake reminders** as a proper mobile app with real alarms.
- 🗣️ Voice logging in Malay / English / Chinese via ILMU ("I ate nasi lemak for lunch").

### What the product looks like at each cutoff

| We stop after | Live product | Demo still works? |
|---|---|---|
| P0 | Type pantry → 3 allergy-safe meals with cute steps | ✅ Yes, short demo |
| P1 | + photo scan, nutrition, shopping list | ✅ Full demo story |
| P2 | + daily log, moods, weekly chart | ✅ Shows real-user habit data |
| P3 | + videos, maps, shops | ✅ Bonus scenes |

**Design reference:** the food recommendation logic from Isaac's [Restaurant Simulator](https://github.com/isaacgit1234/Restaurant_Simulator) (AI-based menu recommendations).

---

## 4. Honest risks and decisions

| Risk | Why it matters | Our decision |
|---|---|---|
| **BBC Good Food has no public API** | Scraping their recipes likely breaks their terms of use. We can't ship a product that depends on it. | Use a real recipe API instead: **[TheMealDB](https://www.themealdb.com/api.php)** (free test key), **[Spoonacular](https://spoonacular.com/food-api)** or **[Edamam](https://developer.edamam.com/)** (nutrition). Or let the AI generate the recipe and compute nutrition from ingredients. **Check each API's current free tier and terms before using it.** We can still link out to BBC Good Food as a reference. |
| **AI reads the fridge wrong** | Photos are messy: closed containers, bad light. | The user always confirms and edits the list (feature 2). The AI is a helper, not the source of truth. |
| **Expiry dates are guesses** | AI can't see a "best before" label from far away. | Show them as "about 3 days" estimates based on food type + date added. User can edit. |
| **Allergy safety** | A wrong suggestion can hurt someone. | Filter blocked ingredients **in code** after the AI answers, not just in the prompt. Show a warning: "Always check labels." |
| **Body-shape analysis from photos** | Unreliable, and body photos are very privacy-sensitive data. Bad for a 1-week build and for trust. | **Not in MVP.** Use a goal picker instead. If ever built: on-device only, no upload, explicit consent. |
| **Sleep alarms in a web app** | Browsers can't ring an alarm when the tab is closed. Web push on iPhone only works if the app is added to the Home Screen. | **Not in MVP.** Later: PWA push reminders, or a native app. |
| **Does ILMU accept images?** | ILMU is described as multimodal, but we haven't confirmed the API supports image input. | Test on day 1. Fallback: a vision model for the photo step, ILMU for meal planning and chat. |
| **API costs and keys** | Keys in the browser can be stolen. | All AI and API calls go through server routes; keys stay in Vercel environment variables. |

---

## 5. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js** (React) + Tailwind, mobile-first, PWA | One codebase, works on any phone browser, camera via `<input type="file" capture>` |
| Backend | Next.js API routes on **Vercel** | Free, deploys on every push, live link for judges |
| Database + auth + photos | **Supabase** (Postgres, Auth, Storage), from P1. P0 uses browser `localStorage` | Free tier, login in minutes |
| AI | **ILMU API** (meal planning, cute steps, chat) + vision model if needed | Malaysia's own AI, fits "AI Untuk Rakyat". OpenAI-compatible: `POST https://api.ilmu.ai/v1/chat/completions`, header `Authorization: Bearer sk-...`, model `ilmu-mini-v3.3` (pay-as-you-go, supports images and JSON mode). [Docs](https://docs.ilmu.ai/docs/getting-started/overview) |
| Recipes / nutrition | TheMealDB / Spoonacular / Edamam (after checking terms) | Legal, structured data |
| Stretch APIs | YouTube Data API v3, Google Places / Maps | Videos, dine-out, shops |

---

## 6. Architecture

```
 📱 Phone browser (Next.js PWA)
   │  photo / edits / "I ate this"
   ▼
 ⚙️ Next.js API routes (Vercel)  ── keys live here, never in the browser
   ├─▶ 🤖 ILMU / vision model ── "list ingredients + expiry" (JSON)
   │                          ── "plan 3 meals from this pantry + profile" (JSON)
   ├─▶ 📚 Recipe / nutrition API (optional)
   ├─▶ 🎥 YouTube API (stretch)
   └─▶ 🗺️ Google Places (stretch)
   │
   ▼
 🗄️ Supabase
   ├─ profiles      (user_id, allergies[], diet, goal)
   ├─ pantry_items  (user_id, name, qty, added_on, expires_on, source: ai|manual)
   ├─ meal_plans    (user_id, date, slot: breakfast|lunch|dinner, dish json)
   ├─ meal_logs     (user_id, eaten_at, dish, kcal, protein, carbs, fat)
   ├─ shopping_list (user_id, item, done)
   └─ storage: fridge photos
```

**Main flow:**
1. User snaps a photo → uploaded to Supabase Storage.
2. API route asks the AI for strict JSON: `[{name, qty, category, est_days_left}]`.
3. User confirms/edits → saved to `pantry_items`.
4. "Plan my day" → AI gets pantry (expiring first) + allergies + mood → returns 3 meals with steps, nutrition and missing items.
5. Code removes any dish with a blocked allergen → shows meals → missing items go to `shopping_list`.

---

## 7. Timeline (deadline: Mon 8 Dec, 12:00 PM MYT)

| Day | Goal | Done when |
|---|---|---|
| **Wed 3 Dec** | Proposal (this README), confirm real user, get API keys, test ILMU with an image | README pushed, user agreed, ILMU answer works |
| **Thu 4 Dec** | Next.js + Supabase setup, login, **P0** on the live link | Typed pantry → 3 safe meals with steps, live on Vercel |
| **Fri 5 Dec** | **P1**: fridge scan, nutrition, shopping list. **MVP live.** | Real user can use it end-to-end on their phone |
| **Sat 6 Dec** | Real user uses it for real, fix what confuses them, then **P2** | Feedback written down, top 3 issues fixed, log + chart live |
| **Sun 7 Dec** | **P3** only if P0–P2 are stable. Collect proof. Record demo. **Last commit day.** | Demo video recorded, proof screenshots saved |
| **Mon 8 Dec** | Submit by **12:00 PM**: live link, repo, 2-min video, one-liner, proof | Submitted before 11:00 AM (1-hour buffer) |

> Commits must be dated 1–7 Dec. No feature work on 8 Dec, only the submission.

---

## 8. How this maps to the judging rubric

*(Weights from the T&Cs as quoted elsewhere, to be confirmed.)*

| Criterion | Weight | How Lettuce Eat scores |
|---|---|---|
| **Works, live** | 40% | Priority tiers mean the live link is always a complete product. MVP (P1) by Fri, two days of fixing before submit. Live on Vercel until 14 Dec. |
| **Real-user usefulness** | 30% | A real student scans their real fridge. We measure: meals cooked at home, items used before expiry. |
| **Creativity** | 20% | Photo → pantry → expiry-aware meal plan, with mood tabs and cute emoji steps. Uses ILMU, Malaysia's own AI. |
| **Demo** | 10% | Short, real, and shows the full loop in under 2 minutes (below). |

---

## 9. Demo plan (2 minutes)

| Time | Scene |
|---|---|
| 0:00–0:15 | The problem: real user opens a fridge full of forgotten food. "What do I even eat?" |
| 0:15–0:40 | 📸 Snap the fridge → ingredient list with expiry dates appears → user fixes one wrong item |
| 0:40–1:15 | "Plan my day" → breakfast, lunch, dinner from what's there, expiring spinach used first, peanut dish blocked (allergy) |
| 1:15–1:35 | 👩‍🍳 Cute emoji cooking steps + nutrition panel (+ "I ate this" → today's calories, if P2 is built) |
| 1:35–1:50 | 🛒 Missing ingredients list (+ YouTube video / nearest shop if built) |
| 1:50–2:00 | Real user's one-line quote + "Lettuce Eat: lettuce eat what's in your fridge." + live link |

**One-liner (draft):** *Lettuce Eat turns a photo of your fridge into a healthy breakfast, lunch and dinner plan that uses your food before it expires.*

---

## 10. Who builds what (4 people)

### Day 1 (Thu 4 Dec, morning): shared setup, ~1 hour, before anyone splits

Member 4 does this, everyone else waits or reviews:

1. Create the Next.js app (App Router, TypeScript) in the repo root, push to `main`.
2. Add `lib/types.ts` with the contract below, **exactly** as written.
3. Connect the repo to Vercel so every push to `main` makes a live link.
4. Add `.env.example` (never commit `.env.local`):
   ```
   ILMU_API_KEY=        # from console.ilmu.ai, starts with sk-
   ILMU_MODEL=ilmu-mini-v3.3
   ```

After that, everyone works on their own branch (`m1-pantry`, `m2-profile`, `m3-ai`, `m4-meals`) and opens a pull request to `main`. Someone else reviews it. Merge small and often.

### The contract (`lib/types.ts`), agreed before anyone codes

This is the "plate size". Everyone codes against these types. **Changing this file needs a message to the whole team first.**

```ts
export type PantryItem = {
  id: string;            // crypto.randomUUID()
  name: string;          // "spinach"
  qty: string;           // free text: "1 bunch", "3"
  addedOn: string;       // "2026-12-04"
  expiresOn: string | null; // "2026-12-06", or null if unknown
};

export type Diet = "none" | "halal" | "vegetarian" | "vegan";

export type Profile = {
  allergies: string[];   // lowercase: ["peanut", "shellfish"]
  diet: Diet;
  goal: string;          // "eat healthier", "lose weight", ...
  cuisines?: string[];   // favourite cuisines: ["western", "italian"]; empty = any
};

export type Step = { emoji: string; text: string }; // { "🔪", "Dice the onion" }

export type Meal = {
  slot: "breakfast" | "lunch" | "dinner";
  name: string;          // "Spinach omelette"
  emoji: string;         // "🍳"
  why: string;           // "Uses your spinach before it expires"
  minutes: number;
  ingredients: string[]; // everything the dish needs (used by the allergy filter)
  seasonings?: string[]; // salt, oil, soy sauce, curry powder... (amounts go in the steps)
  uses: string[];        // pantry items it uses
  missing: string[];     // items the user must buy
  steps: Step[];
};

export type MealPlan = {
  date: string;
  meals: Meal[];
  removed: { name: string; reason: string }[]; // dishes the allergy filter blocked
  source: "ilmu" | "mock"; // "mock" = no API key or ILMU failed
};

export type Lang = "en" | "ms" | "zh"; // English, Bahasa Melayu, 中文 (same as lib/i18n)

// POST /api/plan   body: { pantry: PantryItem[]; profile: Profile; lang: Lang }   returns: MealPlan
// Meal names, `why` and step text come back in `lang`. JSON keys and `slot` values stay in English.
```

**Languages (whole app): English, Bahasa Melayu, 中文.**
- Never type user-facing text straight into a component. Put it in **your own** file in `lib/i18n/` (Member 1 `pantry.ts`, Member 2 `profile.ts`, Member 4 `meals.ts`), with all three languages side by side, and use `const t = useT(); t("pantry.title")`.
- `lib/i18n/index.ts`, `useLang.ts`, `common.ts` and `components/i18n/LanguageSwitcher.tsx` are shared and already on `main`. Isaac keeps them.
- Member 3: send `lang` into the prompt ("Answer in Bahasa Melayu") and keep `mockPlan.ts` in all three languages, so the fallback matches too.
- Member 4: put `<LanguageSwitcher />` in the header in `app/layout.tsx`.
- Missing translations fall back to English, so nothing breaks while text is half-done.

**P0 storage:** browser `localStorage` only (keys `lettuce.pantry`, `lettuce.profile` and `lettuce.lang`). No login, no Supabase yet. This keeps P0 simple and reliable. Supabase comes in P1/P2 when we need photos and history.

### Who owns what in P0

| Member | Job | Owns these files | Done when |
|---|---|---|---|
| **Member 1: Pantry** 🥕 | Pantry list screen: add, edit, delete items; "use soon" sort with 🔴 ≤2 days, 🟡 ≤5 days, 🟢 later | `app/pantry/`, `components/pantry/`, `lib/storage.ts`, `lib/expiry.ts` | Items survive a page refresh and are sorted by expiry |
| **Member 2: Profile + allergy safety** 🚫🥜 | Onboarding screen (allergies, diet, goal) **and** the code filter that removes unsafe dishes | `app/profile/`, `components/profile/`, `lib/allergy.ts`, `lib/allergy.test.ts` | `filterUnsafe(meals, profile)` returns `{ safe, removed }`, with tests (e.g. "peanut" blocks "satay with peanut sauce", "halal" blocks pork) |
| **Member 3: AI brain** 🤖 | `POST /api/plan`: builds the prompt (expiring items first), calls ILMU with JSON mode, checks the answer has the right shape, runs `filterUnsafe`, falls back to a mock plan if anything fails | `app/api/plan/`, `lib/ilmu.ts`, `lib/prompt.ts`, `lib/mockPlan.ts` | Works **with and without** an API key; never crashes, always returns a valid `MealPlan` |
| **Member 4: Meals screen + look + deploy** 🍱 | Home screen with "Plan my day" button, breakfast/lunch/dinner cream cards, "How to cook" emoji steps; app style (colours, fonts, nav); Day-1 setup and Vercel | `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `components/meals/`, `components/ui/`, `lib/types.ts` (keeper) | On the live link, a phone user can go pantry → plan → steps |

**How the pieces fit:**

```
 Member 1 (pantry) ─┐                                   ┌─ Member 2: filterUnsafe() runs here
                    ├─▶ Member 4 "Plan my day" ─▶ POST /api/plan (Member 3) ─▶ ILMU
 Member 2 (profile)─┘         ▲                                   │
                              └────────── MealPlan JSON ──────────┘
```

**To work without waiting for each other:**
- Member 4 builds the meal cards with `lib/mockPlan.ts` data before the API is ready.
- Member 3 tests the API with curl and a hard-coded pantry before the pantry screen is ready.
- Member 2 writes `filterUnsafe` and its tests with no UI at all.
- Member 1 only needs `PantryItem` from the contract.

**P0 is done when** (Thu 4 Dec night) all four PRs are merged and this works on the live link on a phone: add 5 items → set "peanut" allergy → "Plan my day" → 3 meals, none with peanut → tap one → emoji steps.

### Who owns what later (same owners, so nobody learns a new area mid-week)

| Tier | Member 1 🥕 | Member 2 🚫🥜 | Member 3 🤖 | Member 4 🍱 |
|---|---|---|---|---|
| **P1** (Fri 5) | Photo upload + "check the scanned list" screen | Supabase setup: tables, login, move `localStorage` to the database | `POST /api/scan` (photo → `PantryItem[]` with estimated expiry); nutrition in the plan prompt | Nutrition panel on meal cards; shopping list screen from `missing` |
| **P2** (Sat 6) | "I ate this" button + log | Mood tabs (lazy / light / craving) passed to the API | Fix what confuses the real user in the AI output | Weekly dashboard chart |
| **P3** (Sun 7) | Google Places: shops + dine-out | Monthly view | YouTube video per dish | Demo video + submission checklist |

**Real user and proof** (everyone, but Member 4 tracks it): get them using the live link by Fri 5 Dec, save screenshots and a quote.

### Names

| Member | Name | GitHub |
|---|---|---|
| Member 1: Pantry | Isaac | @isaacgit1234 |
| Member 2: Profile + allergy safety | `[name]` | `@...` |
| Member 3: AI brain | `[name]` | `@...` |
| Member 4: Meals screen + look + deploy | `[name]` | `@...` |

---

## 11. Team

- Isaac (`@isaacgit1234`): Member 1, Pantry
- `[teammate name]` (`@liuyuanshu1228-maker`)
