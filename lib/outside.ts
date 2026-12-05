// P3 (Yunxi Kang): "where to buy" and "dine-out" as Google Maps links. Decisions: docs/intent/2026-12-05-p3-outside-world.md
// (R-07 to R-11). The app never reads the phone's location: Maps searches "near me" and asks the user itself.
// No key, no server call. Shopping items and allergies never go into a link; only the diet word does (R-10).
import type { Diet, Lang } from "./types";

/** Google Maps search URL (official "Maps URLs" format). On a phone it opens the Maps app. */
export const mapsSearchUrl = (query: string): string =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query.trim())}`;

/** R-07: a grocery shop / supermarket near me, in the screen language. */
export const GROCERY: Record<Lang, string> = {
  en: "grocery store near me",
  ms: "pasar raya berhampiran",
  zh: "附近 超市",
};

/** R-10: the search words follow the diet in the profile. */
export const DINE_OUT: Record<Lang, Record<Diet, string>> = {
  en: {
    none: "healthy restaurant near me",
    halal: "halal healthy restaurant near me",
    vegetarian: "vegetarian restaurant near me",
    vegan: "vegan restaurant near me",
  },
  ms: {
    none: "restoran makanan sihat berhampiran",
    halal: "restoran halal makanan sihat berhampiran",
    vegetarian: "restoran vegetarian berhampiran",
    vegan: "restoran vegan berhampiran",
  },
  zh: {
    none: "附近 健康餐厅",
    halal: "附近 清真 健康餐厅",
    vegetarian: "附近 素食餐厅",
    vegan: "附近 纯素餐厅",
  },
};

const DIETS: Diet[] = ["none", "halal", "vegetarian", "vegan"];

export const groceryUrl = (lang: Lang): string => mapsSearchUrl(GROCERY[lang]);

/** Any unknown diet counts as "none", so a damaged profile still gives a working link. */
export const dineOutUrl = (diet: unknown, lang: Lang): string =>
  mapsSearchUrl(DINE_OUT[lang][DIETS.includes(diet as Diet) ? (diet as Diet) : "none"]);
