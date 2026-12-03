"use client";
// Member 4: tab bar. Labels follow the chosen language.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/lib/i18n/useLang";

const TABS = [
  { href: "/profile", emoji: "🙋", key: "common.tabProfile" },
  { href: "/pantry", emoji: "🧺", key: "common.tabPantry" },
  { href: "/", emoji: "🍳", key: "common.tabPlan" },
];

export default function NavTabs() {
  const t = useT();
  const path = usePathname();
  return (
    <nav style={{ display: "flex", gap: 6, justifyContent: "center", padding: "12px 16px 0", flexWrap: "wrap" }}>
      {TABS.map((tab) => {
        const on = path === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={on ? "page" : undefined}
            style={{
              padding: "8px 14px",
              borderRadius: 999,
              border: "1px solid var(--line, #e6d5b5)",
              textDecoration: "none",
              background: on ? "var(--ink, #3b2f22)" : "#fff",
              color: on ? "#fff" : "var(--ink, #3b2f22)",
            }}
          >
            {tab.emoji} {t(tab.key)}
          </Link>
        );
      })}
    </nav>
  );
}
