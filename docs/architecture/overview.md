# Architecture

Owner of: tech stack, how the pieces connect, languages and storage rules. The data contract itself lives in `lib/types.ts` only. Moved from README on 4 Dec 2026.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js** (React) + Tailwind, mobile-first, PWA | One codebase, works on any phone browser, camera via `<input type="file" capture>` |
| Backend | Next.js API routes on **Vercel** | Free, deploys on every push, live link for judges |
| Database + auth + photos | **Supabase** (Postgres, Auth, Storage), from P1. P0 uses browser `localStorage` | Free tier, login in minutes |
| AI | **ILMU API** (meal planning, cute steps, chat) + vision model if needed | Malaysia's own AI, fits "AI Untuk Rakyat". OpenAI-compatible: `POST https://api.ilmu.ai/v1/chat/completions`, header `Authorization: Bearer sk-...`, model `ilmu-mini-v3.3` (pay-as-you-go, supports images and JSON mode). [Docs](https://docs.ilmu.ai/docs/getting-started/overview) |
| Recipes / nutrition | TheMealDB / Spoonacular / Edamam (after checking terms) | Legal, structured data |
| Stretch APIs | TheMealDB (no key), YouTube Data API v3 and Tavily search (optional keys); Google Maps links, no key, no Places (P3) | Recipe sources, videos, dine-out, shops |

---

## Architecture

```
 📱 Phone browser (Next.js PWA)
   │  photo / edits / "I ate this"
   ▼
 ⚙️ Next.js API routes (Vercel)  ── keys live here, never in the browser
   ├─▶ 🤖 ILMU / vision model ── "list ingredients + expiry" (JSON)
   │                          ── "plan 3 meals from this pantry + profile" (JSON)
   ├─▶ 📚 Recipe / nutrition API (optional)
   ├─▶ 🎥 YouTube API (stretch)
   └─▶ 🗺️ Google Maps: plain links from the browser, no server call (P3)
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

## The contract

`lib/types.ts` is the single source for the data contract (`PantryItem`, `Profile`, `Meal`, `MealPlan`, `PlanRequest`, `Lang`). Everyone codes against it. **Changing it needs a message to the whole team first.**

`POST /api/plan` takes a `PlanRequest` and returns a `MealPlan`. Meal names, `why` and step text come back in `lang`; JSON keys and `slot` values stay in English.

## Languages and storage

**Languages (whole app): English, Bahasa Melayu, 中文.**
- Never type user-facing text straight into a component. Put it in **your own** file in `lib/i18n/` (`pantry.ts`, `profile.ts`, `meals.ts`: one per screen), with all three languages side by side, and use `const t = useT(); t("pantry.title")`.
- `lib/i18n/index.ts`, `useLang.ts`, `common.ts` and `components/i18n/LanguageSwitcher.tsx` are shared and already on `main`. Isaac keeps them.
- AI: send `lang` into the prompt ("Answer in Bahasa Melayu") and keep `mockPlan.ts` in all three languages, so the fallback matches too.
- Header: `<LanguageSwitcher />` sits in the header in `app/layout.tsx`.
- Missing translations fall back to English, so nothing breaks while text is half-done.

**P0 storage:** browser `localStorage` only (keys `lettuce.pantry`, `lettuce.profile` and `lettuce.lang`). No login, no Supabase yet. This keeps P0 simple and reliable. Supabase comes in P1/P2 when we need photos and history.

## P1 (PR #6): what changed and how to set it up

Decisions: `docs/intent/2026-12-04-p1-fridge-scan.md`. Proof: `docs/evidence/2026-12-04-p1-ilmu-image-check.md`.

- **Fridge scan:** `components/pantry/ScanCard.tsx` → `POST /api/scan` (`app/api/scan/route.ts`, logic in `lib/scan.ts`) → ILMU. The photo is not stored, so there is no Supabase Storage (this replaces step 1 of the main flow above). Check with `npm run check:scan [-- photo.jpg]`. If ILMU ever stops reading images, set `SCAN_BASE_URL` / `SCAN_API_KEY` / `SCAN_MODEL` (server-only) to another OpenAI-compatible vision model.
- **Nutrition:** optional `Meal.nutrition` in `lib/types.ts`; parsing in `lib/nutrition.ts`; panel in `components/meals/NutritionPanel.tsx`.
- **Shelf life:** `lib/shelfLife.ts`, used by the scan and by "Bought" on the shopping list.
- **Storage with login:** `localStorage` stays the working copy. If Supabase is configured and the user signs in, `components/sync/SyncAgent.tsx` + `lib/cloud.ts` copy pantry and profile to ONE row per user (`user_state`, JSON) instead of the tables in the diagram; decisions in `lib/syncMerge.ts` (tested). Real tables come with P2 history.
- **Accounts with a password (6 Dec, `docs/intent/2026-12-06-p1-password-accounts.md`):** `/account` signs up / signs in with email + password (`signUp`, `signInWithPassword` in `lib/cloud.ts`, errors in `lib/authErrors.ts`). `user_state.extras` (jsonb) now also carries `lettuce.mealLog`, `lettuce.plan`, `lettuce.mood`, `lettuce.workoutPrefs`, `lettuce.workoutLog`, `lettuce.workoutToday`, `lettuce.body`, `lettuce.sleep`, `lettuce.weekRange` as raw strings (`EXTRA_KEYS`, cleaned by each module on read), so the meal log follows the user without a separate `meal_logs` table for now. Saving any of them calls `signalSaved()`. Sign-out uploads, then clears these keys plus pantry and profile from the device. **Login required (A-08 to A-10):** with Supabase configured, `components/auth/AuthGate.tsx` (in `app/layout.tsx`) shows only the login screen until a session exists, the header hides its tabs, and the first sign-in of an account on a device clears the device and loads only that account's row. In Supabase turn **Authentication → Sign In / Providers → Email → Confirm email OFF**, because the built-in email sender only reaches team members.
- **Supabase setup (optional):** create a project (region Singapore) → SQL Editor → run `supabase/schema.sql` → Authentication → URL Configuration: Site URL `https://good-idea-ilmu-hackathon.vercel.app`, Redirect URLs `https://good-idea-ilmu-hackathon.vercel.app/account` and `http://localhost:3000/account` → Project Settings → API: copy the Project URL and anon key into `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` (`.env.local` and Vercel, then redeploy). The anon key is meant to be public; Row Level Security keeps each row private. The free plan sends only a few login emails per hour.

