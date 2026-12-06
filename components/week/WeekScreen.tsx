"use client";
// P2 (Jingyu): weekly dashboard, now the last tab "Summary" (Isaac, 6 Dec): food, workouts and the sleep plan. Reads the "I ate this" log (lib/mealLog.ts) and shows the last 7 days:
// calories per day as columns, plus three numbers. No chart library: plain HTML/CSS, so no new dependency.
// P3 (Yunxi Kang): a "7 days / 30 days" switch (docs/intent/2026-12-05-p3-outside-world.md, R-12 to R-14). Same numbers,
// same chart; in 30-day mode only today and every 7th day before it get a date label.
import Link from "next/link";
import { useEffect, useState } from "react";
import { todayISO } from "@/lib/expiry";
import { useLang, useT } from "@/lib/i18n/useLang";
import { loadLog, weekSummary, type DaySummary, type MealLog } from "@/lib/mealLog";
import { loadRange, saveRange, showDateLabel, type Range } from "@/lib/weekRange";
import { loadWorkoutLog, movedOn, type WorkoutLog } from "@/lib/workout";
import { loadSavedSleep, sleepHours, tooShort, type SleepPrefs } from "@/lib/sleep";
import type { Lang } from "@/lib/types";
import MealCalendar from "./MealCalendar";
import s from "./week.module.css";

const LOCALE: Record<Lang, string> = { en: "en-MY", ms: "ms-MY", zh: "zh-CN" };

