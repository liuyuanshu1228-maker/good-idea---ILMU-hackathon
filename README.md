# Lettuce Eat 🥬📸

> **Snap your fridge, get healthy meals from what you already have, and stop throwing food away.**

*ILMUcode "Jom Bina" 2026 · Project proposal · Status: planning (3 Dec 2026)*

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

**Rule:** we build one tier at a time, top to bottom, and only start the next tier when the current one works on the live link. So wherever we stop before the deadline, what is live is a **complete, usable product**, not a half-built one.

> Think of it like a nasi lemak: P0 is rice + sambal (already a meal). Each tier adds egg, ikan bilis, ayam. If we run out of time, we still serve a full plate, just a simpler one.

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

### 🔮 P4: Future (after the hackathon, not in this build)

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

**Design reference:** the "今天吃什么" (What to eat today) meal-planner screenshots: mood tabs, breakfast / main / drink / dessert cards, "how to cook" button, and a "not at home" shopping chip list. We copy the *flow*, not the code or art.

**Also reused (as an idea, not code):** the food recommendation logic from Isaac's [Restaurant Simulator](https://github.com/isaacgit1234/Restaurant_Simulator) (AI-based menu recommendations).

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
| Database + auth + photos | **Supabase** (Postgres, Auth, Storage) | Free tier, login in minutes |
| AI | **ILMU API** (meal planning, cute steps, chat) + vision model if needed | Malaysia's own AI, fits "AI Untuk Rakyat" |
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

## 10. Team

- Isaac (`@isaacgit1234`)
- `[teammate name]` (`@liuyuanshu1228-maker`)
