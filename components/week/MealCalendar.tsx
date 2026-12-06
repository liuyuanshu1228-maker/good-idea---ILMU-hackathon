"use client";
// Meal history calendar (Isaac, 6 Dec): a month grid on the Week tab. Days with food logged get a dot and their kcal;
// tap a day to see what was eaten at breakfast / lunch / dinner and that day's nutrition totals.
// Summary tab (6 Dec): days with a workout done in Health get 💪, and the day view lists those workouts.
// Months go back to the first one with a log (the log keeps about 3 months, lib/mealLog.ts MAX_LOG). Browser-only.
import { useState } from "react";
import { useLang, useT } from "@/lib/i18n/useLang";
import { CALENDAR_SLOTS, compareMonth, dayDetail, firstLoggedMonth, monthGrid, monthOf, shiftMonth, type Month } from "@/lib/mealCalendar";
import type { MealLog } from "@/lib/mealLog";
import type { Lang } from "@/lib/types";
import type { WorkoutLog } from "@/lib/workout";
import { NutritionTable } from "@/components/meals/NutritionPanel";
import s from "./week.module.css";

const LOCALE: Record<Lang, string> = { en: "en-MY", ms: "ms-MY", zh: "zh-CN" };
const MONDAYS = ["2024-01-01", "2024-01-02", "2024-01-03", "2024-01-04", "2024-01-05", "2024-01-06", "2024-01-07"]; // Mon to Sun

const fmt = (iso: string, lang: Lang, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE[lang], { ...opts, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export default function MealCalendar({ log, today, workouts = [] }: { log: MealLog[]; today: string; workouts?: WorkoutLog[] }) {
  const t = useT();
  const lang = useLang();
  const thisMonth = monthOf(today);
  const [month, setMonth] = useState<Month>(thisMonth);
  const [sel, setSel] = useState<string>(today);

  const first = firstLoggedMonth(log, workouts) ?? thisMonth;
  const canBack = compareMonth(month, first) > 0;
  const canNext = compareMonth(month, thisMonth) < 0;
  const rows = monthGrid(log, month, workouts);
  const monthLabel = fmt(`${month.y}-${String(month.m).padStart(2, "0")}-01`, lang, { year: "numeric", month: "long" });
  const showDay = sel.startsWith(`${month.y}-${String(month.m).padStart(2, "0")}-`);
  const day = showDay ? dayDetail(log, sel, workouts) : null;
  const missing = day ? day.total.meals - day.total.count : 0;

  const go = (n: number) => setMonth((m) => shiftMonth(m, n));

  return (
    <section className={s.card} aria-label={t("week.calTitle")}>
      <h2 className={s.h2}>{t("week.calTitle")}</h2>
      <p className={s.note}>{t("week.calNote")}</p>

      <div className={s.calHead}>
        <button type="button" className={s.calNav} onClick={() => go(-1)} disabled={!canBack} aria-label={t("week.calPrev")}>
          ‹
        </button>
        <strong className={s.calMonth} aria-live="polite">
          {monthLabel}
        </strong>
        <button type="button" className={s.calNav} onClick={() => go(1)} disabled={!canNext} aria-label={t("week.calNext")}>
          ›
        </button>
      </div>

      <table className={s.cal}>
        <thead>
          <tr>
            {MONDAYS.map((d) => (
              <th key={d} scope="col" abbr={fmt(d, lang, { weekday: "long" })}>
                {fmt(d, lang, { weekday: lang === "zh" ? "narrow" : "short" })}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((c, j) => {
                if (!c) return <td key={j} />;
                const future = c.date > today;
                const on = c.date === sel;
                const dayName = fmt(c.date, lang, { day: "numeric", month: "long" });
                const label =
                  (c.meals === 0 ? t("week.dayNone", { day: dayName }) : t("week.calDayLabel", { day: dayName, n: c.meals, kcal: c.kcal })) +
                  (c.moved > 0 ? t("week.calDayLabelMoved") : "");
                return (
                  <td key={j}>
                    <button
                      type="button"
                      className={`${s.calDay} ${c.meals ? s.calHas : ""} ${on ? s.calOn : ""} ${c.date === today ? s.calToday : ""}`}
                      disabled={future}
                      aria-pressed={on}
                      aria-label={label}
                      onClick={() => setSel(c.date)}
                    >
                      <span className={s.calNum}>{Number(c.date.slice(8))}</span>
                      <span className={s.calKcal}>
                        {c.meals > 0 ? (c.kcal > 0 ? c.kcal : "•") : ""}
                        {c.moved > 0 ? "💪" : ""}
                      </span>
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className={s.note}>{t("week.calLegend")}</p>

      {day === null ? (
        <p className={s.line}>{t("week.calPick")}</p>
      ) : (
        <div className={s.calDetail} aria-live="polite">
          <h3 className={s.h3}>{fmt(day.date, lang, { weekday: "long", day: "numeric", month: "long" })}</h3>
          {day.total.meals === 0 && day.workouts.length === 0 ? (
            <p className={s.line}>{t("week.calEmptyDay")}</p>
          ) : day.total.meals === 0 ? null : (
            <>
              <p className={s.line}>{t("week.calDaySum", { n: day.total.meals, kcal: day.total.kcal })}</p>
              {CALENDAR_SLOTS.map((slot) => {
                const here = day.bySlot[slot];
                if (here.length === 0) return null;
                return (
                  <div key={slot} className={s.calSlot}>
                    <p className={s.calSlotName}>{t(`meals.${slot}`)}</p>
                    <ul className={s.calList}>
                      {here.map((e) => (
                        <li key={e.id}>
                          <span>
                            {e.emoji} {e.name}
                          </span>
                          <span className={s.calMeta}>{e.nutrition ? `${e.nutrition.kcal} ${t("meals.kcal")} · ${t("meals.protein")} ${e.nutrition.protein} g` : t("week.calNoEst")}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              {day.total.count > 0 && <NutritionTable n={day.total} note={t("week.calTotalNote")} />}
              {missing > 0 && <p className={s.warn}>{t("meals.eatenPartial", { m: missing, n: day.total.meals })}</p>}
            </>
          )}
          {day.workouts.length > 0 && (
            <div className={s.calSlot}>
              <p className={s.calSlotName}>{t("week.calMoved")}</p>
              <ul className={s.calList}>
                {day.workouts.map((w) => (
                  <li key={w.id}>
                    <span>
                      {t("week.calMovedLine", { name: w.name || "💪", min: w.minutes })}
                      {w.kcal !== undefined ? t("week.calMovedKcal", { kcal: w.kcal }) : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
