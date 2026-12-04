# P1: fridge scan, nutrition, "Bought", login + sync

Status: **proposed**. Owner: Yuanshu. Confirm with "confirm R-01 to R-12" (or list the ones to change).

Note: this was written after the code (PR #6), because the intent rule landed on `main` while P1 was being built. Each R below describes what PR #6 already does, so confirming it means "keep this behaviour"; rejecting one means the PR changes before merge.

## Fridge scan
- **R-01** A 📸 button on the Pantry screen takes a photo (phone camera or gallery). The browser shrinks it to at most 1280 px JPEG before upload.
- **R-02** `POST /api/scan` sends the photo to ILMU once (`ilmu-mini-v3.3`, OpenAI `image_url` format) and returns `PantryItem[]`. The photo is never stored. Always answers 200; errors come back as `error: no_key | bad_image | too_big | ai_failed | nothing_found`.
- **R-03** Nothing is saved until the user checks the list: they can untick, rename, change the amount and the date of each item.
- **R-04** Expiry date order: a date printed on the label (if the AI read one) → our shelf-life table `lib/shelfLife.ts` (~70 foods) → the AI's guess → no date. Shown as "≈ guess" unless read from a label.
- **R-05** Items that fail the user's allergy or diet check (`whyUnsafe`) start unticked with a warning ("⚠️ Not halal").
- **R-06** If the AI only says "meat", "vegetable" or "fruit" (EN/BM/中文), the item can't be saved until the user picks which one (chicken / beef / pork / mutton / fish...). Picking re-runs the allergy and diet check.
- **R-07** If ILMU can't read images, `SCAN_BASE_URL` / `SCAN_API_KEY` / `SCAN_MODEL` point the scan at another OpenAI-compatible vision model without code changes.

## Nutrition
- **R-08** `Meal` gets an optional `nutrition` field (kcal, protein, carbs, fat, fibre, sugar, salt per serving). **Contract change** (optional field; old saved plans still load).
- **R-09** ILMU is asked for the numbers and they are checked in code (absurd values → no panel). Backup recipes have hand-written estimates; pantry-built dishes add up a portion table. Every number is labelled an estimate. Today's total shows a warning above 5 g salt (WHO daily limit).

## Shopping list
- **R-10** Each shopping-list item has "✓ Bought" (and "Bought everything"); it goes into the pantry with a shelf-life estimate. Undo removes it again.

## Login + sync
- **R-11** Optional: only on when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set; otherwise the app is exactly P0 (no 👤 button). Email magic-link login.
- **R-12** One `user_state` row per user (pantry + profile JSON, Row Level Security, `supabase/schema.sql`), not the separate tables in `docs/architecture/overview.md`. `localStorage` stays the working copy, so the app works offline; the cloud is a backup and a second-device copy. First sign-in merges this device's data into the account. Real tables come in P2 when meal logs need history.

## Out of scope for P1
- Storing photos (Supabase Storage), a desktop webcam button, meal history.
