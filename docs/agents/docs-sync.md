# Docs check before every push

`AGENTS.md` sends every agent here before a push. Teammates do not need to know
the `docs/` layout: the agent checks it for them.

1. Run `git fetch`, then compare the change (`git diff origin/main...HEAD` plus
   uncommitted work) against the table below. The table is the minimum: also
   search README and `docs/` for words the change makes wrong (a dropped
   feature or service, an old name, a branch name), e.g. `git grep -i places`.
2. Tell the developer the result in one line:
   - Docs need updating: name each doc, update it on the same branch, and add
     one line to `docs/progress/YYYY-MM-DD.md` (today, MYT) saying which doc
     changed and why. Result: `Docs: updated <doc>, <doc>`.
   - No doc needs updating: change nothing and write no reason anywhere.
     Result: `Docs: no update needed`.
3. When opening a PR, put the same line in its description, so the reviewer
   sees it. The PR template (`.github/pull_request_template.md`) has a slot for it.

`npm run check` fails when the branch changes `app/`, `components/`, `lib/` or
`scripts/` but no note in `docs/progress/`. After a merge, `npm run check:live`
says which tiers the live link serves; copy that into README Status.

| If the change touches | Update |
|---|---|
| What works on the live link, or a tier is finished | README Status table |
| `lib/types.ts`, an API route, a request or response shape, storage keys | `docs/architecture/overview.md` |
| A dependency, environment variable, npm script, command or folder layout | `docs/agents/project-profile.md`; `.env.example` for new variables |
| Scope, priority, a feature added or dropped | `docs/product/product-plan.md` |
| A new risk, external API or decision with trade-offs | `docs/product/risks-and-decisions.md` |
| Owners, dates or the timeline | `docs/plans/2026-12-03-week-plan.md` |
| Demo or submission steps | `docs/plans/submission-and-demo.md` |
| Behaviour that differs from a confirmed R-number | That `docs/intent/` file; the owner confirms the change |
| A test run, ILMU check or real-user proof worth keeping | `docs/evidence/` |
| A rule in `AGENTS.md` moved or a doc was renamed | Every place that points to it |
