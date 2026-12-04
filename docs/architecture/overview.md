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
| Stretch APIs | YouTube Data API v3, Google Places / Maps | Videos, dine-out, shops |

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

## The contract

`lib/types.ts` is the single source for the data contract (`PantryItem`, `Profile`, `Meal`, `MealPlan`, `PlanRequest`, `Lang`). Everyone codes against it. **Changing it needs a message to the whole team first.** Keeper: the Meals / deploy area owner (`docs/plans/2026-12-03-week-plan.md`).

`POST /api/plan` takes a `PlanRequest` and returns a `MealPlan`. Meal names, `why` and step text come back in `lang`; JSON keys and `slot` values stay in English.

## Languages and storage

**Languages (whole app): English, Bahasa Melayu, 中文.**
- Never type user-facing text straight into a component. Put it in **your own** file in `lib/i18n/` (`pantry.ts`, `profile.ts`, `meals.ts`: one per area), with all three languages side by side, and use `const t = useT(); t("pantry.title")`.
- `lib/i18n/index.ts`, `useLang.ts`, `common.ts` and `components/i18n/LanguageSwitcher.tsx` are shared and already on `main`. Isaac keeps them.
- AI: send `lang` into the prompt ("Answer in Bahasa Melayu") and keep `mockPlan.ts` in all three languages, so the fallback matches too.
- Header: `<LanguageSwitcher />` sits in the header in `app/layout.tsx`.
- Missing translations fall back to English, so nothing breaks while text is half-done.

**P0 storage:** browser `localStorage` only (keys `lettuce.pantry`, `lettuce.profile` and `lettuce.lang`). No login, no Supabase yet. This keeps P0 simple and reliable. Supabase comes in P1/P2 when we need photos and history.
