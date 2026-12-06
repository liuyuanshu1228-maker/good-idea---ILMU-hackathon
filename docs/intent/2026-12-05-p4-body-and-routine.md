# P4: say what I ate, workouts for my goal, sleep reminders

Status: **confirmed** R-01 to R-20 by the owner (Yuanshu), 5 Dec 2026 ("全部都要": all of it, with the defaults for D-1 and D-2).

Chosen by the owner on 5 Dec 2026: 🗣️ voice / text meal logging, 🏋️ workouts from the goal, 😴 sleep and wake reminders. **Not in P4:** the body-shape camera (`docs/product/risks-and-decisions.md`: unreliable, privacy-sensitive).

Build order (smallest and safest first, so something is always mergeable): A → C → B. Last commit day is Sun 7 Dec (MYT).

## Open choices (owner decides; the default is used if not answered)
- **D-1 Where it lives.** Default: a 5th tab **💪 Health** (`/health`) with the workout and the sleep card. The free-text log stays on the Meals screen next to "Eaten today".
- **D-2 Body weight.** Default: optional, kg, stored only in this browser (`lettuce.body`); used only to estimate calories burned. Without it, workouts show minutes only.

## A. 🗣️ Say or type what I ate
- **R-01** The "Eaten today" card on the Meals screen gets **"🗣️ Log something else"**: a text box ("e.g. nasi lemak and teh tarik for lunch") and a hint "Tap 🎤 on your keyboard to speak". Voice comes from the phone keyboard's own dictation, so no speech API, no audio leaves the phone through us, and EN / BM / 中文 all work.
- **R-02** `POST /api/log-text` takes `{ text, lang, today }`. The server cleans it (text only, at most 200 characters) and asks ILMU for strict JSON: one entry per food or drink (`name`, `emoji`, `slot` from the words or the time of day, `nutrition` per usual serving). Nutrition is checked by `parseNutrition` (absurd values → no estimate). At most 6 entries.
- **R-03** Nothing is saved until the user sees the list and taps **Add**; they can untick, rename or change the meal slot.
- **R-04** Saved into the existing P2 log (`lettuce.mealLog`) with `rescued: []` and a new optional `source: "said"`, so the Week tab counts it like any other meal. `MealLog` lives in `lib/mealLog.ts`, not `lib/types.ts`, so this is not a contract change.
- **R-05** Never crashes: no key, ILMU error, timeout or bad JSON → 200 with the text as one entry and no estimate ("no calorie estimate" is already handled by P2). Marked `source: "mock"` in the response, never `"ilmu"`.
- **R-06** If an entry hits the user's allergy or diet (`whyUnsafe`), it is still logged (it was already eaten) with a gentle note, never a block or a scolding.
- **R-06a** (Isaac, 2026-12-06) 📸 **Ate out?** The same box has a **📸 Photo of my meal** button (no `capture`, so phones offer camera or gallery). The photo is shrunk in the browser and sent once to `POST /api/log-photo` `{ image, lang, hour, note }`, `note` = whatever is typed in the box. ILMU lists each visible dish/drink with an estimate for the portion in the photo; the user reviews it like R-03 and it is saved like R-04. The photo is never stored or logged. No key / bad photo / ILMU failure / nothing found → 200 with `items: []` and an `error`, and the screen asks them to type it instead (a photo has no text to fall back on).
- **R-06b** (Isaac, 2026-12-06) Every recommended dish has **✕ Remove**, even the only dish of a meal (they ate out instead). An emptied meal shows "Ate out? Log it with 📸 above" instead of the "no safe dish" warning; **➕** still adds a dish back.
- **R-06c** (Isaac, 2026-12-06) Logged foods (photo or typed) also show **inside their meal section** (早餐 / 午餐 / 晚餐) on the Meals screen, with a **Move to** meal picker and ✕. A tap-to-pick control instead of drag-and-drop, which is unreliable on phones. "Eaten today" at the top keeps the totals, groups foods by meal and has the same Move to on each food, so it works when no plan was made today.

## B. 🏋️ Workout for my goal
- **R-07** The Health tab shows today's workout from the profile goal (lose weight / build muscle / healthier; "save money" counts as healthier) plus two picks: **time** 10 / 20 / 30 min and **place** home (no equipment) / gym. Remembered in `lettuce.workoutPrefs`.
- **R-08** `POST /api/workout` takes `{ goal, minutes, place, lang }` (cleaned on the server) and asks ILMU for JSON: warm-up, 3–6 exercises, cool-down; each with `name`, `emoji`, `minutes` or `reps`, one-line `how`, and an effort level `easy | moderate | hard`. Total time must fit the minutes picked.
- **R-09** Safety in code, not only in the prompt: beginner-friendly by default, always a warm-up and a cool-down, and the screen always says "Stop if you feel pain, dizzy or short of breath. Check with a doctor first if you have a health condition." No medical or weight-loss promises.
- **R-10** Calories burned are computed **in code**, never taken from the AI: MET by effort (easy 3, moderate 5, hard 7) × weight kg × hours. Only shown when weight is saved (D-2), labelled "estimate".
- **R-11** Backup when ILMU fails: 6 fixed workouts (3 goals × home / gym) in en / ms / zh, cut to the minutes picked, `source: "mock"`. The route never crashes.
- **R-12** **✓ Done** saves `{ date, name, minutes, kcal? }` to `lettuce.workoutLog` (newest 200), tap again to undo. 🎲 gives another workout.

## C. 😴 Sleep and wake reminders
- **R-13** The Health tab has a sleep card: bedtime and wake-up time (defaults 23:30 and 07:30), every day or weekdays only. Shows the hours of sleep; below 7 h it says "Adults usually need 7–9 hours". Saved in `lettuce.sleep`.
- **R-14** **📅 Add to my calendar** makes an `.ics` file in the browser (no server, nothing uploaded) with two repeating events, "😴 Time to wind down" at bedtime and "☀️ Wake up" at wake time, each with a reminder at that time. iPhone opens "Add to Calendar"; Android gets the file to open with its calendar app.
- **R-15** A second button **Add to Google Calendar** opens Google Calendar's own "new event" page with the time and a daily repeat filled in (one tap per event). Only the times go to Google; nothing else.
- **R-16** The card says plainly that the calendar app does the reminding: the website cannot ring an alarm when it is closed (`docs/product/risks-and-decisions.md`).

## Week tab and the rest
- **R-17** The Week tab adds, per day and in the totals: minutes moved and (if weight is saved) calories burned. Eaten and burned are shown side by side; **no "net calories", deficit targets or weight goals**, to keep the app away from unhealthy dieting.
- **R-18** All new text in en, ms and zh (`lib/i18n/health.ts`, `meals.ts`); AI answers come in the screen language.
- **R-19** Tests: free-text parsing and cleaning, workout parsing, time-fitting and MET maths, `.ics` content (valid dates, repeat rule, time zone), and every failure path of both routes with a fake fetch. `npm run check` passes. `npm run check:p4` makes one real call to each new route only with the owner's go-ahead (paid).
- **R-20** Weight, sleep times and both logs stay in this browser only (no Supabase, no logs on the server).
