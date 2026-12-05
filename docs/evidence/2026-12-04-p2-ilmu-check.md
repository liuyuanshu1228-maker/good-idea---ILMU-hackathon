# P2 real ILMU checks, 2026-12-04

Run by Jingyu on a Mac with `npm run check:mood` and `npm run check:ilmu` (branch `p2`, commit 980855a). Pantry: spinach, eggs, chicken, tomato, garlic, rice, tofu; profile: peanut allergy, halal, goal "healthier". Pasted output below; the paste did not include `light`, `craving` or `en`, so those are **not checked**.

| Run | Time | Meals | Safe | Removed | Notes |
|---|---|---|---|---|---|
| mood `lazy` (en) | 8.8 s | 3 | 3 | 0 | 12, 15, 15 min; 220, 180, 320 kcal (720 kcal for the day, low for "healthier"); 6, 7, 6 steps; nothing to buy |
| `ms` (no mood) | 8.2 s | 3 | 3 | n/a | **each meal came back with 1 step** |
| `zh` (no mood) | 7.2 s | 3 | 3 | n/a | 8, 9, 9 steps. Dinner "蒜香葱油调味白米饭" is only seasoned rice, and it listed 米饭 (rice) under "to buy" although rice was in the pantry |

## Second run (after the first fixes), `check:mood`, 3 moods, en

| Mood | Time | Total time | Total kcal | Steps | Notes |
|---|---|---|---|---|---|
| lazy | 5.6 s | 34 min (12, 14, 8) | 850 | 7, 7, 7 | nothing to buy |
| light | 9.0 s | 60 min | **600** (220, 195, 185) | 7, 7, 7 | below the 300 to 500 kcal per meal the prompt asked for; buy: cucumber |
| craving | 7.7 s | 85 min | 1160 | **1, 1, 1** | buy list had `none` as an item, `leek (or spring onion), leek` twice, and `none, onion, ginger, curry powder, garam masala` |

The three moods do give clearly different days (time, kcal, kind of dish). All 3 meals were safe in every run, 0 removed.

## Found and fixed in the same branch
- **1-step recipes in Malay:** the parser cut every step at 300 characters, so a recipe the AI wrote as one long step lost most of it. `splitSteps` in `lib/parsePlan.ts` now re-cuts a recipe that has fewer than 3 steps into numbered parts or sentences. Cause not confirmed from the raw reply; re-run `ms` to see whether it shows 5 or more steps now.
- **"Buy rice" when rice is in the pantry:** 米饭, 大米, 白米饭, "nasi putih", "cooked rice" and similar were not known as rice (`lib/foods.ts`).
- **Seasoned rice as a dinner:** the prompt now says every meal needs a protein or vegetables as its main part (rule 11).

- **"none" on the shopping list, and repeats:** `reconcile.ts` now drops placeholder items (none, nothing, tiada, 无...) and treats "leek (or spring onion)" and "leek" as one thing.
- **Light mood too small:** the mood text now says each meal is still 300 to 500 kcal, never below 250.
- **1-step recipes were not constant:** a third run of `craving` (en, 6.5 s, 3 safe, 0 removed; 100 min, 1020 kcal) gave 5, 8 and 7 steps and no buy-list problems. Cause still unknown (the raw `steps` were never captured while it happened). Safety net added in `app/api/plan/route.ts`: an AI recipe with fewer than 3 steps (after re-cutting) is replaced by a backup recipe for that slot, also for 🎲 and ➕. Tested against a fake ILMU server (`lib/p2guard.test.mjs`).

## Not checked
`en` from `check:ilmu`; the real cause of the 1-step recipes (if it comes back, `check:mood` now prints the raw `steps`).
