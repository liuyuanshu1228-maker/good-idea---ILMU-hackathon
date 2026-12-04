# AGENTS.md

## Authority and scope

This is the canonical repository contract for AI agents working on Lettuce Eat.
The references below are delegated rules: read the sections that apply to the
task before acting, not every file on every task. When sources disagree: the
user's current request, then this file, then the owning doc below. If a doc
disagrees with the repo, trust the repo and report the drift.

Owners: `docs/product/` owns scope (tiers P0–P4) and risks; confirmed R-numbers
in `docs/intent/` own a feature's requirements (proposed items are not
requirements); `docs/architecture/overview.md` owns the stack and data flow;
`lib/types.ts` owns the data contract; `docs/plans/` owns the timeline and
owners; the README Status table owns what is live; the latest
`docs/progress/` note owns work in flight. `docs/agents/project-profile.md`
lists facts and commands, never permission.

Older commits, merged PRs and dated files in `docs/progress/` and
`docs/evidence/` are evidence for their date, not current instructions or
permission to repeat them.

## Always apply

- Answer/review/research requests authorize reading and explaining, not
  implementation. Authorized changes continue through local edits,
  proportionate checks and a normal commit without asking again for routine,
  non-destructive work.
- Preserve unrelated changes and user data. Pushing, opening or merging a PR,
  and anything that reaches Vercel need the user's go-ahead in the current task:
  every push to `main` redeploys the live link the judges score (40%). A local
  commit authorizes no push. So do deleting data, writing to a live Supabase
  project, paid API calls and messaging anyone. A go-ahead covers only the
  action it names, not later ones.
- Work on the owner's branch (P0: `m1-pantry`, `m2-profile`, `m3-ai`,
  `m4-meals`; from now on: one branch per tier, `p0-…` to `p4-…`) or a task branch,
  and reach `main` through a PR someone else reviews. Merge `origin/main` into
  an in-flight branch rather than rebasing it; these branches are shared.
- Each tier has one owner (`docs/plans/2026-12-03-week-plan.md`); do not split
  a tier's work across members. A tier may touch any file it needs; when it
  changes `lib/allergy.ts` or `lib/types.ts`, say so in the PR description.
- `lib/types.ts` is the team contract. Do not change a field's name, type or
  meaning without the user confirming the team was told. Adding an optional
  field is still a contract change: say so in the commit message and PR.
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
- Fridge photos, profiles and allergy data are private: no public storage, no
  logging them. A Supabase schema change or data deletion needs the user's
  go-ahead. Until Supabase is verified on the live link, the `localStorage`
  path keeps working and users keep their saved pantry and profile.
- UI text, AI output and `lib/mockPlan.ts` come in `en`, `ms` and `zh` via
  `useT()`, never hard-coded (header of `lib/i18n/index.ts`); JSON keys and
  `slot` values stay English.
- Commits must be dated 1–7 Dec 2026 (MYT). 8 Dec is submission only, no
  feature commits. Never fake or rewrite commit dates.
- Never invent the real user, their quotes, screenshots or usage numbers
  (`docs/product/product-plan.md`). Leave the placeholders and report that they are missing.
- Use only data sources whose terms allow it (`docs/product/risks-and-decisions.md`): no scraping BBC Good
  Food or similar sites. Check a new API's free tier and terms before adding it.
- Browser checks use the agent host's built-in browser. Do not launch, attach to
  or control the owner's daily browser profiles or tabs unless the user names
  that browser in the current task. If the built-in browser is unavailable,
  report the gap; do not silently fall back.
- A check your change breaks is fixed in the same branch and PR. Failures that
  already happen on `origin/main` are reported, not silently folded in.
- Report what you did not run. `npm test` and `npm run build` prove code paths,
  not that the live link works on a phone or that ILMU answers well.
- Decisions, specs, plans and evidence go in `docs/` (see the folder READMEs),
  not only in chat. A new tier or big feature (such as P1 fridge scan) needs a
  `docs/intent/` file the owner confirmed by R-numbers before any code. At the
  end of a working session, add done, open and next to today's
  `docs/progress/YYYY-MM-DD.md`, the same note the docs check writes to.
- Persist toward the outcome, not a failing method. Retry only with changed
  evidence or a new hypothesis. When blocked (a missing key, access, decision
  or deadline), stop and say what is needed. Never clear users' `localStorage`, delete
  branches or reset history as generic recovery.

## Read before the relevant work

Each row gives the trigger, the rule owner and the risk of skipping it. Follow
only the references the current task needs.

