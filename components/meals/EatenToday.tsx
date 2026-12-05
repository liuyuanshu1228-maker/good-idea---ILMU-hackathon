"use client";
// P2 (Jingyu): today's "I ate this" log on the Meals screen: total, and each dish with a way to remove it.
import Link from "next/link";
import { totalOf, type MealLog } from "@/lib/mealLog";
import { useT } from "@/lib/i18n/useLang";
import s from "./meals.module.css";
import { NutritionTable } from "./NutritionPanel";

export default function EatenToday({ entries, onRemove }: { entries: MealLog[]; onRemove: (id: string) => void }) {
  const t = useT();
  if (entries.length === 0) return null;
  const total = totalOf(entries);
  const missing = total.meals - total.count;
  return (
    <section className={`${s.card} ${s.eaten}`} aria-label={t("meals.eatenTitle")}>
      <strong>{t("meals.eatenTitle")}</strong>
      <p className={s.eatenSum}>{t("meals.eatenSummary", { n: total.meals, kcal: total.kcal })}</p>
      <ul className={s.eatenList}>
        {entries.map((e) => (
          <li key={e.id}>
            <span className={s.shopName}>
              {e.emoji} {e.name}
              {e.nutrition && <span className={s.meta}> · {e.nutrition.kcal} {t("meals.kcal")}</span>}
            </span>
            <button className={s.mini} onClick={() => onRemove(e.id)} aria-label={`${t("meals.eatenRemove")}: ${e.name}`}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      {total.count > 0 && <NutritionTable n={total} note={t("meals.eatenEstimate")} />}
      {missing > 0 && <p className={s.warn}>{t("meals.eatenPartial", { m: missing, n: total.meals })}</p>}
      <Link href="/week" className={s.linkBtn}>
        {t("meals.seeWeek")}
      </Link>
    </section>
  );
}
