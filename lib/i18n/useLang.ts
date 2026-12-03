"use client";
// Shared: the current language in React. Works without a Provider, so it needs no change to app/layout.tsx.
import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_LANG, guessLang, isLang, LANG_KEY, t, type Lang } from "./index";

const EVENT = "lettuce:lang";

export function getLang(): Lang {
  if (typeof window === "undefined") return DEFAULT_LANG;
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // storage blocked: fall through to the browser's language
  }
  return guessLang(window.navigator?.language);
}

export function setLang(lang: Lang): void {
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // storage blocked: the choice lasts until the tab closes
  }
  document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange); // another tab changed it
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The current language. Every component using it re-renders when the user switches. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, () => DEFAULT_LANG);
}

/** `const t = useT(); t("pantry.title")` */
export function useT() {
  const lang = useLang();
  return useCallback((key: string, vars?: Record<string, string | number>) => t(lang, key, vars), [lang]);
}