| Task trigger | Required reference | Contract / omission risk |
|---|---|---|
| Choosing what to build next, scope or priority | `docs/product/product-plan.md`, `docs/plans/2026-12-03-week-plan.md`, README Status table | Building a stretch tier while an earlier tier is unstable breaks "the live link is always a complete product" |
| Changing a data shape, request body or API response | `lib/types.ts`, `docs/architecture/overview.md` | Other members' screens break silently against a changed contract |
| Allergies, diet (halal, vegetarian, vegan) or blocked ingredients | `lib/allergy.ts`, `lib/allergy.test.mjs`, `lib/foods.ts`, `lib/foods.test.mjs` | An unsafe dish reaches a user; this is the one bug that can hurt someone |
| Prompts, ILMU calls, parsing AI output | `lib/ilmu.ts`, `lib/prompt.ts`, `lib/parsePlan.ts`, `lib/reconcile.ts`, header of `app/api/plan/route.ts` | Broken JSON, wrong `uses`/`missing` lists, cut-off replies or a crash instead of the backup plan |
| Backup planner or offline behaviour | `lib/mockPlan.ts`, `lib/pantryDish.ts`, `lib/plan.test.mjs` | Demo dies when ILMU is down or out of credit |
| Any user-facing text or language switching | header of `lib/i18n/index.ts`, the owner's `lib/i18n/*.ts` | Untranslated screens; a plan lost on language switch |
| Pantry, expiry colours or saved data | `lib/storage.ts`, `lib/profile.ts`, `lib/expiry.ts`, `lib/expiry.test.mjs` | Users lose their pantry or profile on refresh; wrong 🔴/🟡/🟢 colours |
| Starting a new tier or big feature | `docs/intent/README.md`, that tier in `docs/product/product-plan.md` | Code built on a guess the owner never confirmed |
| Fridge scan, Supabase, login, photos (P1+) | `docs/product/product-plan.md` (P1), `docs/product/risks-and-decisions.md`, `docs/architecture/overview.md` | Photos or keys exposed; database work that breaks the working `localStorage` path |
| Adding a dependency, API or environment variable | `docs/product/risks-and-decisions.md`, `docs/architecture/overview.md`, `.env.example` | Paid or unlicensed services, keys in the browser, a build that fails on Vercel |
| Look, colours or layout of a screen | `app/globals.css` (shared colours), `components/ui/` | Screens that look like different apps; a layout that breaks on a phone |
| Testing on a phone over Wi-Fi | `next.config.ts` (`allowedDevOrigins`) | Blank pages on the phone |
| Deploy, demo or submission | `docs/plans/2026-12-03-week-plan.md`, `docs/plans/submission-and-demo.md` | Missing the 8 Dec 12:00 MYT deadline or demoing features that are not live |
| Writing a file under `docs/` | that folder's `README.md` | Notes in the wrong place or format, so the next session misses them |

## Docs check before every push

Before every push, check the change (`git diff origin/main...HEAD` plus
uncommitted work) against the table below, then tell the developer the result
in one line.

- Docs need updating: name each doc, update it on the same branch, and add one
  line to `docs/progress/YYYY-MM-DD.md` (today, MYT) saying which doc changed and why.
- No doc needs updating: say "Docs: no update needed" and change nothing. Do not
  write a reason anywhere.

| If the change touches | Update |
|---|---|
| What works on the live link, or a tier is finished | README Status table |
| `lib/types.ts`, an API route, a request or response shape, storage keys | `docs/architecture/overview.md` |
| A dependency, environment variable, npm script, command or folder layout | `docs/agents/project-profile.md`; `.env.example` for new variables |
| Scope, priority, a feature added or dropped | `docs/product/product-plan.md` |
| A new risk, external API or decision with trade-offs | `docs/product/risks-and-decisions.md` |
| Owners, dates or the timeline | `docs/plans/2026-12-03-week-plan.md` |
| Demo or submission steps | `docs/plans/submission-and-demo.md` |
| A test run, ILMU check or real-user proof worth keeping | `docs/evidence/` |
| A rule in this file moved or a doc was renamed | Every place that points to it |

## Checks

| Check | When | Notes |
|---|---|---|
| `npm test` | Any change under `lib/` | Runs `lib/*.test.mjs` with tsx. Add a test when you change allergy, expiry, food or plan logic |
| `npx tsc --noEmit` | Any TypeScript change | Fast type check |
| `npm run build` | After changing routes, config or dependencies | Same build Vercel runs |
| `npm run check` | Before reporting done and before a PR | The one project check: test, type check, build |
| `npm run check:ilmu` | After changing the prompt, ILMU call or parsing, and only with the user's go-ahead | Makes three real, paid ILMU calls; needs `ILMU_API_KEY` in `.env.local`; never prints the key |
| `npm run dev` + built-in browser | UI changes | Check the mobile layout and all three languages |

## Maintaining guidance

Keep only cross-cutting safeguards and routes here. Product decisions, risks and
timeline stay in `docs/`; the data contract stays in `lib/types.ts`; current
state stays in the README Status table, updated when a tier is done; session
hand-offs go in `docs/progress/`. Do not add session notes, build logs or long file lists. When a rule moves, update every
place that points to it in the same commit.

Agent-facing guidance uses English prose. `CLAUDE.md` only imports this file;
keep rules here, not there.
