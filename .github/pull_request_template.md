<!-- Fill this in (agents: AGENTS.md "Always apply" and docs/agents/docs-sync.md). Delete lines that do not apply. -->

Docs: <!-- the docs check line: "updated <doc>, <doc>" or "no update needed" -->

## What and why
<!-- Which tier (P0–P4) or task, and the docs/intent R-numbers it implements, if any. -->

## Safety and contract
- [ ] `lib/allergy.ts` changed? <!-- no / yes: what -->
- [ ] `lib/types.ts` changed (a contract change, the team was told)? <!-- no / yes: what -->
- [ ] New environment variable? Added to `.env.example` and Vercel <!-- no / yes: name -->

## Checks
- [ ] `npm run check` passes (paths, progress note, tests, type check, build)
- [ ] UI change: `npm run dev` checked at phone size in en, ms and zh
- [ ] Today's `docs/progress/YYYY-MM-DD.md` has done, open and next
- [ ] README Status row updated if a tier started, finished or went live

## Not run
<!-- What you did not check: real ILMU call, a real phone, the live link... -->

## After merge (whoever merges)
- [ ] Vercel deployed: `npm run check:live` shows which tiers are live
- [ ] README Status rows set from that result (merged, PR number, live or not)
