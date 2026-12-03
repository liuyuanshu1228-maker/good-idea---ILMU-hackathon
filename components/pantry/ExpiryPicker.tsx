"use client";
// Date input plus quick chips, because typing a date on a phone is slow.
import { addDays, todayISO } from "@/lib/expiry";
import { useT } from "@/lib/i18n/useLang";
import styles from "./pantry.module.css";

const QUICK = [
  { key: "pantry.today", days: 0 },
  { key: "pantry.plus2", days: 2 },
  { key: "pantry.plus5", days: 5 },
  { key: "pantry.plusWeek", days: 7 },
  { key: "pantry.plusMonth", days: 30 },
];

type Props = {
  value: string | null;
  onChange: (value: string | null) => void;
};

export default function ExpiryPicker({ value, onChange }: Props) {
  const t = useT();
  const today = todayISO();
  return (
    <div className={styles.label}>
      <span>{t("pantry.expiresOn")}</span>
      <input
        className={styles.input}
        type="date"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
      />
      <div className={styles.chips}>
        {QUICK.map((q) => {
          const date = addDays(today, q.days);
          return (
            <button
              key={q.key}
              type="button"
              className={`${styles.chip} ${value === date ? styles.chipOn : ""}`}
              onClick={() => onChange(date)}
            >
              {t(q.key)}
            </button>
          );
        })}
        <button
          type="button"
          className={`${styles.chip} ${value === null ? styles.chipOn : ""}`}
          onClick={() => onChange(null)}
        >
          {t("pantry.noDateChip")}
        </button>
      </div>
    </div>
  );
}
