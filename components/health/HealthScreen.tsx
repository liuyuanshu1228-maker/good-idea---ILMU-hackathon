"use client";
// P4 (Yuanshu): the 💪 Health tab. Today's workout for the profile goal, optional body weight, sleep reminders.
// Requirements: docs/intent/2026-12-05-p4-body-and-routine.md (R-07 to R-16, R-20). Everything is kept in this browser.
import { signalSaved } from "@/lib/syncSignal";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { todayISO } from "@/lib/expiry";
import { useLang, useT } from "@/lib/i18n/useLang";
import { loadProfile } from "@/lib/profile";
import { buildIcs, googleCalendarUrl, loadSleep, saveSleep, sleepHours, tooShort, type SleepPrefs } from "@/lib/sleep";
import { newId } from "@/lib/storage";
import {
  MINUTES,
  cleanWeight,
  goalKey,
  kcalBurned,
  loadPrefs,
  loadWeight,
  loadWorkoutLog,
  savePrefs,
  saveWeight,
  saveWorkoutLog,
  type GoalKey,
  type Part,
  type Workout,
  type WorkoutLog,
  type WorkoutPrefs,
} from "@/lib/workout";
import s from "./health.module.css";

const TODAY_KEY = "lettuce.workoutToday"; // today's workout, so leaving the tab doesn't lose it
type Today = { date: string; workout: Workout; doneId: string | null };
const PARTS: Part[] = ["warmup", "main", "cooldown"];

function loadToday(): Today | null {
  try {
    const raw = window.localStorage.getItem(TODAY_KEY);
    const t = raw ? (JSON.parse(raw) as Today) : null;
    return t && t.date === todayISO() && Array.isArray(t.workout?.exercises) ? t : null;
  } catch {
    return null;
  }
}
function saveToday(t: Today | null) {
  try {
    if (t) window.localStorage.setItem(TODAY_KEY, JSON.stringify(t));
    else window.localStorage.removeItem(TODAY_KEY);
    signalSaved();
  } catch {
    // storage blocked: works for this visit only
  }
}

