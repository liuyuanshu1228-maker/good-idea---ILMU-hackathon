# P1: ILMU image input check, 2026-12-04

Run by Yuanshu on Windows 11 with a real `ILMU_API_KEY`, model `ilmu-mini-v3.3`, `https://api.ilmu.ai/v1`. Command: `npm run check:scan -- <photo>`.

| Photo | Code | Result |
|---|---|---|
| `scripts/test-fridge.jpg` (drawn test image with labels) | `3f623e4` | ✅ images work, 4.6 s, 5/5 items right (egg, milk, tomato, spinach, chicken breast 500 g) |
| Real fridge photo 2 (eggs, milk, yogurt, tomato, cucumber, carrot, cabbage, raw chicken, apples, orange, peppers) | `3f623e4` | ✅ 7.6 s, 12 items. Raw chicken came back as "meat"; amounts like "several" |
| same | `a4cd99c` (prompt: be specific, numbers only) | ✅ 1.6 s, 12 items. Still "meat"; every date the same (14 days) |
| same | `1737ae8` (shelf-life table first, "which meat?" picker) | ✅ 1.5 s, 12 items. Dates now differ: spinach 4 days, lettuce 5, tomato 6, milk 7, yogurt 10, egg/carrot/apple 21 |
| Real fridge photo 1 (cherry tomatoes, blueberries, milk, cola, greens, pork, pineapple, cabbage, carrots, peppers) | `a4cd99c` | ✅ 1.7 s, 12 items. Pork named correctly; pineapple cubes read as "cheddar cheese" |

Also checked by Yuanshu on localhost: scan in the web page, pick "chicken" for "meat", add to pantry, plan the day.

Findings that shaped the code: the model ignores "be specific about meat" in the prompt, and gives most items the same number of days. So both are handled in code (R-04, R-06 in `docs/intent/2026-12-04-p1-fridge-scan.md`).

Not checked: the scan on the live Vercel link, on an iPhone, or in Malay/Chinese UI with a real photo.
