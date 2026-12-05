"use client";
// P1 (Member 4): nutrition per serving under a dish, and today's total under the plan. All numbers are estimates.
import { useT } from "@/lib/i18n/useLang";
import { NUTRIENTS } from "@/lib/nutrition";
import type { Nutrition } from "@/lib/types";
import s from "./meals.module.css";

const UNIT = (k: (typeof NUTRIENTS)[number]) => (k === "kcal" ? "" : " g");

/** "🔥 520 kcal · 💪 32 g" for the card's top line. */
export function NutritionBadge({ n }: { n?: Nutrition }) {
  const t = useT();
  if (!n) return null;
  return (
    <span className={s.meta}>
      {" · "}
      <span className={s.nw}>🔥 {n.kcal} {t("meals.kcal")}</span>
      {" · "}
      <span className={s.nw}>💪 {t("meals.protein")} {n.protein} g</span>
    </span>
  );
}

export function NutritionTable({ n, note }: { n: Nutrition; note: string }) {
  const t = useT();
  return (
    <div className={s.nutri}>
      <dl className={s.nutriGrid}>
        {NUTRIENTS.map((k) => (
          <div key={k} className={`${s.nutriCell} ${k === "kcal" ? s.nutriMain : ""}`}>
            <dt>{t(`meals.${k}`)}</dt>
            <dd>
              {n[k]}
              {UNIT(k)}
            </dd>
          </div>
        ))}
      </dl>
      <p className={s.nutriNote}>{note}</p>
    </div>
  );
}

export function DayTotal({ total }: { total: Nutrition & { count: number } }) {
  const t = useT();
  if (total.count === 0) return null;
  return (
    <section className={`${s.card} ${s.total}`}>
      <strong>{t("meals.dayTotal")}</strong>
      <NutritionTable n={total} note={t("meals.dayTotalNote", { n: total.count })} />
      {total.salt > 5 && <p className={s.warn}>{t("meals.saltHigh")}</p>}
    </section>
  );
}
