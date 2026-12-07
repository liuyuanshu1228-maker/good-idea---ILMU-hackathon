# Project profile

verified: 5225434 (2026-12-04)

Facts only, each with its source. Rules live in `AGENTS.md`. If the repo disagrees with this file, trust the repo and update this file.

## What it is
- Lettuce Eat: pantry → allergy-safe breakfast, lunch and dinner plan from ILMU AI, in English, Bahasa Melayu and 中文 (source: README.md)
- Live link: https://good-idea-ilmu-hackathon.vercel.app (from 5 Dec; the old https://lettuce-eat-eta.vercel.app is no longer used), deployed by Vercel on every push to `main` (source: README.md, docs/plans/2026-12-03-week-plan.md)

## Stack
- Next.js 16 App Router, React 19, TypeScript strict (source: package.json, tsconfig.json)
- Path alias `@/*` → repo root (source: tsconfig.json)
- No database yet: browser `localStorage` keys `lettuce.pantry`, `lettuce.profile`, `lettuce.lang`, and from P2 `lettuce.mealLog`, `lettuce.mood`, from P3 `lettuce.videos`, `lettuce.weekRange`, from P4 `lettuce.workoutPrefs`, `lettuce.workoutLog`, `lettuce.workoutToday`, `lettuce.body`, `lettuce.sleep` (source: lib/workout.ts, lib/sleep.ts, components/health/HealthScreen.tsx, lib/storage.ts, lib/profile.ts, lib/i18n/index.ts, lib/video.ts, lib/weekRange.ts)

## Commands
- install: `npm ci` (source: package-lock.json)
- dev: `npm run dev` (source: package.json scripts.dev)
- test: `npm test` → `tsx --test lib/*.test.mjs` (source: package.json scripts.test)
- **check (the one command before a PR): `npm run check`** → `scripts/check-docs.mjs` (every path AGENTS.md names exists; code changed against `origin/main` needs a note in `docs/progress/`), test, `tsc --noEmit`, `next build` (source: package.json scripts.check)
- live link: `npm run check:live [-- url] [-- --strict]` → which tiers are deployed, free, no AI or YouTube call (source: package.json, scripts/check-live.mjs)
- real ILMU call: `npm run check:ilmu`, needs `ILMU_API_KEY` in `.env.local`, costs money (source: package.json, scripts/check-ilmu.ts)
- real ILMU photo scan: `npm run check:scan [-- photo.jpg]`, one paid call (source: package.json, scripts/check-scan.ts) — P1, PR #6

## Layout
- `app/`: pages `/`, `/pantry`, `/profile`, `/week`, `/account`, `/health` (P4); API routes `plan`, `scan`, `video`, `log-text` and `workout` (P4) under `app/api/` (source: app/)
- `components/<area>/`: UI per owner area: pantry, profile, meals, week, health (P4), account, sync, ui, i18n (source: components/)
- `lib/`: logic and tests (`*.test.mjs`); `lib/types.ts` is the data contract (source: lib/types.ts)
- `lib/i18n/`: UI text in en, ms, zh (source: lib/i18n/index.ts)
- `scripts/`: one-off tools and checks (source: scripts/check-ilmu.ts, scripts/check-docs.mjs, scripts/check-live.mjs); `scripts/app-icon.py` regenerates the app icon files from `scripts/assets/twemoji-1f96c.svg` (needs `pip install cairosvg`)
- `public/icons/`: home-screen / manifest icons; `app/icon.svg`, `app/apple-icon.png`, `app/favicon.ico`, `app/manifest.ts` are Next.js icon files
- `.github/workflows/`: GitHub Actions, no secrets: `check.yml` (`npm run check` on every PR and push to `main`), `pr-docs-line.yml` (PR description needs the `Docs:` line), `live.yml` (`check:live --strict` after each Vercel production deploy, or by hand) (source: .github/workflows/)
- `docs/`: intent, product, architecture, plans, evidence, progress, agents (source: README.md "Where things live")

## Environment
- `ILMU_API_KEY`, `ILMU_MODEL` (default `ilmu-mini-v3.3`) (source: .env.example)
- P1 (PR #6): optional `SCAN_BASE_URL`, `SCAN_API_KEY`, `SCAN_MODEL` (server-only); optional `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (source: .env.example)
- P3 (PR #9): optional `YOUTUBE_API_KEY`; 6 Dec addendum: optional `TAVILY_API_KEY` (both server-only, read by `/api/video` at request time) (source: .env.example)
- Phone testing over Wi-Fi allowed by `allowedDevOrigins` (source: next.config.ts)

## Unknowns
- Node version Vercel uses; `package.json` has no `engines` field
- Whether Vercel builds preview links for pull requests
- ~~Whether the ILMU API accepts images~~: yes, `ilmu-mini-v3.3` (source: docs/evidence/2026-12-04-p1-ilmu-image-check.md)
- No CI runs on pull requests yet