const fmt = (iso: string, lang: Lang, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(LOCALE[lang], { ...opts, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/** The top of the y-axis: the biggest day rounded up to a clean 500, never below 500. */
export const axisTop = (maxKcal: number) => Math.max(500, Math.ceil(maxKcal / 500) * 500);

export default function WeekScreen() {
  const t = useT();
  const lang = useLang();
  const [log, setLog] = useState<MealLog[] | null>(null);
  const [range, setRange] = useState<Range>(7);
  const [sel, setSel] = useState<number>(6); // today is the last column
  const [moves, setMoves] = useState<WorkoutLog[]>([]); // P4: "I did it" workouts
  const [sleep, setSleep] = useState<SleepPrefs | null>(null); // planned bed / wake times from Health

  useEffect(() => {
    const r = loadRange();
    setRange(r);
    setSel(r - 1);
    setLog(loadLog());
    setMoves(loadWorkoutLog());
    setSleep(loadSavedSleep());
  }, []);

  function pickRange(r: Range) {
    setRange(r);
    setSel(r - 1);
    saveRange(r);
  }

  if (log === null) return <main className={s.wrap} />;

  const long = range === 30;
  const last = range - 1;
  const week = weekSummary(log, todayISO(), range);
  const top = axisTop(Math.max(0, ...week.days.map((d) => d.kcal)));
  const maxIdx = week.days.reduce((best, d, i) => (d.kcal > week.days[best].kcal ? i : best), 0);
  // P4 (Yuanshu): minutes moved and calories burned, shown beside what was eaten, never as "net" (intent R-17)
  const movedDays = week.days.map((d) => movedOn(moves, d.date));
  const moved = movedDays.reduce((a, m) => ({ minutes: a.minutes + m.minutes, kcal: a.kcal + m.kcal, withKcal: a.withKcal + m.withKcal }), { minutes: 0, kcal: 0, withKcal: 0 });
  const workouts = moves.filter((e) => week.days.some((d) => d.date === e.date)).length;
  const label = (d: DaySummary) => fmt(d.date, lang, { weekday: "short", day: "numeric", month: "short" });
  const readout = (d: DaySummary) =>
    d.meals === 0
      ? t("week.dayNone", { day: label(d) })
      : d.estimated === 0
        ? t("week.dayNoKcal", { day: label(d), n: d.meals })
        : t("week.dayKcal", { day: label(d), kcal: d.kcal, n: d.meals });

  return (
    <main className={s.wrap}>
      <h1 className={s.title}>{t(long ? "week.title30" : "week.title")}</h1>
      <p className={s.subtitle}>{t(long ? "week.subtitle30" : "week.subtitle")}</p>

      <div className={s.range} role="group" aria-label={t("week.range")}>
        {([7, 30] as Range[]).map((r) => (
          <button key={r} type="button" className={`${s.rangeBtn} ${range === r ? s.rangeOn : ""}`} aria-pressed={range === r} onClick={() => pickRange(r)}>
            {t(r === 7 ? "week.range7" : "week.range30")}
          </button>
        ))}
      </div>

      {week.meals === 0 ? (
        <section className={s.card}>
          <p className={s.line}>{t(long ? "week.empty30" : "week.empty")}</p>
          <Link href="/" className={s.linkBtn}>
            {t("week.goMeals")}
          </Link>
        </section>
      ) : (
        <>
          <section className={s.tiles}>
            <div className={s.tile}>
              <span className={s.tileLabel}>🍳 {t("week.meals")}</span>
              <span className={s.tileValue}>{week.meals}</span>
              <span className={s.tileSub}>{t("week.mealsSub")}</span>
            </div>
            <div className={s.tile}>
              <span className={s.tileLabel}>🔥 {t("week.avg")}</span>
              <span className={s.tileValue}>{week.kcalDays ? `${week.avgKcal} ${t("meals.kcal")}` : "–"}</span>
              <span className={s.tileSub}>{t("week.avgSub", { n: week.kcalDays })}</span>
            </div>
            <div className={s.tile}>
              <span className={s.tileLabel}>🥬 {t("week.rescued")}</span>
              <span className={s.tileValue}>{week.rescued.length}</span>
              <span className={s.tileSub}>{week.rescued.length ? week.rescued.join(", ") : t("week.rescuedNone")}</span>
            </div>
          </section>

          <section className={s.card}>
            <h2 className={s.h2}>{t("week.chartTitle")}</h2>
            <p className={s.note}>{t("week.chartNote")}</p>

            <div className={`${s.chart} ${long ? s.long : ""}`} role="group" aria-label={t(long ? "week.chartLabel30" : "week.chartLabel")}>
              <div className={s.plot}>
                {[1, 0.5, 0].map((f) => (
                  <div key={f} className={s.grid} style={{ bottom: `${f * 100}%`, ...(f === 0 ? { borderTopColor: "transparent" } : {}) }}>
                    <span className={s.tick}>{Math.round(top * f)}</span>
                  </div>
                ))}
                <div className={s.cols}>
                  {week.days.map((d, i) => {
                    const on = i === sel;
                    // label only today and the highest day: a number on every bar would be noise
                    const showVal = d.kcal > 0 && (i === last || i === maxIdx);
                    return (
                      <button
                        key={d.date}
                        type="button"
                        className={`${s.col} ${on ? s.colOn : ""}`}
                        aria-pressed={on}
                        aria-label={readout(d)}
                        onClick={() => setSel(i)}
                        onFocus={() => setSel(i)}
                      >
                        {showVal && <span className={s.val}>{d.kcal}</span>}
                        <span className={s.bar} style={{ height: `${(d.kcal / top) * 100}%` }} />
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className={s.xaxis}>
                {week.days.map((d, i) => (
                  <span key={d.date} className={`${s.xlabel} ${i === last ? s.today : ""}`}>
                    {!long ? fmt(d.date, lang, { weekday: "short" }) : showDateLabel(i, range) ? fmt(d.date, lang, { day: "numeric", month: "numeric" }) : ""}
                  </span>
                ))}
              </div>
            </div>

            <p className={s.readout} aria-live="polite">
              {readout(week.days[sel])}
            </p>
            {week.noEstimate > 0 && <p className={s.warn}>{t("week.noEstimate", { n: week.noEstimate })}</p>}

            <details className={s.tableBox}>
              <summary>{t("week.table")}</summary>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th scope="col">{t("week.colDay")}</th>
                    <th scope="col">{t("week.colMeals")}</th>
                    <th scope="col">{t("week.colKcal")}</th>
                    <th scope="col">{t("week.colMoved")}</th>
                  </tr>
                </thead>
                <tbody>
                  {week.days.map((d) => (
                    <tr key={d.date}>
                      <th scope="row">{label(d)}</th>
                      <td>{d.meals || t("week.none")}</td>
                      <td>{d.estimated ? d.kcal : "–"}</td>
                      <td>{movedOn(moves, d.date).minutes || "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </section>
        </>
      )}

      <MealCalendar log={log} today={todayISO()} workouts={moves} />

      <section className={s.card} aria-label={t("week.movedTitle")}>
        <h2 className={s.h2}>{t("week.movedTitle")}</h2>
        {workouts === 0 ? (
          <p className={s.line}>
            {t("week.movedNone")}{" "}
            <Link href="/health" className={s.linkBtn}>
              {t("week.goHealth")}
            </Link>
          </p>
        ) : (
          <>
            <p className={s.line}>{t("week.movedLine", { min: moved.minutes, n: workouts })}</p>
            {moved.withKcal > 0 && <p className={s.note}>{t("week.movedKcal", { kcal: moved.kcal })}</p>}
          </>
        )}
      </section>
      {/* Summary (6 Dec): the sleep plan from Health. Planned times only: nothing records when the user really slept. */}
      <section className={s.card} aria-label={t("week.sleepTitle")}>
        <h2 className={s.h2}>{t("week.sleepTitle")}</h2>
        {sleep === null ? (
          <p className={s.line}>
            {t("week.sleepNone")}{" "}
            <Link href="/health" className={s.linkBtn}>
              {t("week.sleepGo")}
            </Link>
          </p>
        ) : (
          <>
            <p className={s.line}>
              {t("week.sleepLine", { bed: sleep.bed, wake: sleep.wake, h: sleepHours(sleep.bed, sleep.wake) })} · {t(`week.sleepDays_${sleep.days}`)}
            </p>
            {tooShort(sleep) && <p className={s.warn}>{t("week.sleepShort")}</p>}
            <p className={s.note}>{t("week.sleepNote")}</p>
          </>
        )}
      </section>
    </main>
  );
}
