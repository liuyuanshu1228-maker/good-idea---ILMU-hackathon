"use client";
// P4 (Yuanshu): 🗣️ "Log something else": type (or dictate with the keyboard's 🎤) what you ate,
// ILMU splits it into foods with an estimate, you check the list, then it goes into the P2 meal log.
import { useState, type FormEvent } from "react";
import { whyUnsafe } from "@/lib/allergy";
import { todayISO } from "@/lib/expiry";
import { useLang, useT } from "@/lib/i18n/useLang";
import { makeSaidEntry, type MealLog } from "@/lib/mealLog";
import { loadProfile } from "@/lib/profile";
import { newId } from "@/lib/storage";
import type { LogTextResult, SaidFood } from "@/lib/textLog";
import type { Slot } from "@/lib/types";
import s from "./meals.module.css";

const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];
type Row = SaidFood & { keep: boolean; note: string | null };

export default function SayWhatIAte({ onAdd }: { onAdd: (entries: MealLog[]) => void }) {
  const t = useT();
  const lang = useLang();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [backup, setBackup] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  /** Already eaten, so never blocked: just a gentle note in the user's own words for the allergy or diet. */
  function note(name: string): string | null {
    const r = whyUnsafe({ name }, loadProfile());
    if (!r) return null;
    const key = r.kind === "allergy" ? `profile.${r.group}` : `profile.diet_${r.group}`;
    const word = t(key);
    return t("meals.sayNote", { why: word === key ? r.group : word });
  }

  async function find(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!text.trim()) {
      setMsg(t("meals.sayEmpty"));
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/log-text", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang, hour: new Date().getHours() }),
      });
      const data = (await res.json()) as LogTextResult;
      if (!data.items?.length) {
        setMsg(t("meals.sayEmpty"));
        return;
      }
      setBackup(data.source !== "ilmu");
      setRows(data.items.map((f) => ({ ...f, keep: true, note: note(f.name) })));
    } catch {
      // Offline: keep what they typed, no estimate
      setBackup(true);
      setRows([{ name: text.trim().slice(0, 60), emoji: "🍽️", slot: "lunch", keep: true, note: note(text) }]);
    } finally {
      setBusy(false);
    }
  }

  function edit(i: number, patch: Partial<Row>) {
    setRows((rs) => rs && rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  function add() {
    if (!rows) return;
    const today = todayISO();
    const keep = rows.filter((r) => r.keep && r.name.trim());
    onAdd(keep.map((r) => makeSaidEntry(r, today, newId())));
    setMsg(t("meals.sayAdded", { n: keep.length }));
    setRows(null);
    setText("");
  }

  const count = rows ? rows.filter((r) => r.keep && r.name.trim()).length : 0;

  return (
    <section className={`${s.card} ${s.say}`} aria-label={t("meals.sayTitle")}>
      <strong>{t("meals.sayTitle")}</strong>
      {!rows && (
        <form className={s.sayForm} onSubmit={find}>
          <p className={s.meta}>{t("meals.sayHint")}</p>
          <textarea
            className={s.sayInput}
            rows={2}
            maxLength={200}
            value={text}
            placeholder={t("meals.sayPlaceholder")}
            onChange={(e) => setText(e.target.value)}
            aria-label={t("meals.sayTitle")}
          />
          <button className={s.ghost} type="submit" disabled={busy}>
            {busy ? t("meals.sayBusy") : t("meals.sayButton")}
          </button>
        </form>
      )}
      {rows && (
        <>
          <p className={s.meta}>{t("meals.sayReview")}</p>
          {backup && <p className={s.warn}>{t("meals.sayBackup")}</p>}
          <ul className={s.sayList}>
            {rows.map((r, i) => (
              <li key={i} className={r.keep ? "" : s.off}>
                <input type="checkbox" checked={r.keep} onChange={(e) => edit(i, { keep: e.target.checked })} aria-label={r.name} />
                <div className={s.sayFields}>
                  <input
                    className={s.sayName}
                    value={r.name}
                    maxLength={60}
                    onChange={(e) => edit(i, { name: e.target.value, note: note(e.target.value) })}
                    aria-label={t("meals.sayTitle")}
                  />
                  <div className={s.sayRow}>
                    <select value={r.slot} onChange={(e) => edit(i, { slot: e.target.value as Slot })} aria-label={t(`meals.${r.slot}`)}>
                      {SLOTS.map((sl) => (
                        <option key={sl} value={sl}>
                          {t(`meals.${sl}`)}
                        </option>
                      ))}
                    </select>
                    <span className={s.meta}>
                      {r.emoji} {r.nutrition ? `${r.nutrition.kcal} ${t("meals.kcal")}` : t("meals.sayNoEstimate")}
                    </span>
                  </div>
                  {r.note && <p className={s.warn}>{r.note}</p>}
                </div>
              </li>
            ))}
          </ul>
          <div className={s.actions}>
            <button className={s.ghost} type="button" onClick={add} disabled={count === 0}>
              {t("meals.sayAdd", { n: count })}
            </button>
            <button className={s.ghost} type="button" onClick={() => setRows(null)}>
              {t("meals.sayCancel")}
            </button>
          </div>
        </>
      )}
      {msg && <p className={s.note}>{msg}</p>}
    </section>
  );
}
