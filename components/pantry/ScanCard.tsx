"use client";
// P1 (Member 1): 📸 photo → AI lists the food → the user checks and fixes the list → only then it's saved.
// The AI is a helper, not the source of truth (README section 4). Typing (AddItemForm) stays as the backup.
import { useRef, useState } from "react";
import { whyUnsafe } from "@/lib/allergy";
import { todayISO } from "@/lib/expiry";
import { foodName } from "@/lib/foods";
import { useLang, useT } from "@/lib/i18n/useLang";
import { loadProfile } from "@/lib/profile";
import { VAGUE_CHOICES, vagueKind, type ScanResult, type ScannedItem } from "@/lib/scan";
import { estimateExpiry } from "@/lib/shelfLife";
import { shrinkPhoto } from "@/lib/shrinkPhoto";
import type { PantryItem } from "@/lib/storage";
import styles from "./pantry.module.css";

type Row = ScannedItem & { keep: boolean; warn: string | null };
type State = { kind: "idle" } | { kind: "reading"; preview: string } | { kind: "review"; preview: string; rows: Row[] } | { kind: "error"; msg: string };

const ERROR_KEY: Record<NonNullable<ScanResult["error"]>, string> = {
  no_key: "pantry.scanNoKey",
  ai_failed: "pantry.scanFailed",
  nothing_found: "pantry.scanNothing",
  bad_image: "pantry.scanBadImage",
  too_big: "pantry.scanBadImage",
};

