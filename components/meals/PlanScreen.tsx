"use client";
// Member 4 (Meals UI): "Plan my day". Calls POST /api/plan and shows breakfast, lunch and dinner.
// 🎲 on a dish swaps it for a different one. ➕ under a meal adds another dish to it.
// The plan is kept in localStorage for today, so switching tabs doesn't lose it.
// P2: mood tabs (sent to the API), "I ate this" on each dish (adds to the log in lib/mealLog.ts), and today's eaten total.
// P3: 🎥 video under the steps (VideoBox), 🛍️ grocery shop link on the shopping list, 🍽️ dine-out card (DineOut).

import { signalSaved } from "@/lib/syncSignal";
import Link from "next/link";
import { useEffect, useState } from "react";
import { todayISO } from "@/lib/expiry";
import { addToPantry } from "@/lib/foods";
import { addEntry, entriesFor, loadLog, makeEntry, moveEntry, removeEntry, saveLog, type MealLog } from "@/lib/mealLog";
import { loadMood, saveMood } from "@/lib/mood";
import { useLang, useT } from "@/lib/i18n/useLang";
import { hasProfile, loadProfile } from "@/lib/profile";
import { sumNutrition } from "@/lib/nutrition";
import { groceryUrl } from "@/lib/outside";
import { estimateExpiry } from "@/lib/shelfLife";
import { loadPantry, newId, savePantry } from "@/lib/storage";
import { REMOTE_EVENT } from "@/lib/syncSignal";
import type { Lang, Meal, MealPlan, Mood, Slot } from "@/lib/types";
import s from "./meals.module.css";
import DineOut from "./DineOut";
import EatenToday from "./EatenToday";
import SayWhatIAte from "./SayWhatIAte";
import MoodTabs from "./MoodTabs";
import { DayTotal, NutritionBadge, NutritionTable } from "./NutritionPanel";
import VideoBox from "./VideoBox";

const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];
const PLAN_KEY = "lettuce.plan";

type Saved = {
  date: string;
  lang: Lang;
  source: MealPlan["source"];
  removed: MealPlan["removed"];
  bySlot: Record<Slot, Meal[]>;
  seen: Record<Slot, string[]>; // every dish name shown today, so 🎲 doesn't bring one back
  other?: Partial<Record<Lang, Record<Slot, Meal[]>>>; // the same plan already translated, so switching back is instant
  bought?: Record<string, string | null>; // shopping item → id of the pantry row it made (null = merged into an existing row)
  mood?: Mood; // P2: the mood this plan was made for
  eaten?: Record<Slot, (string | null)[]>; // P2: per dish (same order as bySlot), the id of its entry in the meal log
  skipped?: Slot[]; // meals the user emptied with ✕ (e.g. ate out), so "no safe dish" isn't shown for them
};

const emptySlots = <T,>(f: () => T): Record<Slot, T> => ({ breakfast: f(), lunch: f(), dinner: f() });

/** Change one slot's "eaten" ids. Dishes are matched by position, so swap / remove must keep the row in step. */
function withEaten(e: Saved["eaten"], slot: Slot, f: (row: (string | null)[]) => (string | null)[]): Record<Slot, (string | null)[]> {
  const base = { breakfast: [], lunch: [], dinner: [], ...e } as Record<Slot, (string | null)[]>;
  return { ...base, [slot]: f(Array.from(base[slot], (x) => x ?? null)) };
}

function load(): Saved | null {
  try {
    const raw = window.localStorage.getItem(PLAN_KEY);
    const x = raw ? (JSON.parse(raw) as Saved) : null;
    return x && x.date === todayISO() && x.bySlot ? x : null;
  } catch {
    return null;
  }
}
function save(x: Saved) {
  try {
    window.localStorage.setItem(PLAN_KEY, JSON.stringify(x));
    signalSaved();
  } catch {
    // storage full or blocked: the plan still works until the page closes
  }
}

