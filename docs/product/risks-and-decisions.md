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
| **Does ILMU accept images?** | ILMU is described as multimodal, but we haven't confirmed the API supports image input. | Test on day 1. Fallback: a vision model for the photo step, ILMU for meal planning and chat. |
| **API costs and keys** | Keys in the browser can be stolen. | All AI and API calls go through server routes; keys stay in Vercel environment variables. |