export default function ScanCard({ onAdd }: { onAdd: (items: PantryItem[]) => void }) {
  const t = useT();
  const lang = useLang();
  const input = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [added, setAdded] = useState<number | null>(null);

  /** "peanut allergy" → the profile screen's own word for it, in the user's language */
  function warning(name: string): string | null {
    const r = whyUnsafe({ name }, loadProfile());
    if (!r) return null;
    const key = r.kind === "allergy" ? `profile.${r.group}` : `profile.diet_${r.group}`;
    const word = t(key);
    const label = word === key ? r.group : word;
    return r.kind === "allergy" ? t("pantry.scanNotForYou", { why: label }) : t("pantry.scanNotDiet", { diet: label });
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setAdded(null);
    let image: string;
    try {
      image = await shrinkPhoto(file);
    } catch {
      setState({ kind: "error", msg: t("pantry.scanBadImage") });
      return;
    }
    setState({ kind: "reading", preview: image });
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, lang, today: todayISO() }),
      });
      const data = (await res.json()) as ScanResult;
      if (data.error || !data.items?.length) {
        setState({ kind: "error", msg: t(ERROR_KEY[data.error ?? "nothing_found"]) });
        return;
      }
      const rows = data.items.map((i) => {
        const warn = warning(i.name);
        // Food you can't eat, and "meat" we can't check yet, start unticked
        return { ...i, keep: !warn && !i.vague, warn };
      });
      setState({ kind: "review", preview: image, rows });
    } catch {
      setState({ kind: "error", msg: t("pantry.scanFailed") });
    }
  }

  function edit(i: number, patch: Partial<Row>) {
    if (state.kind !== "review") return;
    const rows = state.rows.map((r, j) => (j === i ? { ...r, ...patch } : r));
    setState({ ...state, rows });
  }

  /** The user typed a new name: check it again for allergies and for "meat"-style vague names. */
  function rename(i: number, name: string) {
    const vague = vagueKind(name) ?? undefined;
    edit(i, { name, warn: warning(name), vague });
  }

  /** "Which meat?" → chicken: real name in the user's language, its usual shelf life, then re-check allergies/halal. */
  function choose(i: number, key: string) {
    if (state.kind !== "review") return;
    const r = state.rows[i];
    const name = foodName(key, lang);
    const warn = warning(name);
    const expiresOn = r.guessed ? estimateExpiry(key, r.addedOn) : r.expiresOn;
    edit(i, { name, vague: undefined, warn, keep: !warn, expiresOn });
  }

  function save() {
    if (state.kind !== "review") return;
    const keep = state.rows.filter((r) => r.keep && r.name.trim() && !r.vague);
    onAdd(keep.map(({ id, name, qty, addedOn, expiresOn }) => ({ id, name: name.trim().toLowerCase(), qty: qty.trim(), addedOn, expiresOn })));
    setAdded(keep.length);
    setState({ kind: "idle" });
  }

  const pick = () => input.current?.click();
  const count = state.kind === "review" ? state.rows.filter((r) => r.keep && r.name.trim() && !r.vague).length : 0;

  return (
    <section className={`${styles.card} ${styles.scan}`}>
      {/* No `capture`: phones then offer both "Take photo" and "Choose from gallery" */}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          void onFile(e.target.files?.[0]);
          e.target.value = ""; // picking the same photo again still fires onChange
        }}
      />

      {(state.kind === "idle" || state.kind === "error") && (
        <>
          <button type="button" className={styles.btn} onClick={pick}>
            {state.kind === "error" ? t("pantry.scanAgain") : t("pantry.scanBtn")}
          </button>
          {state.kind === "error" ? <p className={styles.warn}>{state.msg}</p> : <p className={styles.meta}>{t("pantry.scanHint")}</p>}
          {added !== null && <p className={styles.ok}>{t("pantry.scanAdded", { n: added })}</p>}
        </>
      )}

      {state.kind === "reading" && (
        <div className={styles.scanBusy}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.preview} alt="" className={styles.thumb} />
          <p>{t("pantry.scanReading")}</p>
        </div>
      )}

      {state.kind === "review" && (
        <>
          <div className={styles.scanHead}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={state.preview} alt="" className={styles.thumb} />
            <div>
              <strong>{t("pantry.scanReviewTitle")}</strong>
              <p className={styles.meta}>{t("pantry.scanReviewHint")}</p>
            </div>
          </div>
          <ul className={styles.scanList}>
            {state.rows.map((r, i) => (
              <li key={r.id} className={`${styles.scanRow} ${r.keep || r.vague ? "" : styles.off}`}>
                <input
                  type="checkbox"
                  className={styles.tick}
                  checked={r.keep && !r.vague}
                  disabled={Boolean(r.vague)}
                  onChange={(e) => edit(i, { keep: e.target.checked })}
                  aria-label={foodName(r.name, lang)}
                />
                <div className={styles.scanFields}>
                  <div className={styles.row2}>
                    <input
                      className={styles.input}
                      value={r.name}
                      maxLength={60}
                      onChange={(e) => rename(i, e.target.value)}
                      aria-label={t("pantry.item")}
                    />
                    <input
                      className={styles.input}
                      value={r.qty}
                      maxLength={30}
                      placeholder={t("pantry.amountHint")}
                      onChange={(e) => edit(i, { qty: e.target.value })}
                      aria-label={t("pantry.amount")}
                    />
                  </div>
                  <label className={styles.dateRow}>
                    <input
                      className={styles.input}
                      type="date"
                      value={r.expiresOn ?? ""}
                      onChange={(e) => edit(i, { expiresOn: e.target.value || null, guessed: false })}
                      aria-label={t("pantry.expiresOn")}
                    />
                    {r.expiresOn && <span className={styles.meta}>{r.guessed ? t("pantry.scanGuess") : t("pantry.scanLabel")}</span>}
                  </label>
                  {r.vague && (
                    <div className={styles.which}>
                      <p className={styles.warn}>{t(`pantry.scanWhich_${r.vague}`)}</p>
                      <div className={styles.chips}>
                        {VAGUE_CHOICES[r.vague].map((k) => (
                          <button key={k} type="button" className={styles.chip} onClick={() => choose(i, k)}>
                            {foodName(k, lang)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {r.warn && <p className={styles.warn}>{r.warn}</p>}
                </div>
              </li>
            ))}
          </ul>
          <div className={styles.scanActions}>
            <button type="button" className={styles.btn} onClick={save} disabled={count === 0}>
              {t("pantry.scanAdd", { n: count })}
            </button>
            <button type="button" className={styles.btnGhost} onClick={() => setState({ kind: "idle" })}>
              {t("pantry.scanCancel")}
            </button>
          </div>
          <p className={styles.meta}>{t("pantry.scanPrivacy")}</p>
        </>
      )}
    </section>
  );
}
