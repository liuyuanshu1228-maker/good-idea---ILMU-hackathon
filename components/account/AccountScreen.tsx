"use client";
// P1 (Member 2): email login (magic link, no password to remember) and sync status.
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { cloudEnabled, getServerStatus, getStatus, sendLoginLink, signOut, subscribeStatus, syncNow } from "@/lib/cloud";
import { useT } from "@/lib/i18n/useLang";
import styles from "@/components/pantry/pantry.module.css";

export default function AccountScreen() {
  const t = useT();
  const status = useSyncExternalStore(subscribeStatus, getStatus, getServerStatus);
  const [email, setEmail] = useState("");
  const [sendState, setSendState] = useState<"idle" | "sending" | "sent" | "error" | "bad">("idle");

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setSendState("bad");
      return;
    }
    setSendState("sending");
    setSendState(await sendLoginLink(email));
  }

  return (
    <main className={styles.wrap}>
      <h1 className={styles.title}>{t("account.title")}</h1>
      <p className={styles.subtitle}>{t("account.subtitle")}</p>

      {!cloudEnabled && <p className={`${styles.card} ${styles.meta}`}>{t("account.off")}</p>}

      {cloudEnabled && status.state === "signedOut" && (
        <form className={`${styles.card} ${styles.form}`} onSubmit={send}>
          <label className={styles.label}>
            <span>{t("account.email")}</span>
            <input
              className={styles.input}
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              placeholder={t("account.emailHint")}
              onChange={(e) => {
                setEmail(e.target.value);
                if (sendState !== "sending") setSendState("idle");
              }}
            />
          </label>
          <button className={styles.btn} type="submit" disabled={sendState === "sending"}>
            {sendState === "sending" ? t("account.sending") : t("account.send")}
          </button>
          {sendState === "sent" && <p className={styles.ok}>{t("account.sent")}</p>}
          {sendState === "error" && <p className={styles.error}>{t("account.sendFailed")}</p>}
          {sendState === "bad" && <p className={styles.error}>{t("account.badEmail")}</p>}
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
          <button className={styles.btnGhost} type="button" onClick={() => void signOut()}>
            {t("account.signOut")}
          </button>
          <p className={styles.meta}>{t("account.signOutNote")}</p>
        </section>
      )}
    </main>
  );
}
