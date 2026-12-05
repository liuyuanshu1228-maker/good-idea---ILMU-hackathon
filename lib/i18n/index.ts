// Shared: English / Bahasa Melayu / 中文 for the whole app. No React here, so the server can use it too.
//
// How to add your text: put your words in your own file (pantry.ts, profile.ts, meals.ts),
// all three languages side by side. Keys get your file's prefix: "pantry.title", "meals.planMyDay".
// In a component:   const t = useT();   t("pantry.title")   t("pantry.inDays", { n: 3 })
// A key missing in "ms" or "zh" falls back to English, so a half-translated screen never breaks.

import { account } from "./account";
import { common } from "./common";
import { health } from "./health";
import { meals } from "./meals";
import { pantry } from "./pantry";
import { profile } from "./profile";
import { week } from "./week";

export type Lang = "en" | "ms" | "zh";
export type Dict = Record<string, string>;
export type Strings = { en: Dict; ms: Dict; zh: Dict };

export const LANGS: { code: Lang; label: string }[] = [
  { code: "en", label: "English" },
  { code: "ms", label: "Bahasa Melayu" },
  { code: "zh", label: "中文" },
];

export const LANG_KEY = "lettuce.lang";
export const DEFAULT_LANG: Lang = "en";

const SECTIONS: Record<string, Strings> = { common, pantry, profile, meals, account, week, health };

// Flatten { pantry: { en: { title } } } into { en: { "pantry.title": ... } } once, at load time.
const DICT: Record<Lang, Dict> = { en: {}, ms: {}, zh: {} };
for (const [prefix, strings] of Object.entries(SECTIONS)) {
  for (const lang of ["en", "ms", "zh"] as const) {
    for (const [key, value] of Object.entries(strings[lang])) DICT[lang][`${prefix}.${key}`] = value;
  }
}

export function isLang(x: unknown): x is Lang {
  return x === "en" || x === "ms" || x === "zh";
}

/** Translate a key. `{name}` in the text is replaced by vars.name. */
export function t(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let s = DICT[lang][key] ?? DICT.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}

/** Best first guess from the browser's language, used before the user picks one. */
export function guessLang(browserLang: string | undefined): Lang {
  const l = (browserLang ?? "").toLowerCase();
  if (l.startsWith("zh")) return "zh";
  if (l.startsWith("ms") || l.startsWith("id")) return "ms";
  return "en";
}
