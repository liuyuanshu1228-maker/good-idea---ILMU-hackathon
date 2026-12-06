# P1 addendum: one account per person, with a password

Status: **proposed** 6 Dec 2026, from Isaac's request in chat that day. Isaac confirms A-01 to A-07 by approving the PR. Changes the P1 login of `2026-12-04-p1-fridge-scan.md` (owner Yuanshu Liu): the magic link becomes the "forgot password" fallback.

Isaac, 6 Dec: "i want to set it so there's multiple user to use it ... account and password for every user".

## Why a password and not only the email link
Supabase's built-in email sender only delivers to the Supabase project's own team members and a few emails an hour, so a real user typing their own email would never get a magic link. Email + password with "Confirm email" turned off needs no email at all.

## Requirements
- **A-01** `/account` has two tabs, "Sign in" and "Create account": email, password (at least 6 characters, "show password" box). Errors are shown in en / ms / zh (wrong password, email taken, too short, too many tries, no internet). Logic: `lib/authErrors.ts` (tested).
- **A-02** Each account has ONE `user_state` row (Row Level Security: only its owner reads or writes it) holding the pantry, profile and, new, `extras`: meal log, today's plan, mood, workout preferences / log / today, body weight, sleep times and the Week tab range (`EXTRA_KEYS` in `lib/syncMerge.ts`). Language and caches (photo answers, videos) stay on the device.
- **A-03** Guest use keeps working exactly as before. The first sign-in on a device moves the guest data into the account; per item, what the account already has wins.
- **A-04** Signing out uploads the last changes, then clears that account's data from the device and reloads, so the next person on the same phone starts as a fresh guest. If the upload fails, the user stays signed in and is told why: no data is lost.
- **A-05** Signing in as a different person on a device never mixes the previous person's data into the new account.
- **A-06** No server code or secret: the browser uses the public anon key; RLS protects the rows. No passwords are stored or logged by us (Supabase Auth hashes them).
- **A-07** "Forgot password? Email me a login link" sends the existing magic link. It only reaches team members' inboxes until custom SMTP is set up in Supabase (out of scope for the hackathon).

Not in scope: password reset form, social login (Google), usernames without email, sharing a pantry between accounts.
