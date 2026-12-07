# Lettuce Eat 🥬📸

> **Snap your fridge, get healthy meals from what you already have, and stop throwing food away.**

*ILMUcode "Jom Bina" 2026 · Status: **P0–P4 live**, plus the 6–7 Dec additions below (README checked against `main` on 7 Dec 2026)*

**🌐 Live app: https://good-idea-ilmu-hackathon.vercel.app** (new link from 5 Dec; the old lettuce-eat-eta link is no longer used)

### Status

| Tier | State | What works |
|---|---|---|
| **P0** | ✅ Done 3 Dec, live | Profile (allergies, diet, goal, favourite cuisines) → Pantry (expiry colours, EN/BM/中文 names) → **Plan my day** with ILMU AI: breakfast, lunch, dinner from your pantry, allergy filter in code, detailed emoji steps, 🎲 swap dish, ➕ add dish, shopping list, switch language without losing the plan. Backup planner (14 recipes + one built from your pantry) if ILMU is down. |
| **P1** | ✅ Merged to `main` 4 Dec ([PR #6](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/6)), live (checked 5 Dec: 📸 scan button on Pantry). Accounts: [PR #23](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/23) merged 6 Dec, live, Supabase connected (checked 6 Dec) | 📸 **Fridge scan** (photo → ILMU lists the food with estimated expiry → user checks and fixes → saved; allergens and non-halal start unticked; "meat" must be picked as chicken / beef / pork...). 📊 **Nutrition** per dish + today's total with a salt warning. 🛒 **"Bought"** on the shopping list adds to the pantry. 👤 **Accounts (email + password) + cloud sync** of pantry, profile, meal log and plan (Supabase; login required on the live link from the 6 Dec login-required PR). Setup: `docs/architecture/overview.md` (P1). |
| **P2** | ✅ Merged to `main` 5 Dec ([PR #7](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/7)), live (checked 5 Dec) | 😴🌿🔥 **Mood tabs** (sent to the AI and the backup planner). ✓ **"I ate this"** on each dish, with an "Eaten today" total. 📈 **Week** tab (now called **Summary**, see 6–7 Dec below): calories per day, home-cooked meals, use-soon food cooked. Clearer wording on the Meals screen. The log follows your account since the 6 Dec accounts PR. Intent: `docs/intent/2026-12-04-p2-habits.md`. |
| **P3** | ✅ Merged to `main` 5 Dec ([PR #9](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/9)), live (checked 5 Dec: video search link and Maps links work) | 🎥 **Recipe video** under each dish's steps (was a YouTube search link; since 6 Dec a real recipe page and a direct video, see below). 🛍️ **Find a grocery shop near me** on the shopping list and 🍽️ **Eat out** card (Google Maps links, the app never reads your location, allergies never sent). 📅 **7 / 30 days** switch on the Summary tab. Intent: `docs/intent/2026-12-05-p3-outside-world.md`. |
| **P4** | ✅ Merged to `main` 5 Dec ([PR #13](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/13)), live (checked 5 Dec in the built-in browser: `/health` 200, `POST /api/log-text` answers; no real ILMU call made, not tried on a real phone) | 🗣️ **Log something else** on the Meals screen: type or dictate (keyboard 🎤) "nasi lemak and teh tarik for lunch" → ILMU splits it into foods with calories → check → added to "Eaten today" and Week. 💪 **Health** tab: 🏋️ a workout for your goal (10 / 20 / 30 min, home or gym, warm-up and cool-down always, safety note), "✓ I did it" goes to Week; ⚖️ optional weight for calories burned (computed in code, stays on the phone); 😴 bedtime and wake-up reminders through the phone's calendar (`.ics` or Google Calendar). Intent: `docs/intent/2026-12-05-p4-body-and-routine.md`. |

### Added 6–7 Dec (all merged to `main` and live)

| Feature | What it does | PR |
|---|---|---|
| 😴🌿🔥 **Mood banner** | Under the mood tabs, one line says what the mood means for the food (lazy: 15 min, one pan; light: less oil and salt; treat: comfort food kept as healthy as it can be). | [#16](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/16), [#17](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/17) |
| 🗑️ **Remove a dish** | Every recommended dish has Remove, for days you eat something else. | [#18](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/18) |
| 📸 **Log a meal from a photo** | In "Log something else", snap a restaurant or hawker meal → ILMU names the foods with calories → check → added to the log. The same photo gives the same answer. | [#18](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/18), [#20](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/20) |
| 🍳 **Logged food inside each meal** | Food you logged shows inside breakfast, lunch or dinner. "Eaten today" is grouped by meal; move an item with **Move to** or drag it (⠿). | [#19](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/19), [#20](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/20) |
| 📖🎥 **Real recipe and video per dish** | A similar real recipe page and one direct video (YouTube plays in the app), found by our server (TheMealDB, then Tavily), never a search page. | [#22](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/22) |
| 📅 **Meal calendar** | A month calendar; tap a day to see what was eaten per meal with the nutrition totals, plus workouts done 💪. | [#21](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/21), [#25](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/25) |
| 📊 **Summary tab** | The Week tab is renamed Summary / Ringkasan / 总结 and is the last tab, after Health. It adds workouts and a sleep card (the bedtime and wake-up you planned; the app does not track real sleep). | [#25](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/25) |
| 🔐 **Accounts, login required** | Email + password on `/account`; nothing shows until you sign in, so records stay in their owner's account. Pantry, profile, meal log, plan, mood, workouts, weight and sleep times sync to Supabase. Works with the phone's password manager. | [#23](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/23), [#24](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/24) |
| 🥬 **App icon** | Home-screen icon, favicon and web app manifest: the leafy-green emoji on cream (credit below). | [#26](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/26), [#27](https://github.com/liuyuanshu1228-maker/good-idea---ILMU-hackathon/pull/27) |

Every screen works in English, Bahasa Melayu and 中文; switching language keeps your plan.

**Run it yourself:** `npm install`, copy `.env.example` to `.env.local` and add `ILMU_API_KEY`, then `npm run dev`. Check the key with `npm run check:ilmu`, and the photo scan with `npm run check:scan` (or `npm run check:scan -- my-fridge.jpg`). Before a PR: `npm run check` (paths, progress note, tests, type check, build; GitHub runs it on every PR too). After a merge: `npm run check:live` (which tiers the live link serves; GitHub runs it after each production deploy).

## Where things live

| What | Where |
|---|---|
| Name, real user, features P0–P4 | [docs/product/product-plan.md](docs/product/product-plan.md) |
| Risks and the decision for each | [docs/product/risks-and-decisions.md](docs/product/risks-and-decisions.md) |
| Tech stack, architecture, languages, storage | [docs/architecture/overview.md](docs/architecture/overview.md) |
| Data contract | [lib/types.ts](lib/types.ts) (the only copy) |
| Timeline and who owns which files | [docs/plans/2026-12-03-week-plan.md](docs/plans/2026-12-03-week-plan.md) |
| Rubric and 2-minute demo script | [docs/plans/submission-and-demo.md](docs/plans/submission-and-demo.md) |
| Confirmed requirements for new features | [docs/intent/](docs/intent/) |
| Proof: real-user screenshots, test runs, ILMU checks | [docs/evidence/](docs/evidence/) |
| Session hand-off notes | [docs/progress/](docs/progress/) |
| Commands and facts for agents | [docs/agents/project-profile.md](docs/agents/project-profile.md) |
| Which docs to update before a push | [docs/agents/docs-sync.md](docs/agents/docs-sync.md) |
| Rules for AI agents | [AGENTS.md](AGENTS.md) |

---

## Team

Who owns what: `docs/plans/2026-12-03-week-plan.md`.

- Isaac Yong (`@isaacgit1234`): Pantry, profile and meal plan (P0)
- Yuanshu Liu (`@liuyuanshu1228-maker`): Fridge scan, nutrition, shopping list, login (P1); log by voice or text, Health tab (P4)
- Jingyu Zhang (`@whale311`): Mood tabs, "I ate this", Week tab (P2); demo video and submission
- Yunxi Kang (`@Arshi117`): Recipe videos, grocery and dine-out links, 7 / 30 days (P3)

## Credits

App icon leaf: [Twemoji](https://github.com/jdecked/twemoji) 1f96c (leafy green) by Twitter, Inc. and other contributors, licensed [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/), placed on our own background.
