// Sample pantry for first-time users and the demo video, in the user's language.
import { addDays, todayISO } from "@/lib/expiry";
import { t, type Lang } from "@/lib/i18n";
import { newId, type PantryItem } from "@/lib/storage";

const DAYS = [1, 10, 2, 4, 3, null, 20]; // same order as pantry.demoNames

export function demoItems(lang: Lang): PantryItem[] {
  const today = todayISO();
  const names = t(lang, "pantry.demoNames").split("|");
  const qtys = t(lang, "pantry.demoQtys").split("|");
  return names.map((name, i) => {
    const days = DAYS[i] ?? null;
    return {
      id: newId(),
      name,
      qty: qtys[i] ?? "",
      addedOn: today,
      expiresOn: days === null ? null : addDays(today, days),
    };
  });
}
