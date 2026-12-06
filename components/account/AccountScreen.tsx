"use client";
// P1 (Member 2): accounts with email + password (6 Dec), and sync status.
// Each person who uses the app makes their own account; their pantry, profile, meal log and plan follow them.
// With Supabase set up, components/auth/AuthGate.tsx shows this screen instead of any page until someone signs in.
// Without Supabase (local dev) there is no login and everything stays in this browser.
import { useState, useSyncExternalStore, type FormEvent } from "react";
import type { AuthResult } from "@/lib/authErrors";
import { MIN_PASSWORD } from "@/lib/authErrors";
import { cloudEnabled, getServerStatus, getStatus, sendLoginLink, signInWithPassword, signOut, signUp, subscribeStatus, syncNow } from "@/lib/cloud";
import { useT } from "@/lib/i18n/useLang";
import styles from "@/components/pantry/pantry.module.css";

type Mode = "signIn" | "signUp";

/**
 * Android Chrome: ask the phone's password manager to save the login right away (Credential Management API).
 * iPhone Safari has no such API; it offers to save on its own when the form is submitted and disappears.
 */
async function rememberLogin(id: string, password: string) {
  try {
    const w = window as unknown as { PasswordCredential?: new (d: { id: string; password: string }) => Credential };
    if (w.PasswordCredential && navigator.credentials?.store) await navigator.credentials.store(new w.PasswordCredential({ id, password }));
  } catch {
    // user said no, or the browser doesn't support it: nothing to do
  }
}
type Busy = "idle" | "busy";

export default function AccountScreen() {
  const t = useT();
  const status = useSyncExternalStore(subscribeStatus, getStatus, getServerStatus);
  const [mode, setMode] = useState<Mode>("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<Busy>("idle");
  const [result, setResult] = useState<AuthResult | "linkSent" | "linkFailed" | "notSaved" | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy("busy");
    setResult(null);
    const r = mode === "signUp" ? await signUp(email, password) : await signInWithPassword(email, password);
    setBusy("idle");
    if (r === "ok") {
      await rememberLogin(email.trim(), password);
      setPassword("");
    }
    setResult(r === "ok" ? null : r);
  }

  async function forgot() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setResult("badEmail");
      return;
    }
    setBusy("busy");
    const r = await sendLoginLink(email);
    setBusy("idle");
    setResult(r === "sent" ? "linkSent" : "linkFailed");
  }

  async function out() {
    setBusy("busy");
    const r = await signOut();
    setBusy("idle");
    if (r === "notSaved") setResult("notSaved");
  }

  const switchMode = (m: Mode) => {
    setMode(m);
    setResult(null);
  };
  const okMessage = result === "checkEmail" || result === "linkSent";

  return (
    <main className={styles.wrap}>
      <h1 className={styles.title}>{t("account.title")}</h1>
      <p className={styles.subtitle}>{t("account.subtitle")}</p>

      {!cloudEnabled && <p className={`${styles.card} ${styles.meta}`}>{t("account.off")}</p>}

      {cloudEnabled && status.state === "signedOut" && (
        // A real <form> with name / autocomplete on both fields, so iCloud Keychain and Google Password Manager
        // offer to save the login and later fill it behind Face ID / Touch ID / fingerprint.
        <form className={`${styles.card} ${styles.form}`} onSubmit={submit} method="post" action="/account" id="login-form" name="login">
          <div role="tablist" style={{ display: "flex", gap: 8 }}>
            <button type="button" role="tab" aria-selected={mode === "signIn"} className={mode === "signIn" ? styles.btn : styles.btnGhost} onClick={() => switchMode("signIn")}>
              {t("account.tabSignIn")}
            </button>
            <button type="button" role="tab" aria-selected={mode === "signUp"} className={mode === "signUp" ? styles.btn : styles.btnGhost} onClick={() => switchMode("signUp")}>
              {t("account.tabSignUp")}
            </button>
          </div>
          <label className={styles.label}>
            <span>{t("account.email")}</span>
            <input
              className={styles.input}
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              value={email}
              placeholder={t("account.emailHint")}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className={styles.label}>
            <span>{t("account.password")}</span>
            <input
              className={styles.input}
              id={mode === "signUp" ? "new-password" : "current-password"}
              name="password"
              required
              type={show ? "text" : "password"}
              autoComplete={mode === "signUp" ? "new-password" : "current-password"}
              value={password}
              minLength={mode === "signUp" ? MIN_PASSWORD : undefined}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label className={styles.meta} style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            {t("account.showPassword")}
          </label>
          {mode === "signUp" && <p className={styles.meta}>{t("account.passwordRule", { n: String(MIN_PASSWORD) })}</p>}
          <button className={styles.btn} type="submit" disabled={busy === "busy"}>
            {busy === "busy" ? t("account.working") : mode === "signUp" ? t("account.createBtn") : t("account.signInBtn")}
          </button>
          {result && <p className={okMessage ? styles.ok : styles.error}>{t(`account.r.${result}`)}</p>}
          {mode === "signIn" && (
            <button type="button" className={styles.btnGhost} onClick={() => void forgot()} disabled={busy === "busy"}>
              {t("account.forgot")}
            </button>
          )}
          <p className={styles.meta}>{t("account.noLogin")}</p>
        </form>
      )}

      {cloudEnabled && status.state !== "signedOut" && status.state !== "off" && (
        <section className={`${styles.card} ${styles.form}`}>
          <strong>{t("account.signedIn", { email: status.email ?? "" })}</strong>
          <p className={status.state === "error" ? styles.warn : styles.meta}>
            {status.state === "syncing" ? t("account.syncing") : status.state === "error" ? t("account.syncError") : t("account.synced")}
            {status.state === "synced" && status.at ? ` · ${new Date(status.at).toLocaleTimeString()}` : ""}
          </p>
          <button className={styles.btnGhost} type="button" onClick={() => void syncNow()} disabled={status.state === "syncing"}>
            {t("account.syncNow")}
          </button>
          <button className={styles.btnGhost} type="button" onClick={() => void out()} disabled={busy === "busy"}>
            {busy === "busy" ? t("account.working") : t("account.signOut")}
          </button>
          {result === "notSaved" && <p className={styles.error}>{t("account.r.notSaved")}</p>}
          <p className={styles.meta}>{t("account.signOutNote")}</p>
        </section>
      )}
    </main>
  );
}
