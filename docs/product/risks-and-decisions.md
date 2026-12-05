# Risks and decisions

Owner of: known risks and the decision we took for each. Moved from README on 4 Dec 2026.

| Risk | Why it matters | Our decision |
|---|---|---|
| **BBC Good Food has no public API** | Scraping their recipes likely breaks their terms of use. We can't ship a product that depends on it. | Use a real recipe API instead: **[TheMealDB](https://www.themealdb.com/api.php)** (free test key), **[Spoonacular](https://spoonacular.com/food-api)** or **[Edamam](https://developer.edamam.com/)** (nutrition). Or let the AI generate the recipe and compute nutrition from ingredients. **Check each API's current free tier and terms before using it.** We can still link out to BBC Good Food as a reference. |
| **AI reads the fridge wrong** | Photos are messy: closed containers, bad light. | The user always confirms and edits the list (feature 2). The AI is a helper, not the source of truth. |
| **Expiry dates are guesses** | AI can't see a "best before" label from far away. | Show them as "about 3 days" estimates based on food type + date added. User can edit. |
| **Allergy safety** | A wrong suggestion can hurt someone. | Filter blocked ingredients **in code** after the AI answers, not just in the prompt. Show a warning: "Always check labels." |
| **Body-shape analysis from photos** | Unreliable, and body photos are very privacy-sensitive data. Bad for a 1-week build and for trust. | **Not in MVP.** Use a goal picker instead. If ever built: on-device only, no upload, explicit consent. |
| **Sleep alarms in a web app** | Browsers can't ring an alarm when the tab is closed. Web push on iPhone only works if the app is added to the Home Screen. | **Not in MVP.** Later: PWA push reminders, or a native app. |
| **Does ILMU accept images?** | ILMU is described as multimodal, but we haven't confirmed the API supports image input. | **Answered 4 Dec: yes**, `ilmu-mini-v3.3` reads photos in about 1.5 s (`docs/evidence/2026-12-04-p1-ilmu-image-check.md`). Fallback stays configurable: `SCAN_*` variables point the scan at another vision model. |
| **AI scan names are vague or dates are all the same** | Real test: raw chicken came back as "meat", and most items got the same 7 or 14 days. "Meat" can't be checked for halal or allergies. | Dates come from our shelf-life table first (`lib/shelfLife.ts`). "Meat" / "vegetable" / "fruit" can't be saved until the user picks which one; the pick re-runs the allergy and diet check. |
| **Nutrition numbers are estimates** | AI and hand-written numbers can be off; people may track calories with them. | Every number is labelled "estimate"; absurd AI values are dropped in code; no medical claims. |
| **P3 outside services (YouTube, Google Maps)** | Google Places needs a billing account and the user's location; a YouTube key has a daily quota (about 100 searches). | **Decided 5 Dec (`docs/intent/2026-12-05-p3-outside-world.md`):** Maps are plain "near me" links (no Places, no location in our app). YouTube is optional: no key or quota used up means a search link. Video answers are cached so a repeat tap costs nothing. |
| **API costs and keys** | Keys in the browser can be stolen. | All AI and API calls go through server routes; keys stay in Vercel environment variables. |