async function callPlan(
  lang: Lang,
  mood: Mood | undefined,
  extra?: { slot: Slot; exclude: string[]; avoid: string[] } | { translate: Meal[] },
): Promise<MealPlan> {
  const res = await fetch("/api/plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pantry: loadPantry(), profile: loadProfile(), lang, mood, today: todayISO(), ...extra }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as MealPlan;
}

/** `onGo` is for the single-page preview, which has no router. The real app uses links. */
export default function PlanScreen({ onGo }: { onGo?: (href: string) => void } = {}) {
  const lang = useLang();
  const t = useT();
  const [plan, setPlan] = useState<Saved | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null); // "lunch:0" rerolling, "lunch:add" adding
  const [open, setOpen] = useState<string | null>(null);
  const [openNutri, setOpenNutri] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [pantryEmpty, setPantryEmpty] = useState(false);
  const [noProfile, setNoProfile] = useState(false);
  const [mood, setMood] = useState<Mood | undefined>(undefined);
  const [log, setLog] = useState<MealLog[]>([]);

  const go = (href: string, label: string) =>
    onGo ? (
      <button type="button" className={s.linkBtn} onClick={() => onGo(href)}>{label}</button>
    ) : (
      <Link href={href} className={s.linkBtn}>{label}</Link>
    );

  useEffect(() => {
    setPlan(load());
    setPantryEmpty(loadPantry().length === 0);
    setNoProfile(!hasProfile());
    setMood(loadMood());
    setLog(loadLog());
    const reload = () => {
      setPantryEmpty(loadPantry().length === 0);
      setNoProfile(!hasProfile());
    };
    window.addEventListener(REMOTE_EVENT, reload);
    return () => window.removeEventListener(REMOTE_EVENT, reload);
  }, []);

  const update = (next: Saved) => {
    setPlan(next);
    save(next);
  };
  const [translating, setTranslating] = useState(false);

  // 🌐 The user switched language: translate the plan on screen (keeps swapped and added dishes)
  useEffect(() => {
    if (!plan || plan.lang === lang || translating || loading || busy) return;
    const cached = plan.other?.[lang];
    const keep = { ...plan.other, [plan.lang]: plan.bySlot };
    if (cached) {
      update({ ...plan, lang, bySlot: cached, other: keep });
      return;
    }
    const flat = SLOTS.flatMap((sl) => plan.bySlot[sl]);
    setTranslating(true);
    setError(false);
    callPlan(lang, mood, { translate: flat })
      .then((p) => {
        if (p.meals.length !== flat.length) throw new Error("count mismatch");
        const bySlot = emptySlots<Meal[]>(() => []);
        p.meals.forEach((m, i) => bySlot[flat[i].slot].push({ ...m, slot: flat[i].slot }));
        const seen = { ...plan.seen };
        for (const sl of SLOTS) seen[sl] = [...seen[sl], ...bySlot[sl].map((m) => m.name)];
        update({ ...plan, lang, bySlot, seen, other: keep });
      })
      .catch(() => setError(true))
      .finally(() => setTranslating(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, plan]);

  async function planDay() {
    setLoading(true);
    setError(false);
    setOpen(null);
    setPantryEmpty(loadPantry().length === 0);
    try {
      const p = await callPlan(lang, mood);
      const bySlot = emptySlots<Meal[]>(() => []);
      for (const m of p.meals) bySlot[m.slot]?.push(m);
      const seen = emptySlots(() => [] as string[]);
      for (const slot of SLOTS) seen[slot] = bySlot[slot].map((m) => m.name);
      update({ date: todayISO(), lang, source: p.source, removed: p.removed, bySlot, seen, mood });
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  /** index = which dish to swap (🎲), or null to add one more (➕). */
  async function oneMore(slot: Slot, index: number | null) {
    if (!plan) return;
    const key = `${slot}:${index ?? "add"}`;
    setBusy(key);
    setError(false);
    try {
      // Don't reuse the main ingredient of other dishes today; for 🎲, also move away from the one being swapped.
      const avoid = SLOTS.flatMap((sl) => plan.bySlot[sl].flatMap((m) => m.ingredients));
      const p = await callPlan(plan.lang, mood, { slot, exclude: plan.seen[slot], avoid });
      const meal = p.meals[0];
      if (!meal) return;
      const list = [...plan.bySlot[slot]];
      if (index === null) list.push(meal);
      else list[index] = meal;
      if (index !== null && open === `${slot}:${index}`) setOpen(null);
      update({
        ...plan,
        source: p.source === "ilmu" ? "ilmu" : plan.source,
        removed: [...plan.removed, ...p.removed],
        bySlot: { ...plan.bySlot, [slot]: list },
        other: undefined,
        seen: { ...plan.seen, [slot]: [...plan.seen[slot], meal.name] },
        skipped: plan.skipped?.filter((sl) => sl !== slot),
        // a swapped-in dish is a new dish: it has not been eaten
        eaten: index === null ? plan.eaten : withEaten(plan.eaten, slot, (r) => r.map((x, i) => (i === index ? null : x))),
      });
    } catch {
      setError(true);
    } finally {
      setBusy(null);
    }
  }

  function removeDish(slot: Slot, index: number) {
    if (!plan) return;
    setOpen(null);
    setOpenNutri(null);
    const list = plan.bySlot[slot].filter((_, i) => i !== index);
    update({
      ...plan,
      other: undefined,
      bySlot: { ...plan.bySlot, [slot]: list },
      skipped: list.length === 0 ? [...new Set([...(plan.skipped ?? []), slot])] : plan.skipped,
      eaten: withEaten(plan.eaten, slot, (r) => r.filter((_, i) => i !== index)),
    });
  }

  /** P2: 🍽️ "I ate this" on a dish. Tap again to undo. */
  function toggleEaten(slot: Slot, index: number, meal: Meal) {
    if (!plan) return;
    const id = plan.eaten?.[slot]?.[index] ?? null;
    let next: MealLog[];
    let newId_: string | null = null;
    if (id && log.some((e) => e.id === id)) {
      next = removeEntry(log, id);
    } else {
      const entry = makeEntry(meal, loadPantry(), todayISO(), newId());
      next = addEntry(log, entry);
      newId_ = entry.id;
    }
    setLog(next);
    saveLog(next);
    update({ ...plan, eaten: withEaten(plan.eaten, slot, (r) => { r[index] = newId_; return r; }) });
  }

  /** P2: remove an entry from the "Eaten today" list. Its dish card goes back to "I ate this" by itself (the id is gone). */
  function removeFromLog(id: string) {
    const next = removeEntry(log, id);
    setLog(next);
    saveLog(next);
  }

  /** A logged food (photo or typed) moved to another meal with "Move to". */
  function moveLogged(id: string, slot: Slot) {
    const next = moveEntry(log, id, slot);
    setLog(next);
    saveLog(next);
  }

  /** P4: foods typed or said ("nasi lemak for lunch"), already checked by the user. */
  function addSaid(entries: MealLog[]) {
    const next = entries.reduce(addEntry, log);
    setLog(next);
    saveLog(next);
  }

  function pickMood(m: Mood | undefined) {
    setMood(m);
    saveMood(m);
  }

  /** 🛒 "Bought": put the item in the pantry with an estimated expiry date. */
  function buy(names: string[]) {
    if (!plan) return;
    const today = todayISO();
    let pantry = loadPantry();
    const bought = { ...plan.bought };
    for (const name of names) {
      if (name in bought) continue;
      const item = { id: newId(), name: name.trim().toLowerCase(), qty: "", addedOn: today, expiresOn: estimateExpiry(name, today) };
      pantry = addToPantry(pantry, item);
      // Same food, same date already in the pantry: it merged into that row, so there's nothing to undo later
      bought[name] = pantry.some((p) => p.id === item.id) ? item.id : null;
    }
    savePantry(pantry);
    setPantryEmpty(pantry.length === 0);
    update({ ...plan, bought });
  }

  function unbuy(name: string) {
    if (!plan?.bought || !(name in plan.bought)) return;
    const id = plan.bought[name];
    if (id) savePantry(loadPantry().filter((p) => p.id !== id));
    const bought = { ...plan.bought };
    delete bought[name];
    update({ ...plan, bought });
  }

  const all = plan ? SLOTS.flatMap((sl) => plan.bySlot[sl]) : [];
  const total = sumNutrition(all.map((m) => m.nutrition));
  const bought = plan?.bought ?? {};
  const shopping = [...new Set(all.flatMap((m) => m.missing))];
  const eatenToday = entriesFor(log, todayISO());
  const isEaten = (slot: Slot, i: number) => {
    const id = plan?.eaten?.[slot]?.[i];
    return Boolean(id && log.some((e) => e.id === id));
  };
  // Logged foods that have no dish card of their own (photo / typed, or a plan dish later removed): shown inside their meal
  const cardIds = new Set(plan ? SLOTS.flatMap((sl) => plan.eaten?.[sl] ?? []).filter((x): x is string => Boolean(x)) : []);
  const loggedIn = (slot: Slot) => eatenToday.filter((e) => e.slot === slot && !cardIds.has(e.id));
  const removedNames = plan ? [...new Map(plan.removed.map((r) => [r.name, r])).values()] : [];

  return (
    <main className={s.wrap}>
      <h1 className={s.title}>{t("meals.title")}</h1>
      <p className={s.subtitle}>{t("meals.subtitle")}</p>

      <MoodTabs value={mood} onChange={pickMood} disabled={loading} />

      <button className={s.primary} onClick={planDay} disabled={loading}>
        {loading ? t("meals.planning") : plan ? t("meals.replan") : t("meals.planMyDay")}
      </button>

      {plan && mood !== plan.mood && <p className={s.note}>{t("meals.moodChanged")}</p>}
      {error && <p className={s.error}>{t("meals.error")}</p>}
      {pantryEmpty && (
        <p className={s.warn}>
          {t("meals.emptyPantry")} {go("/pantry", t("meals.goPantry"))}
        </p>
      )}
      {noProfile && (
        <p className={s.warn}>
          {t("meals.noProfile")} {go("/profile", t("meals.goProfile"))}
        </p>
      )}
      {translating && <p className={s.note}>🌐 {t("meals.translating")}</p>}
      {plan && (
        <p className={s.note}>
          {plan.source === "ilmu"
            ? `✨ ${t("meals.sourceIlmu")}`
            : plan.removed.length > 0
              ? `🛡️ ${t("meals.sourceFiltered")}`
              : `🧰 ${t("meals.sourceMock")}`}
        </p>
      )}
      {plan && SLOTS.some((sl) => plan.bySlot[sl].length === 0 && !plan.skipped?.includes(sl)) && <p className={s.warn}>{t("meals.noSafeDish")}</p>}

      <EatenToday entries={eatenToday} onRemove={removeFromLog} onMove={moveLogged} />
      <SayWhatIAte onAdd={addSaid} />
      {plan && eatenToday.length === 0 && <p className={s.note}>{t("meals.eatenHint")}</p>}

      {plan &&
        SLOTS.map((slot) => (
          <section key={slot} className={s.slot}>
            <h2 className={s.slotTitle}>{t(`meals.${slot}`)}</h2>
            {loggedIn(slot).length > 0 && (
              <ul className={s.logged} aria-label={`${t(`meals.${slot}`)}: ${t("meals.loggedHere")}`}>
                <li className={s.loggedTitle}>📝 {t("meals.loggedHere")}</li>
                {loggedIn(slot).map((e) => (
                  <li key={e.id}>
                    <span className={s.shopName}>
                      {e.emoji} {e.name}
                      {e.nutrition && <span className={s.meta}> · {e.nutrition.kcal} {t("meals.kcal")}</span>}
                    </span>
                    <label className={s.meta}>
                      {t("meals.moveTo")}{" "}
                      <select value={e.slot} onChange={(ev) => moveLogged(e.id, ev.target.value as Slot)}>
                        {SLOTS.map((sl) => (
                          <option key={sl} value={sl}>
                            {t(`meals.${sl}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button className={s.mini} onClick={() => removeFromLog(e.id)} aria-label={`${t("meals.eatenRemove")}: ${e.name}`}>
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {plan.bySlot[slot].map((m, i) => {
              const id = `${slot}:${i}`;
              const rolling = busy === id;
              return (
                <article key={id} className={`${s.card} ${rolling ? s.busy : ""}`}>
                  <div className={s.head}>
                    <div className={s.headText}>
                      <h3 className={s.dishName}>
                        {m.emoji} {m.name}
                      </h3>
                      <span className={s.meta}>
                        ⏱️ {m.minutes} {t("meals.min")} · 🍽️ {t("meals.serves")}
                      </span>
                      <NutritionBadge n={m.nutrition} />
                    </div>
                    <button
                      className={`${s.dice} ${rolling ? s.rolling : ""}`}
                      onClick={() => oneMore(slot, i)}
                      disabled={busy !== null || translating}
                      title={t("meals.rerollHint")}
                      aria-label={`${t("meals.reroll")}: ${m.name}`}
                    >
                      <span className={s.dieFace} aria-hidden="true">🎲</span>
                      {t("meals.reroll")}
                    </button>
                  </div>
                  {m.why && <p className={s.why}>{m.why}</p>}
                  <p className={s.line}>✅ {t("meals.uses")}: {m.uses.join(", ") || t("meals.none")}</p>
                  <p className={s.line}>🧂 {t("meals.seasonings")}: {(m.seasonings ?? []).join(", ") || t("meals.none")}</p>
                  <p className={s.line}>🛒 {t("meals.buy")}: {m.missing.join(", ") || t("meals.none")}</p>
                  <div className={s.actions}>
                    <button
                      className={s.eat}
                      onClick={() => toggleEaten(slot, i, m)}
                      aria-pressed={isEaten(slot, i)}
                      disabled={translating}
                    >
                      {isEaten(slot, i) ? t("meals.ateUndo") : t("meals.ate")}
                    </button>
                    <button className={s.ghost} onClick={() => setOpen(open === id ? null : id)} aria-expanded={open === id}>
                      {open === id ? t("meals.hide") : t("meals.howToCook")}
                    </button>
                    {m.nutrition && (
                      <button className={s.ghost} onClick={() => setOpenNutri(openNutri === id ? null : id)} aria-expanded={openNutri === id}>
                        {t("meals.nutrition")}
                      </button>
                    )}
                    {/* Any dish can go, even the only one: they may have eaten out instead (then 📸 log it above) */}
                    <button className={s.ghost} onClick={() => removeDish(slot, i)} disabled={busy !== null || translating}>
                      ✕ {t("meals.remove")}
                    </button>
                  </div>
                  {openNutri === id && m.nutrition && <NutritionTable n={m.nutrition} note={t("meals.perServing")} />}
                  {open === id && (
                    <>
                      <ol className={s.steps}>
                        {m.steps.map((st, j) => (
                          <li key={j}>
                            {st.emoji} {st.text}
                          </li>
                        ))}
                      </ol>
                      <VideoBox dish={m.name} lang={lang} />
                    </>
                  )}
                </article>
              );
            })}
            {plan.bySlot[slot].length === 0 && plan.skipped?.includes(slot) && loggedIn(slot).length === 0 && <p className={s.note}>{t("meals.skipped")}</p>}
            <button className={`${s.ghost} ${s.addBtn}`} onClick={() => oneMore(slot, null)} disabled={busy !== null || translating}>
              {busy === `${slot}:add` ? "…" : t("meals.add")}
            </button>
          </section>
        ))}

      {plan && <DayTotal total={total} />}

      {plan && (
        <section className={`${s.card} ${s.shop}`}>
          <strong>{t("meals.shopping")}</strong>
          {shopping.length ? (
            <>
              <p className={s.nutriNote}>{t("meals.shoppingHint")}</p>
              <ul className={s.shopList}>
                {shopping.map((x) => {
                  const done = x in bought;
                  return (
                    <li key={x} className={done ? s.done : ""}>
                      <span className={s.shopName}>{x}</span>
                      {done ? (
                        <>
                          <span className={s.meta}>✓ {t("meals.inPantry")}</span>
                          <button className={s.mini} onClick={() => unbuy(x)}>
                            {t("meals.undo")}
                          </button>
                        </>
                      ) : (
                        <button className={s.mini} onClick={() => buy([x])}>
                          {t("meals.bought")}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
              {shopping.some((x) => !(x in bought)) && (
                <button className={`${s.ghost} ${s.addBtn}`} onClick={() => buy(shopping)}>
                  {t("meals.boughtAll")}
                </button>
              )}
            </>
          ) : (
            <p className={s.line}>{t("meals.nothingToBuy")}</p>
          )}
          {shopping.some((x) => !(x in bought)) && (
            <>
              <a className={`${s.ghost} ${s.outLink}`} href={groceryUrl(lang)} target="_blank" rel="noopener noreferrer">
                {t("meals.shopNear")} ↗
              </a>
              <p className={s.nutriNote}>{t("meals.shopNearNote")}</p>
            </>
          )}
        </section>
      )}

      {plan && <DineOut lang={lang} />}

      {removedNames.length > 0 && (
        <p className={s.note}>
          🛡️ {t("meals.removed")}: {removedNames.map((r) => r.name).join(", ")}
        </p>
      )}
    </main>
  );
}
