# P3 addendum: a real recipe source and a direct video for every dish

Status: **proposed** 6 Dec 2026, written from Isaac's requests in chat that day. Isaac confirms R-17 to R-24 by approving the PR. Changes P3 R-01 and R-02 of `2026-12-05-p3-outside-world.md` (owner Yunxi Kang).

Isaac, 6 Dec: "每次推荐都要有 citation 和 ytb video", not only YouTube, "any website as long as with video steps by steps", and "I don't want it to be directed to the search page ... I want a direct video ... any safe and free website".

## What "citation" means here
The dishes are written by ILMU, so they have no source. A page found afterwards is **a similar real recipe**, not the dish's source, and the card says so. ILMU is never asked for links: a language model invents URLs that look real.

## Requirements
- **R-17** Under a dish's steps (opened by a tap, so nothing loads with the page), the card calls `GET /api/video?q=<dish>&lang=` and shows what the server really found: 📖 a similar recipe on a real website, and 🎥 one video.
- **R-18** Lookup order on the server (`lib/recipeSource.ts`), each step only for what is still missing:
  1. TheMealDB (free, no key): a meal whose main name words are all in our dish name gives its `strSource` page and its `strYoutube` video. Latin-script names only (TheMealDB is English).
  2. YouTube Data API v3 (`YOUTUBE_API_KEY`, optional, as R-03): one embeddable video.
  3. Tavily web search (`TAVILY_API_KEY`, optional, server-only, free 1,000 searches a month, no card): `<dish> <recipe word>` in the screen language for the recipe page (social and video sites skipped), and `<dish> <step-by-step words>` limited to YouTube, Bilibili, Vimeo and Dailymotion for the video.
- **R-19** No search-results pages anywhere (replaces R-02). If nothing is found, the card says "No verified video found" instead of a button.
- **R-20** A video link counts only if its address proves it is one video: a YouTube watch/short/embed/youtu.be id (11 characters), `bilibili.com/video/BV…`, `vimeo.com/<number>`, `dailymotion.com/video/<id>`. Channels, playlists and search pages are refused. Sites that often ask for a login (Facebook, TikTok, Instagram, Xiaohongshu) are not used.
- **R-21** YouTube videos play in the app (`youtube-nocookie.com`, as R-03) with a direct "Open on youtube.com" link to the same video. Other sites open the video page in a new tab.
- **R-22** Every link is checked on the server and again in the browser: https only, no user/password part, at most 300 characters. The site name shown comes from the URL itself.
- **R-23** Only the dish name leaves our server. Keys never reach the browser or a log. `/api/video` always answers 200; any failure means "nothing found". Answers that found something are cached on the server (200) and in the browser (`lettuce.videos`, 50), so a repeat costs no search.
- **R-24** Text in en, ms, zh (`lib/i18n/meals.ts`). The "recipe may use different ingredients, always check labels" note stays under every video. No change to `lib/types.ts` or `lib/allergy.ts`, no new npm dependency. Tests in `lib/recipeSource.test.mjs` with a fake `fetch`.

## Limits (said to Isaac)
- Not every dish will have a video: hiding the button is the honest result when nothing verified is found.
- Without `TAVILY_API_KEY` only TheMealDB runs, and it knows a few hundred English dishes, so most Malaysian and Chinese dishes show nothing.
- A normal recipe blog with a video on the page is not detected: that needs loading every page.