## P2 (branch `p2`): mood, "I ate this", weekly dashboard

Decisions: `docs/intent/2026-12-04-p2-habits.md`.

- **Mood:** `Mood` and `PlanRequest.mood` in `lib/types.ts` (optional). `lib/mood.ts` cleans it on the server, holds the prompt wording and the backup planner's bonus. `POST /api/plan` passes it to `buildMessages` (`lib/prompt.ts`) and to `mockPlan` / `mockMeals` / `mockAlternative`. UI: `components/meals/MoodTabs.tsx`; the pick is saved under `lettuce.mood`.
- **Meal log:** `lib/mealLog.ts` (pure functions, tested in `lib/p2.test.mjs`) + `localStorage` key `lettuce.mealLog`. Browser only: it is **not** in the Supabase `user_state` row yet, so it does not follow the user to another device. When it does, give it its own table (`meal_logs`, as in the diagram above) rather than growing `user_state`.
- **Screens:** the "I ate this" button and `components/meals/EatenToday.tsx` on `/`; the dashboard is `/week` (`components/week/WeekScreen.tsx`, plain HTML/CSS, no chart library). The Meals screen remembers which dish card was eaten by position, in the saved plan (`Saved.eaten`), and drops that when a dish is swapped or removed.

## P3 (PR #9): recipe videos, where to buy, dine-out, 30 days

Decisions: `docs/intent/2026-12-05-p3-outside-world.md` (confirmed R-01 to R-16). No contract change, no new dependency.

