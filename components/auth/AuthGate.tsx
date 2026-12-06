"use client";
// Login required (6 Dec, docs/intent/2026-12-06-p1-password-accounts.md A-08): when accounts are set up
// (NEXT_PUBLIC_SUPABASE_*), no screen shows until someone is signed in, so every record lives only in its owner's
// private account. Without Supabase (local dev) the app works as before.
import { useSyncExternalStore } from "react";
import AccountScreen from "@/components/account/AccountScreen";
import { gateFor } from "@/lib/authGate";
import { getServerStatus, getStatus, subscribeStatus } from "@/lib/cloud";
import { useT } from "@/lib/i18n/useLang";
import styles from "@/components/pantry/pantry.module.css";

export function useSignedIn() {
  return gateFor(useSyncExternalStore(subscribeStatus, getStatus, getServerStatus));
}

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const t = useT();
  const s = useSignedIn();
  if (s === "off" || s === "in") return <>{children}</>;
  if (s === "out") return <AccountScreen />;
  return (
    <main className={styles.wrap}>
      <p className={styles.meta} role="status">{t("account.loading")}</p>
    </main>
  );
}
