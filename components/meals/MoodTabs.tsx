"use client";
// P2 (Jingyu): 😴 Lazy / 🌿 Light / 🔥 Craving. Tap one to pick it, tap it again to clear it.
import { MOODS } from "@/lib/mood";
import { useT } from "@/lib/i18n/useLang";
import type { Mood } from "@/lib/types";
import s from "./meals.module.css";

export default function MoodTabs({ value, onChange, disabled }: { value?: Mood; onChange: (m: Mood | undefined) => void; disabled?: boolean }) {
  const t = useT();
  return (
    <div className={s.moods} role="group" aria-label={t("meals.moodLabel")}>
      <div className={s.moodRow}>
        {MOODS.map((m) => (
          <button
            key={m}
            type="button"
            className={`${s.mood} ${value === m ? s.moodOn : ""}`}
            aria-pressed={value === m}
            disabled={disabled}
            onClick={() => onChange(value === m ? undefined : m)}
          >
            {t(`meals.mood_${m}`)}
          </button>
        ))}
      </div>
      <p className={s.nutriNote}>{t("meals.moodHint")}</p>
    </div>
  );
}
