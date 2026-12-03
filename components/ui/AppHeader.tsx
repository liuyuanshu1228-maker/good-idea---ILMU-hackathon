"use client";
// Member 4: the app header on every screen. Logo + language switcher on top, the three tabs below.
// Sticky, so on a phone the tabs are always one tap away.
import Link from "next/link";
import { usePathname } from "next/navigation";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";
import { useT } from "@/lib/i18n/useLang";
import s from "./ui.module.css";

// The order follows the flow: tell us about you → what's in your kitchen → today's meals
export const TABS = [
  { href: "/profile", emoji: "🙋", key: "common.tabProfile" },
  { href: "/pantry", emoji: "🧺", key: "common.tabPantry" },
  { href: "/", emoji: "🍳", key: "common.tabPlan" },
] as const;

export function HeaderView({ active, onTab }: { active: string; onTab?: (href: string) => void }) {
  const t = useT();
  return (
    <header className={s.header}>
      <div className={s.brandRow}>
        <span className={s.brand}>🥬 {t("common.appName")}</span>
        <LanguageSwitcher />
      </div>
      <nav className={s.tabs} aria-label={t("common.tabsLabel")}>
        {TABS.map((tab) => {
          const on = active === tab.href;
          const body = (
            <>
              <span aria-hidden="true">{tab.emoji}</span> {t(tab.key)}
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
      </nav>
    </header>
  );
}

export default function AppHeader() {
  return <HeaderView active={usePathname()} />;
}