- **Recipe video and source (6 Dec addendum, `docs/intent/2026-12-06-p3-recipe-sources.md`):** `components/meals/VideoBox.tsx`, under a dish's steps, loads when the steps open: `GET /api/video?q=<dish>&lang=` (`app/api/video/route.ts`, logic in `lib/recipeSource.ts` and `lib/video.ts`) answers `{ videoId, title?, channel?, link?, source? }` (`VideoAnswer` in `lib/video.ts`, not in `lib/types.ts`), always 200. Lookup: TheMealDB (no key) → YouTube Data API (`YOUTUBE_API_KEY`) → Tavily (`TAVILY_API_KEY`), each only for what is missing. `videoId` plays in a `youtube-nocookie.com` player; `link` is one video page on Bilibili, Vimeo or Dailymotion; `source` is a similar real recipe page. No search-page links. Cached in server memory (200) and the browser (`lettuce.videos`, 50). Only the dish name leaves the server.
- **Where to buy / dine-out:** `lib/outside.ts` builds Google Maps search links ("near me"); no key and no server call. The app never reads the phone's location. The shopping-list button sends no item names; the dine-out card (`components/meals/DineOut.tsx`) sends only the diet word, never allergies.
- **30 days:** `lib/weekRange.ts` + a switch on `/week` (`lettuce.weekRange`); the numbers come from `weekSummary(log, today, 30)` in `lib/mealLog.ts`.
- **Meal calendar:** `components/week/MealCalendar.tsx` on `/week`, from `lib/mealCalendar.ts` (`monthGrid`, `dayDetail`); same `lettuce.mealLog`, nothing new stored.
- **Summary tab (`/week`, last tab):** also reads `lettuce.workoutLog` (💪 days and workouts in the calendar) and `lettuce.sleep` via `loadSavedSleep()` (planned times only).

## P4 (branch `p4`): say what I ate, workouts, sleep reminders

Decisions: `docs/intent/2026-12-05-p4-body-and-routine.md` (confirmed R-01 to R-20). No contract change (`lib/types.ts` untouched), no new dependency, no new environment variable.

- **Say what I ate:** `components/meals/SayWhatIAte.tsx` on the Meals screen → `POST /api/log-text` `{ text, lang, hour }` (`app/api/log-text/route.ts`, logic in `lib/textLog.ts`) → `{ items: [{ name, emoji, slot, nutrition? }], source }`. Text capped at 200 characters; never logged. ILMU failure → 200 with the typed text as one entry, `source: "mock"`. Voice is the phone keyboard's dictation: the server only ever gets text. Saved into `lettuce.mealLog` with `source: "said"` (`makeSaidEntry` in `lib/mealLog.ts`).
- **Photo of my meal (ate out):** the 📸 button in `SayWhatIAte.tsx` → `shrinkPhoto` → `POST /api/log-photo` `{ image, lang, hour, note }` (`app/api/log-photo/route.ts`, prompt `buildLogPhotoMessages` in `lib/textLog.ts`, image checked by `checkImage` from `lib/scan.ts`, same `scanTarget()` as the fridge scan) → the same `LogTextResult`. The photo is not stored or logged. Failure → 200 `{ items: [], error }`. Saved like typed foods (`source: "said"`). Logged foods without a dish card show inside their meal section in `PlanScreen.tsx`; "Move to" calls `moveEntry` (`lib/mealLog.ts`). "Eaten today" groups foods by meal with "Move to" and a ⠿ drag handle (pointer events). Photo answers are remembered in the browser by photo fingerprint (`lib/photoMemo.ts`, key `lettuce.photoMemo`, newest 20, no photos stored); both log routes call ILMU at temperature 0.
- **Workout:** `/health` (`components/health/HealthScreen.tsx`) → `POST /api/workout` `{ goal, minutes, place, lang }` (`app/api/workout/route.ts`, logic in `lib/workout.ts`) → `{ title, exercises[], minutes, source }`. The code adds a warm-up / cool-down if missing and fits the minutes; failure → 6 built-in workouts × 3 languages, `source: "mock"`. Calories burned = MET (easy 3, moderate 5, hard 7) × kg × hours, computed in the browser, so the weight never leaves the phone.
- **Sleep reminders:** `lib/sleep.ts` builds an `.ics` (two repeating events with a reminder, floating local times) in the browser, or a Google Calendar "new event" link with the time and a repeat rule. No server route.
- **Storage (this browser only):** `lettuce.workoutPrefs`, `lettuce.workoutLog` (200), `lettuce.workoutToday`, `lettuce.body` (weight), `lettuce.sleep`. The Week tab reads `lettuce.workoutLog` for minutes moved and calories burned, shown beside meals, never as "net calories".
