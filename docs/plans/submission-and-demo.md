# Submission and demo

Owner of: how we score against the rubric and the 2-minute demo script. Moved from README on 4 Dec 2026.

## How this maps to the judging rubric

*(Weights from the T&Cs as quoted elsewhere, to be confirmed.)*

| Criterion | Weight | How Lettuce Eat scores |
|---|---|---|
| **Works, live** | 40% | Priority tiers mean the live link is always a complete product. MVP (P1) by Fri, two days of fixing before submit. Live on Vercel until 14 Dec. |
| **Real-user usefulness** | 30% | A real student scans their real fridge. We measure: meals cooked at home, items used before expiry. |
| **Creativity** | 20% | Photo → pantry → expiry-aware meal plan, with mood tabs and cute emoji steps. Uses ILMU, Malaysia's own AI. |
| **Demo** | 10% | Short, real, and shows the full loop in under 2 minutes (below). |

---

## Demo plan (2 minutes)

| Time | Scene |
|---|---|
| 0:00–0:15 | The problem: real user opens a fridge full of forgotten food. "What do I even eat?" |
| 0:15–0:40 | 📸 Snap the fridge → ingredient list with expiry dates appears → user fixes one wrong item |
| 0:40–1:15 | "Plan my day" → breakfast, lunch, dinner from what's there, expiring spinach used first, peanut dish blocked (allergy) |
| 1:15–1:35 | 👩‍🍳 Cute emoji cooking steps + nutrition panel (+ "I ate this" → today's calories, if P2 is built) |
| 1:35–1:50 | 🛒 Missing ingredients list (+ YouTube video / nearest shop if built) |
| 1:50–2:00 | Real user's one-line quote + "Lettuce Eat: lettuce eat what's in your fridge." + live link |

## Shot list (5 Dec, matches what is live)

Live link: https://good-idea-ilmu-hackathon.vercel.app. Record on a phone (screen recording) at normal speed; cut waiting time in editing.

**Prepare before recording**
- Fresh browser (or private tab) so nothing old shows; pick the language you will narrate in.
- Profile: **peanut allergy + halal**, goal "healthier" (so the allergy block and "not halal" warning can appear).
- A real fridge with: a bunch of spinach or leafy greens (soon to expire), raw chicken in a tray, eggs, a few vegetables, and **one non-halal or peanut item** (e.g. peanut butter) to show the safety check.
- Check the ILMU key works first: "Plan my day" must say "Planned by ILMU AI", not the backup.

| Time | Scene | Tap | Say (idea) |
|---|---|---|---|
| 0:00–0:15 | Problem | Open the real fridge | "Food goes bad because we forget what we have." |
| 0:15–0:45 | 📸 Scan (P1) | Pantry → 📸 → take photo → review list: tap **chicken** on the "Which meat?" row; show peanut butter unticked with "⚠️ not for you" → Add | "One photo. It guesses expiry dates; I check and fix." |
| 0:45–1:10 | Plan (P0) | Meals → mood 🌿 Light → **Plan my day** | "Three meals from what I have, spinach first because it expires first." |
| 1:10–1:30 | Cook (P0/P1) | Open steps of one dish → 📊 Nutrition → today's total | "Cute steps, and the nutrition is estimated." |
| 1:30–1:45 | Buy / outside (P1/P3) | Shopping list → **✓ Bought** on one item; tap 🎥 video link or 🛍️ grocery shop | "Missing items go to a list; one tap and it's in my pantry." |
| 1:45–1:55 | Habit (P2) | **✓ I ate this** → 📈 Week | "It tracks what I really cooked." |
| 1:55–2:00 | Close | Real user's quote (only if real, see `docs/plans/real-user-kit.md`) + link | "Lettuce eat what's in your fridge." |

Do not show: cloud login (not set up on the live link), embedded YouTube (no key), anything not live.

**One-liner (draft):** *Lettuce Eat turns a photo of your fridge into a healthy breakfast, lunch and dinner plan that uses your food before it expires.*
