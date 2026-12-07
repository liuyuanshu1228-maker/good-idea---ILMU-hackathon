# Real users: mall user test, 4 Dec 2026

Reported by Isaac and written down on 7 Dec 2026. On 4 Dec the typed pantry, allergy profile and meal plan (P0) were live.

## Wei Kian, 21, a university student in Subang

- **Problem:** He often forgets what he bought at the supermarket, so ingredients go to waste.
- **What he did:** He typed in his ingredients, and the AI recommended dishes that use the items expiring soonest first.
- **His words:** "I didn't know how to cook with leftovers. Now, with the AI's suggestions, it's never a problem."
- **Feedback:** He found typing every item repetitive and wanted to scan instead. Photo scanning was already planned on 3 Dec (P1, `docs/intent/2026-12-04-p1-fridge-scan.md`) and was shipped after, so his feedback confirms that priority; it did not cause the feature.

## Encik Shah, 48, a father of 4

- **Problem:** He is too busy to cook, so he eats at mamak most days and doesn't track what he eats.
- **What he did:** He tried the meal suggestions.
- **His words:** "I didn't know fried chicken was so unhealthy."
- **Feedback:** He asked for a way to log meals he eats out, a monthly record, and exercise suggestions. After the test we built photo meal logging and a monthly calendar (6 Dec). Exercise suggestions are future work.

## Screenshots

![The app's "Scan a photo of your fridge" button](scan-photo-button.png)

`scan-photo-button.png` shows the scan feature Wei Kian asked for (the "📷 Scan a photo of your fridge" button on the Pantry tab). It is a screenshot of the feature, **not** a screenshot from the mall test.

![The app's monthly Calendar](monthly-calendar.png)

`monthly-calendar.png` shows the monthly Calendar (tap a day to see what you ate, its nutrition and workouts), built on 6 Dec (PR #21) after Encik Shah asked for a monthly record. It is a screenshot of the feature, **not** a screenshot from the mall test: 4 Dec is just the selected day, and no food was logged in it.

## Still to collect

- Photos from the mall test, or a message from either user (stronger proof than our written summary).
