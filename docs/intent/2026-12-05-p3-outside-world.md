# P3: connect the outside world (recipe videos, where to buy, dine-out, month view)

Status: **confirmed** R-01 to R-16 by the owner (Yunxi Kang), 5 Dec 2026.

Decided with the owner on 5 Dec 2026, before writing this:
- **Hybrid:** every feature works with no key, as a plain link. A server key only adds extras on top.
- **Location stays with Google:** the app never asks for or reads the phone's location. Maps links search "near me" and Google Maps asks the user itself.
- **Month view** is a switch on the existing 📈 Week tab, not a new screen.

Consequence of the two choices above: Google Places needs a location to list nearby places, and the app will not have one. So **P3 uses no Google Places key**; shops and dine-out are Google Maps links only. The only optional key is YouTube (R-04). Change R-08 if you want an in-app place list instead.

## Recipe videos 🎥
- **R-01** Each dish card gets a "🎥 Watch how to cook it" button, under the steps. Nothing loads until it is tapped (no YouTube traffic, no quota used, no tracking cookies on page load).
- **R-02** With no YouTube key, the button opens a YouTube search in a new tab: the dish name plus "recipe" in the screen language (en "recipe", ms "resepi", zh "做法"). Works offline from our server; it can never break the demo.
- **R-03** With `YOUTUBE_API_KEY` set on the server, the tap calls `GET /api/video?q=<dish>&lang=<lang>`. The route cleans the input (text only, at most 80 characters, `lang` one of en/ms/zh), asks YouTube Data API v3 `search.list` for one embeddable video (`type=video`, `videoEmbeddable=true`, `safeSearch=strict`, `regionCode=MY`, `relevanceLanguage` from `lang`), and answers `{ videoId, title, channel }`. The card then shows the video in a `youtube-nocookie.com` player, with the title and channel, and a "More videos" link (R-02's search).
- **R-04** `YOUTUBE_API_KEY` is server-only (never `NEXT_PUBLIC_*`, never logged), added to `.env.example`. The YouTube Data API is free within its daily quota (10,000 units; one search costs 100, so about 100 new searches a day). To stay inside it: answers are cached on the server in memory and in the browser (`lettuce.videos`, newest 50 dish names), so tapping the same dish again costs nothing.
- **R-05** `/api/video` never crashes: no key, a YouTube error, quota used up, a 5 s timeout or no result all answer 200 with `{ videoId: null }`, and the card falls back to R-02's link. The route sends only the dish name to YouTube: never the pantry, profile, allergies or diet.
- **R-06** A video is a cooking guide only. The dish's own ingredient list and the allergy filter still decide what is safe; the card keeps the "always check labels" warning, and a line under the video says the video's recipe may use different ingredients.

## Where to buy 🛍️
- **R-07** The shopping list gets a "🛍️ Find a grocery shop near me" button. It opens Google Maps (`https://www.google.com/maps/search/?api=1&query=...`) searching for a grocery shop / supermarket in the screen language. On a phone this opens the Maps app; from there the user taps the route.
- **R-08** No in-app list of shops and no Google Places key (see the consequence note above). The item names on the shopping list are **not** sent to Google.

## Dine-out mode 🍽️
- **R-09** On the Meals screen, a small "🍽️ Don't feel like cooking? Eat out" card opens a Google Maps search for healthy places near me.
- **R-10** The search words follow the diet in the profile: halal → "halal healthy restaurant", vegetarian → "vegetarian restaurant", vegan → "vegan restaurant", none → "healthy restaurant" (each in the screen language). So the diet word does go to Google as a search term, when the user taps. **Allergies are never put in the link.**
- **R-11** The card always says we cannot check restaurant food: "Tell the restaurant about your allergies." Places are Google's results, not our recommendation; no ratings or health claims from us.

## Month view 📅
- **R-12** The Week tab gets a "7 days / 30 days" switch above the numbers. 30 days = the last 30 days ending today (not the calendar month). The choice is remembered in `localStorage` (`lettuce.weekRange`). The tab keeps its name and path (`/week`).
- **R-13** In 30-day mode the same three numbers (meals eaten, average kcal on days with an estimate, use-soon food cooked) cover 30 days, from the existing `weekSummary(log, today, n)` in `lib/mealLog.ts`. The chart shows 30 thin bars; only every 7th day and today get a date label; tapping a bar shows that day, as now. The table view lists all 30 days.
- **R-14** The log already keeps the newest 400 entries (about 3 months), so no storage change. Still browser-only, like P2.

## Meal calendar 📅 (added 6 Dec, Isaac asked in the project chat; status: **proposed** R-17 to R-20)
- **R-17** Under the chart on the Week tab, a month calendar (Monday first) with ‹ › arrows. Days with food logged are green and show that day's kcal estimate. Arrows go back to the first month with a log and forward to this month; future days can't be tapped.
- **R-18** Tapping a day shows what was eaten at breakfast, lunch and dinner (emoji, name, kcal and protein per food) and the day's totals in the same nutrition grid as "Eaten today". Foods with no estimate are listed and counted, with the same "some have no estimate" warning.
- **R-19** Reads the same browser-only log (`lettuce.mealLog`, newest 400); no storage, contract or API change. Code: `lib/mealCalendar.ts`, `components/week/MealCalendar.tsx`.
- **R-20** Text in en, ms, zh (`lib/i18n/week.ts`, `cal*` keys). Tests in `lib/calendar.test.mjs`.
- **R-21** (Isaac, 6 Dec) The Week tab becomes **Summary** (EN), **Ringkasan** (BM), **总结** (中文), 📊, and moves to the last tab, after Health. Path stays `/week`. Titles say "Summary · last 7 days / 30 days".
- **R-22** The calendar also shows workouts done in Health (`lettuce.workoutLog`): 💪 on the day, and the day view lists each workout with minutes and kcal burned when known.
- **R-23** A 😴 Sleep card shows the planned bedtime, wake time and hours from Health (`lettuce.sleep`), or "not set" with a link. It says plainly these are planned times: nothing records when the user actually slept.

## Rules that apply to all of P3
- **R-15** All new text in `en`, `ms` and `zh` via `useT()` (in `lib/i18n/meals.ts` and `lib/i18n/week.ts`). No change to `lib/types.ts` (the video answer type lives in `lib/video.ts`), no change to `lib/allergy.ts`, no new npm dependency.
- **R-16** Tests in `lib/p3.test.mjs`: the Maps and YouTube link builders (encoding, diet words per language, no allergy in any link), `/api/video` input cleaning and every failure path answering `{ videoId: null }` (with a fake `fetch`, no real call), and the 30-day summary. `npm run check` passes before the PR. One real YouTube call only with the owner's go-ahead and key.

## Out of scope for P3
- Reading the phone's location; an in-app list or map of shops or restaurants; Google Places.
- Checking whether a restaurant dish is safe for an allergy.
- Price comparison or online grocery ordering.
- Cloud sync of the log. (Calendar months with arrows were out of scope on 5 Dec; added on 6 Dec as R-17 to R-20.)

## Open (not decided by this file)
- Who creates the YouTube key (Google Cloud project → YouTube Data API v3 → API key, restricted to that API) and adds it to Vercel. Without it, R-02 links still work on the live link.
- P3 is planned for Sun 7 Dec "only if P0–P2 are stable": P1 and P2 are merged to `main`, but the README Status table still says they are in review / not merged, and neither has been checked on a real phone.
