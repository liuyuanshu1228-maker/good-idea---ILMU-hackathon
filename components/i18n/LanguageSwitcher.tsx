"use client";
// Shared: EN / BM / 中文 buttons. Member 4 can place it in the app header (app/layout.tsx).
import { useEffect } from "react";
import { LANGS } from "@/lib/i18n";
import { setLang, useLang } from "@/lib/i18n/useLang";

const SHORT = { en: "EN", ms: "BM", zh: "中文" } as const;

export default function LanguageSwitcher() {
  const lang = useLang();
  // Keep <html lang> right after a reload too, so screen readers and Chinese fonts behave.
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  }, [lang]);
  return (
    <div role="group" aria-label="Language / Bahasa / 语言" style={{ display: "flex", gap: 4 }}>
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          title={l.label}
          aria-pressed={lang === l.code}
          onClick={() => setLang(l.code)}
          style={{
            font: "inherit",
            fontSize: "0.8rem",
            padding: "4px 10px",
            borderRadius: 999,
            border: "1px solid var(--line, #e6d5b5)",
            background: lang === l.code ? "var(--accent, #6aa84f)" : "transparent",
            color: lang === l.code ? "#fff" : "inherit",
            cursor: "pointer",
          }}
        >
          {SHORT[l.code]}
        </button>
      ))}
    </div>
  );
}
