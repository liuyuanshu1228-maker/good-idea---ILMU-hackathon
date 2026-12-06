# P1 addendum: one account per person, with a password

Status: **proposed** 6 Dec 2026 (A-01 to A-07 shipped in PR #23; A-08 to A-10 added the same day), from Isaac's request in chat that day. Isaac confirms A-01 to A-07 by approving the PR. Changes the P1 login of `2026-12-04-p1-fridge-scan.md` (owner Yuanshu Liu): the magic link becomes the "forgot password" fallback.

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

## Login required (added 6 Dec, after PR #23 went live)
Isaac, 6 Dec: "i want it to first appear with the login pages first so my records will never appears in someone account as well. every trackable record is only appear in his own private account and not public".

- **A-08** With Supabase set up, the app opens on the login / sign-up screen; no tab or page shows until someone is signed in (`components/auth/AuthGate.tsx`, `lib/authGate.ts`). This replaces A-03: there is no guest use on the live link. Without Supabase (local dev) the app still works with no login.
- **A-09** The first sign-in of an account on a device takes ONLY that account's records. Anything already on the device (old guest data, another person's leftovers) is cleared, never merged in. This replaces the guest import of A-03.
- **A-10** Judges and new users sign up in seconds: any email + 6-character password, no confirmation email (Confirm email stays off), and the login screen says so.
- **A-11** Isaac, 6 Dec: "make it connected with the ios and android auto type password ... and also with faceid or touchid". The login form is a real `<form>` with `name`/`id` and `autocomplete="username"` + `current-password` / `new-password`, so iCloud Keychain and Google Password Manager offer to save the login and fill it behind Face ID / Touch ID / fingerprint. On Android Chrome the app also asks to save it (`navigator.credentials.store`). The Supabase session stays saved and refreshes itself, so people rarely sign in again. Passkeys (sign in with Face ID and no password) are a later option, not built.

Not in scope: password reset form, social login (Google), usernames without email, sharing a pantry between accounts.
