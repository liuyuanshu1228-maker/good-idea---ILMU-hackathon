# Lettuce Eat 🥬📸

> **Snap your fridge, get healthy meals from what you already have, and stop throwing food away.**

*ILMUcode "Jom Bina" 2026 · Status: **P0 done and live** (3 Dec 2026)*

**🌐 Live app: https://lettuce-eat-eta.vercel.app**

### Status

| Tier | State | What works |
|---|---|---|
| **P0** | ✅ Done 3 Dec, live | Profile (allergies, diet, goal, favourite cuisines) → Pantry (expiry colours, EN/BM/中文 names) → **Plan my day** with ILMU AI: breakfast, lunch, dinner from your pantry, allergy filter in code, detailed emoji steps, 🎲 swap dish, ➕ add dish, shopping list, switch language without losing the plan. Backup planner (14 recipes + one built from your pantry) if ILMU is down. |
| P1 | Next (Fri 5 Dec) | Fridge photo scan, nutrition panel |

**Run it yourself:** `npm install`, copy `.env.example` to `.env.local` and add `ILMU_API_KEY`, then `npm run dev`. Check the key with `npm run check:ilmu`. Before a PR: `npm run check` (tests, type check, build).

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

- Isaac (`@isaacgit1234`): Pantry (P0)
- `[teammate name]` (`@liuyuanshu1228-maker`)
