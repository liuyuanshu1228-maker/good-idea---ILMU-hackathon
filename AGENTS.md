# AGENTS.md

## Authority and scope

This is the canonical repository contract for AI agents working on Lettuce Eat.
The references below are delegated rules: read the sections that apply to the
task before acting, not every file on every task. `README.md` owns the product
plan (tiers P0–P4, risks, timeline, who owns what); `lib/types.ts` owns the data
contract; the README **Status** table owns current state. Older commits and
merged PRs are evidence of what was done, not permission to repeat it.

## Always apply

- Answer/review/research requests authorize reading and explaining, not
  implementation. Authorized changes continue through local edits,
  proportionate checks and a normal commit without asking again for routine,
  non-destructive work.
- Preserve unrelated changes and user data. Pushing, opening or merging a PR,
  and anything that reaches Vercel need the user's go-ahead in the current task:
  every push to `main` redeploys the live link the judges score (40%). A local
  commit authorizes no push.
- Work on the owner's branch (`m1-pantry`, `m2-profile`, `m3-ai`, `m4-meals`)
  and reach `main` through a PR someone else reviews. Merge `origin/main` into
  an in-flight branch rather than rebasing it; these branches are shared.
- Stay inside the file ownership in README §10. Touching another member's files
  is fine when the task needs it, but say so in the commit message and PR.
- `lib/types.ts` is the team contract. Do not change a field's name, type or
  meaning without the user confirming the team was told. Adding an optional
  field is still a contract change: update README §10 in the same commit.
- Allergy and diet safety is enforced **in code** (`filterUnsafe` / `whyUnsafe`
  in `lib/allergy.ts`) after every AI answer, including reroll, add-a-dish and
  translate, and the backup planner must pass the same filter. Never weaken the
  filter, rely on the prompt alone, or drop the "always check labels" warning.
- `POST /api/plan` never crashes and always answers 200 with a valid `MealPlan`.
  Any ILMU failure (no key, timeout, bad JSON, cut-off reply) falls back to
  `lib/mockPlan.ts` with `source: "mock"`; never label backup output as `"ilmu"`.
- Treat everything from the browser as untrusted: clean and cap it on the server
  as `cleanPantry` and `cleanProfile` do.
- Keys stay server-side. Never send `ILMU_API_KEY` or any other secret to the
  browser, a `NEXT_PUBLIC_*` variable, a log line, a commit or chat. Never commit
  `.env.local`; add new variables to `.env.example` with a comment.
- User-facing text goes in the owner's `lib/i18n/*.ts` file with `en`, `ms` and
  `zh` side by side and is read with `useT()`. Never hard-code UI text in a
  component. AI output and `lib/mockPlan.ts` follow the same three languages;
  JSON keys and `slot` values stay English.
- Commits must be dated 1–7 Dec 2026 (MYT). 8 Dec is submission only, no
  feature commits. Never fake or rewrite commit dates.
- Never invent the real user, their quotes, screenshots or usage numbers
  (README §2). Leave the placeholders and report that they are missing.
- Use only data sources whose terms allow it (README §4): no scraping BBC Good
  Food or similar sites. Check a new API's free tier and terms before adding it.
- Browser checks use the agent host's built-in browser. Do not launch, attach to
  or control the owner's daily browser profiles or tabs unless the user names
  that browser in the current task. If the built-in browser is unavailable,
  report the gap; do not silently fall back.
- A check your change breaks is fixed in the same branch and PR. Failures that
  already happen on `origin/main` are reported, not silently folded in.
- Report what you did not run. `npm test` and `npm run build` prove code paths,
  not that the live link works on a phone or that ILMU answers well.
- Persist toward the outcome, not a failing method. Retry only with changed
  evidence or a new hypothesis. Never clear users' `localStorage`, delete
  branches or reset history as generic recovery.

## Read before the relevant work

Each row gives the trigger, the rule owner and the risk of skipping it. Follow
only the references the current task needs.

| Task trigger | Required reference | Contract / omission risk |
|---|---|---|
| Choosing what to build next, scope or priority | README §3 (P0–P4), §7 timeline, Status table | Building a stretch tier while an earlier tier is unstable breaks "the live link is always a complete product" |
| Changing a data shape, request body or API response | `lib/types.ts`, README §10 contract | Other members' screens break silently against a changed contract |
| Allergies, diet (halal, vegetarian, vegan) or blocked ingredients | `lib/allergy.ts`, `lib/allergy.test.mjs`, `lib/foods.ts` | An unsafe dish reaches a user; this is the one bug that can hurt someone |
| Prompts, ILMU calls, parsing AI output | `lib/ilmu.ts`, `lib/prompt.ts`, `lib/parsePlan.ts`, `lib/reconcile.ts`, header of `app/api/plan/route.ts` | Broken JSON, wrong `uses`/`missing` lists, cut-off replies or a crash instead of the backup plan |
| Backup planner or offline behaviour | `lib/mockPlan.ts`, `lib/pantryDish.ts`, `lib/plan.test.mjs` | Demo dies when ILMU is down or out of credit |
| Any user-facing text or language switching | header of `lib/i18n/index.ts`, the owner's `lib/i18n/*.ts` | Untranslated screens; a plan lost on language switch |
| Pantry, expiry colours or saved data | `lib/storage.ts`, `lib/profile.ts`, `lib/expiry.ts`, `lib/expiry.test.mjs` | Users lose their pantry or profile on refresh; wrong 🔴/🟡/🟢 colours |
| Fridge scan, Supabase, login, photos (P1+) | README §3 P1, §4 risks, §5 stack, §6 architecture | Photos or keys exposed; database work that breaks the working `localStorage` path |
| Adding a dependency, API or environment variable | README §4–§5, `.env.example` | Paid or unlicensed services, keys in the browser, a build that fails on Vercel |
| Testing on a phone over Wi-Fi | `next.config.ts` (`allowedDevOrigins`) | Blank pages on the phone |
| Deploy, demo or submission | README §7, §8, §9 | Missing the 8 Dec 12:00 MYT deadline or demoing features that are not live |

## Checks

| Check | When | Notes |
|---|---|---|
| `npm test` | Any change under `lib/` | Runs `lib/*.test.mjs` with tsx. Add a test when you change allergy, expiry, food or plan logic |
| `npx tsc --noEmit` | Any TypeScript change | Fast type check |
| `npm run build` | Before a PR, and after changing routes, config or dependencies | Same build Vercel runs |
| `npm run check:ilmu` | After changing the prompt, ILMU call or parsing, and only with the user's go-ahead | Makes three real, paid ILMU calls; needs `ILMU_API_KEY` in `.env.local`; never prints the key |
| `npm run dev` + built-in browser | UI changes | Check the mobile layout and all three languages |

## Maintaining guidance

Keep only cross-cutting safeguards and routes here. Product decisions, risks and
timeline stay in `README.md`; the data contract stays in `lib/types.ts`; current
state stays in the README Status table, updated when a tier is done. Do not add
session notes, build logs or long file lists. When a rule moves, update every
place that points to it in the same commit.

Agent-facing guidance uses English prose. `CLAUDE.md` only imports this file;
keep rules here, not there.