export default function HealthScreen() {
  const t = useT();
  const lang = useLang();
  const [ready, setReady] = useState(false);
  const [goal, setGoal] = useState<GoalKey>("healthier");
  const [prefs, setPrefs] = useState<WorkoutPrefs>({ minutes: 20, place: "home" });
  const [today, setToday] = useState<Today | null>(null);
  const [log, setLog] = useState<WorkoutLog[]>([]);
  const [busy, setBusy] = useState(false);
  const [kg, setKg] = useState<number | null>(null);
  const [kgText, setKgText] = useState("");
  const [kgMsg, setKgMsg] = useState<string | null>(null);
  const [sleep, setSleep] = useState<SleepPrefs>({ bed: "23:30", wake: "07:30", days: "daily" });
  const [icsMsg, setIcsMsg] = useState(false);

  useEffect(() => {
    setGoal(goalKey(loadProfile().goal));
    setPrefs(loadPrefs());
    setToday(loadToday());
    setLog(loadWorkoutLog());
    const w = loadWeight();
    setKg(w);
    setKgText(w === null ? "" : String(w));
    setSleep(loadSleep());
    setReady(true);
  }, []);

  function pick(p: Partial<WorkoutPrefs>) {
    const next = { ...prefs, ...p };
    setPrefs(next);
    savePrefs(next);
  }

  async function getWorkout() {
    setBusy(true);
    try {
      const res = await fetch("/api/workout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goal, minutes: prefs.minutes, place: prefs.place, lang }),
      });
      const workout = (await res.json()) as Workout;
      if (!Array.isArray(workout.exercises)) throw new Error("bad answer");
      // A new workout replaces the old one; if the old one was marked done, that log entry stays
      const next = { date: todayISO(), workout, doneId: null };
      setToday(next);
      saveToday(next);
    } catch {
      // offline: nothing changes, the button can be tapped again
    } finally {
      setBusy(false);
    }
  }

  function toggleDone() {
    if (!today) return;
    let nextLog: WorkoutLog[];
    let doneId: string | null = null;
    if (today.doneId && log.some((e) => e.id === today.doneId)) {
      nextLog = log.filter((e) => e.id !== today.doneId);
    } else {
      const kcal = kcalBurned(today.workout.exercises, kg);
      const entry: WorkoutLog = { id: newId(), date: todayISO(), name: today.workout.title, minutes: today.workout.minutes, ...(kcal !== null ? { kcal } : {}) };
      nextLog = [...log, entry];
      doneId = entry.id;
    }
    setLog(nextLog);
    saveWorkoutLog(nextLog);
    const next = { ...today, doneId };
    setToday(next);
    saveToday(next);
  }

  function saveKg(e: FormEvent) {
    e.preventDefault();
    const w = cleanWeight(kgText);
    if (w === null) {
      setKgMsg(t("health.weightBad"));
      return;
    }
    setKg(w);
    saveWeight(w);
    setKgMsg(t("health.weightSaved", { kg: w }));
  }

  function clearKg() {
    setKg(null);
    setKgText("");
    saveWeight(null);
    setKgMsg(null);
  }

  function editSleep(p: Partial<SleepPrefs>) {
    const next = { ...sleep, ...p };
    setSleep(next);
    saveSleep(next);
    setIcsMsg(false);
  }

  const text = {
    bedTitle: t("health.bedTitle"),
    bedNote: t("health.bedNote"),
    wakeTitle: t("health.wakeTitle"),
    wakeNote: t("health.wakeNote"),
  };

  /** Make the .ics in the browser and hand it to the phone (nothing is uploaded). */
  function downloadIcs() {
    const ics = buildIcs(sleep, text, todayISO());
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "lettuce-eat-sleep.ics";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setIcsMsg(true);
  }

  if (!ready) return <main className={s.wrap} />;

  const w = today?.workout;
  const done = Boolean(today?.doneId && log.some((e) => e.id === today.doneId));
  const burned = w ? kcalBurned(w.exercises, kg) : null;
  const hours = sleepHours(sleep.bed, sleep.wake);

  return (
    <main className={s.wrap}>
      <h1 className={s.title}>{t("health.title")}</h1>
      <p className={s.subtitle}>{t("health.subtitle")}</p>

      {/* ---------- workout ---------- */}
      <section className={s.card}>
        <h2 className={s.h2}>{t("health.workoutTitle")}</h2>
        <p className={s.meta}>
          {t("health.goalLine", { goal: t(`health.goal_${goal}`) })}{" "}
          <Link href="/profile" className={s.link}>
            {t("health.changeGoal")}
          </Link>
        </p>

        <div className={s.pickRow} role="group" aria-label={t("health.time")}>
          <span className={s.pickLabel}>{t("health.time")}</span>
          {MINUTES.map((m) => (
            <button key={m} type="button" className={`${s.chip} ${prefs.minutes === m ? s.on : ""}`} aria-pressed={prefs.minutes === m} onClick={() => pick({ minutes: m })}>
              {m} {t("health.min")}
            </button>
          ))}
        </div>
        <div className={s.pickRow} role="group" aria-label={t("health.place")}>
          <span className={s.pickLabel}>{t("health.place")}</span>
          {(["home", "gym"] as const).map((p) => (
            <button key={p} type="button" className={`${s.chip} ${prefs.place === p ? s.on : ""}`} aria-pressed={prefs.place === p} onClick={() => pick({ place: p })}>
              {t(`health.place_${p}`)}
            </button>
          ))}
        </div>

        <button type="button" className={s.btn} onClick={() => void getWorkout()} disabled={busy}>
          {busy ? t("health.loading") : w ? t("health.another") : t("health.getWorkout")}
        </button>

        <p className={s.safety}>{t("health.safety")}</p>

        {w && (
          <div className={s.workout}>
            <p className={s.meta}>
              <strong>{w.title}</strong> · {w.minutes} {t("health.min")} · {w.source === "ilmu" ? t("health.sourceIlmu") : t("health.sourceMock")}
            </p>
            {PARTS.map((part) => {
              const items = w.exercises.filter((e) => e.part === part);
              if (items.length === 0) return null;
              return (
                <div key={part}>
                  <h3 className={s.h3}>{t(`health.part_${part}`)}</h3>
                  <ol className={s.list}>
                    {items.map((e, i) => (
                      <li key={i} className={s.item}>
                        <span className={s.emoji} aria-hidden="true">
                          {e.emoji}
                        </span>
                        <div>
                          <strong>{e.name}</strong>
                          <span className={s.meta}>
                            {" "}
                            · {e.minutes} {t("health.min")}
                            {e.reps ? ` · ${e.reps}` : ""} · {t(`health.effort_${e.effort}`)}
                          </span>
                          {e.how && <p className={s.how}>{e.how}</p>}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
            <p className={s.meta}>{burned !== null ? t("health.burned", { kcal: burned, kg: kg ?? 0 }) : t("health.noWeight")}</p>
            <button type="button" className={`${s.btn} ${done ? s.doneBtn : ""}`} onClick={toggleDone} aria-pressed={done}>
              {done ? t("health.doneUndo") : t("health.done")}
            </button>
          </div>
        )}
      </section>

      {/* ---------- weight ---------- */}
      <form className={s.card} onSubmit={saveKg}>
        <h2 className={s.h2}>{t("health.weightTitle")}</h2>
        <p className={s.meta}>{t("health.weightHint")}</p>
        <div className={s.pickRow}>
          <input
            className={s.input}
            type="number"
            inputMode="decimal"
            min={25}
            max={300}
            step={0.1}
            value={kgText}
            onChange={(e) => {
              setKgText(e.target.value);
              setKgMsg(null);
            }}
            aria-label={t("health.weightLabel")}
            placeholder={t("health.weightLabel")}
          />
          <button type="submit" className={s.chip}>
            {t("health.weightSave")}
          </button>
          {kg !== null && (
            <button type="button" className={s.chip} onClick={clearKg}>
              {t("health.weightClear")}
            </button>
          )}
        </div>
        {kgMsg && <p className={s.meta}>{kgMsg}</p>}
      </form>

      {/* ---------- sleep ---------- */}
      <section className={s.card}>
        <h2 className={s.h2}>{t("health.sleepTitle")}</h2>
        <div className={s.times}>
          <label className={s.field}>
            <span>{t("health.bed")}</span>
            <input className={s.input} type="time" value={sleep.bed} onChange={(e) => e.target.value && editSleep({ bed: e.target.value })} />
          </label>
          <label className={s.field}>
            <span>{t("health.wake")}</span>
            <input className={s.input} type="time" value={sleep.wake} onChange={(e) => e.target.value && editSleep({ wake: e.target.value })} />
          </label>
          <label className={s.field}>
            <span>{t("health.days")}</span>
            <select className={s.input} value={sleep.days} onChange={(e) => editSleep({ days: e.target.value === "weekdays" ? "weekdays" : "daily" })}>
              <option value="daily">{t("health.days_daily")}</option>
              <option value="weekdays">{t("health.days_weekdays")}</option>
            </select>
          </label>
        </div>
        <p className={s.meta}>{t("health.hours", { h: hours })}</p>
        {tooShort(sleep) && <p className={s.warn}>{t("health.tooShort")}</p>}

        <button type="button" className={s.btn} onClick={downloadIcs}>
          {t("health.addCalendar")}
        </button>
        {icsMsg && <p className={s.meta}>{t("health.calendarDone")}</p>}
        <div className={s.pickRow}>
          <a className={s.chip} href={googleCalendarUrl(text.bedTitle, text.bedNote, todayISO(), sleep.bed, sleep.days)} target="_blank" rel="noopener noreferrer">
            {t("health.addGoogleBed")}
          </a>
          <a className={s.chip} href={googleCalendarUrl(text.wakeTitle, text.wakeNote, todayISO(), sleep.wake, sleep.days)} target="_blank" rel="noopener noreferrer">
            {t("health.addGoogleWake")}
          </a>
        </div>
        <p className={s.note}>{t("health.calendarNote")}</p>
      </section>

      <p className={s.note}>{t("health.privacy")}</p>
    </main>
  );
}
