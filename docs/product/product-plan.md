# Product plan

Owner of: the name, the real user, and what we build in which order (P0–P4). Moved from README on 4 Dec 2026.

## The name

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

## The real users

Both came from a mall user test on 4 Dec 2026, as reported by Isaac. On that day the typed pantry, allergy profile and meal plan (P0) were live. Full notes: [`docs/evidence/2026-12-07-real-user/`](../evidence/2026-12-07-real-user/README.md).

**Wei Kian, 21, a university student in Subang**
- **His problem:** He often forgets what he bought at the supermarket, so ingredients go to waste.
- **What he did:** He typed in his ingredients, and the AI recommended dishes that use the items expiring soonest first.
- **His words:** "I didn't know how to cook with leftovers. Now, with the AI's suggestions, it's never a problem."
- **Feedback:** He found typing every item repetitive and wanted to scan instead. Photo scanning (P1, planned on 3 Dec) was shipped after.

**Encik Shah, 48, a father of 4**
- **His problem:** He is too busy to cook, so he eats at mamak most days and doesn't track what he eats.
- **What he did:** He tried the meal suggestions.
- **His words:** "I didn't know fried chicken was so unhealthy."
- **Feedback:** He asked for a way to log meals he eats out, a monthly record, and exercise suggestions. After the test we built photo meal logging and a monthly calendar (6 Dec). Exercise suggestions are future work.

**The problem we solve:** students and young workers buy groceries, forget what they have, let food expire, and then spend money on delivery. They also don't know what healthy meal they can cook from the random things left in the fridge.

---

## Features, in priority order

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
| **Recipe videos and sources** 🎥📖 | Under each dish's steps: a similar real recipe page and one direct step-by-step video (YouTube plays in the app; Bilibili, Vimeo, Dailymotion open in a new tab), found by our server, never a search page (6 Dec addendum) |
| **Where to buy** 🛍️ | A Google Maps "grocery shop near me" link on the shopping list (no Google Places, the app never reads location) |
| **Dine-out mode** 🍽️ | A Google Maps link to healthy places near me, matching the diet (halal, vegetarian, vegan); allergies are never sent |
| **30-day view** 📅 | Same dashboard, a 7 / 30 days switch on the Week tab |

Decided 5 Dec with the owner: `docs/intent/2026-12-05-p3-outside-world.md`.

### 🔮 P4: Future (Sun 7 Dec）

Chosen 5 Dec (intent `docs/intent/2026-12-05-p4-body-and-routine.md`):
- 🗣️ **Say or type what I ate** in Malay / English / Chinese via ILMU ("I ate nasi lemak for lunch"); voice through the phone keyboard's dictation.
- 🏋️ **Workout for the profile goal** (10 / 20 / 30 min, home or gym) on a new 💪 Health tab, plus minutes moved and calories burned in the Week tab.
- 😴 **Sleep and wake reminders** through the phone's calendar (`.ics` / Google Calendar), since a website can't ring an alarm.
- Dropped: 🏃 body-shape camera (`docs/product/risks-and-decisions.md`).

### What the product looks like at each cutoff

| We stop after | Live product | Demo still works? |
|---|---|---|
| P0 | Type pantry → 3 allergy-safe meals with cute steps | ✅ Yes, short demo |
| P1 | + photo scan, nutrition, shopping list | ✅ Full demo story |
| P2 | + daily log, moods, weekly chart | ✅ Shows real-user habit data |
| P3 | + videos, maps, shops | ✅ Bonus scenes |

**Design reference:** the food recommendation logic from Isaac's [Restaurant Simulator](https://github.com/isaacgit1234/Restaurant_Simulator) (AI-based menu recommendations).
