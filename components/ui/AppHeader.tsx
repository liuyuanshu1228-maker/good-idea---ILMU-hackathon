"use client";
// Member 4: the app header on every screen. Logo + language switcher on top, the tabs below.
// Sticky, so on a phone the tabs are always one tap away.
import Link from "next/link";
import { usePathname } from "next/navigation";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";
import { cloudEnabled, getServerStatus, getStatus, subscribeStatus } from "@/lib/cloud";
import { useSyncExternalStore } from "react";
import { useT } from "@/lib/i18n/useLang";
import { useSignedIn } from "@/components/auth/AuthGate";
import s from "./ui.module.css";

// The order follows the flow: tell us about you → what's in your kitchen → today's meals → moving and sleep → a summary of it all
export const TABS = [
  { href: "/profile", emoji: "🙋", key: "common.tabProfile" },
  { href: "/pantry", emoji: "🧺", key: "common.tabPantry" },
  { href: "/", emoji: "🍳", key: "common.tabPlan" },
  { href: "/health", emoji: "💪", key: "common.tabHealth" }, // P4
  // Last: the summary of food, exercise and sleep (Isaac, 6 Dec). Path stays /week so old links keep working.
  { href: "/week", emoji: "📊", key: "common.tabWeek" }, // P2
] as const;

export function HeaderView({ active, onTab }: { active: string; onTab?: (href: string) => void }) {
  const t = useT();
  const gate = useSignedIn();
  const locked = gate === "out" || gate === "wait"; // login required: no tabs until signed in
  return (
    <header className={s.header}>
      <div className={s.brandRow}>
        <span className={s.brand}>🥬 {t("common.appName")}</span>
        <div className={s.right}>
          <LanguageSwitcher />
          {cloudEnabled && <AccountLink onTab={onTab} active={active === "/account"} />}
        </div>
      </div>
      {!locked && <nav className={s.tabs} aria-label={t("common.tabsLabel")}>
        {TABS.map((tab) => {
          const on = active === tab.href;
          const body = (
            <>
              <span aria-hidden="true" className={s.tabEmoji}>{tab.emoji}</span>
              <span className={s.tabLabel}>{t(tab.key)}</span>
            </>
          );
          return onTab ? (
            <button key={tab.href} type="button" className={`${s.tab} ${on ? s.on : ""}`} aria-current={on ? "page" : undefined} onClick={() => onTab(tab.href)}>
              {body}
            </button>
          ) : (
            <Link key={tab.href} href={tab.href} className={`${s.tab} ${on ? s.on : ""}`} aria-current={on ? "page" : undefined}>
              {body}
            </Link>
          );
        })}
      </nav>}
    </header>
  );
}

/** P1: 👤 next to the language switcher. A green dot when signed in and synced. Only shown if sync is set up. */
function AccountLink({ onTab, active }: { onTab?: (href: string) => void; active: boolean }) {
  const t = useT();
  const st = useSyncExternalStore(subscribeStatus, getStatus, getServerStatus);
  const body = (
    <>
      <span aria-hidden="true">👤</span>
      {st.state === "synced" && <span className={s.dot} aria-hidden="true" />}
    </>
  );
  const cls = `${s.account} ${active ? s.on : ""}`;
  return onTab ? (
    <button type="button" className={cls} aria-label={t("account.headerLabel")} onClick={() => onTab("/account")}>{body}</button>
  ) : (
    <Link href="/account" className={cls} aria-label={t("account.headerLabel")}>{body}</Link>
  );
}

export default function AppHeader() {
  return <HeaderView active={usePathname()} />;
}
