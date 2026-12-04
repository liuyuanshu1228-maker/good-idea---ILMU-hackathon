# P2 real ILMU checks, 2026-12-04

Run by Jingyu on a Mac with `npm run check:mood` and `npm run check:ilmu` (branch `p2`, commit 980855a). Pantry: spinach, eggs, chicken, tomato, garlic, rice, tofu; profile: peanut allergy, halal, goal "healthier". Pasted output below; the paste did not include `light`, `craving` or `en`, so those are **not checked**.

| Run | Time | Meals | Safe | Removed | Notes |
|---|---|---|---|---|---|
| mood `lazy` (en) | 8.8 s | 3 | 3 | 0 | 12, 15, 15 min; 220, 180, 320 kcal (720 kcal for the day, low for "healthier"); 6, 7, 6 steps; nothing to buy |
| `ms` (no mood) | 8.2 s | 3 | 3 | n/a | **each meal came back with 1 step** |
| `zh` (no mood) | 7.2 s | 3 | 3 | n/a | 8, 9, 9 steps. Dinner "蒜香葱油调味白米饭" is only seasoned rice, and it listed 米饭 (rice) under "to buy" although rice was in the pantry |

## Found and fixed in the same branch
- **1-step recipes in Malay:** the parser cut every step at 300 characters, so a recipe the AI wrote as one long step lost most of it. `splitSteps` in `lib/parsePlan.ts` now re-cuts a recipe that has fewer than 3 steps into numbered parts or sentences. Cause not confirmed from the raw reply; re-run `ms` to see whether it shows 5 or more steps now.
- **"Buy rice" when rice is in the pantry:** 米饭, 大米, 白米饭, "nasi putih", "cooked rice" and similar were not known as rice (`lib/foods.ts`).
- **Seasoned rice as a dinner:** the prompt now says every meal needs a protein or vegetables as its main part (rule 11).

## Not checked
`light` and `craving` moods; `en` from `check:ilmu`; whether the three moods give clearly different dishes in real ILMU answers.
