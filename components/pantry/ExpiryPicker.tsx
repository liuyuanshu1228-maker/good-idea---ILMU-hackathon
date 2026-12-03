"use client";
// Date input plus quick chips, because typing a date on a phone is slow.
import { addDays, todayISO } from "@/lib/expiry";
import styles from "./pantry.module.css";

const QUICK = [
  { label: "Today", days: 0 },
  { label: "+2 days", days: 2 },
  { label: "+5 days", days: 5 },
  { label: "+1 week", days: 7 },
  { label: "+1 month", days: 30 },
];

type Props = {
  value: string | null;
  onChange: (value: string | null) => void;
};

export default function ExpiryPicker({ value, onChange }: Props) {
  const today = todayISO();
  return (
    <div className={styles.label}>
      <span>Expires on (optional)</span>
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
              key={q.label}
              type="button"
              className={`${styles.chip} ${value === date ? styles.chipOn : ""}`}
              onClick={() => onChange(date)}
            >
              {q.label}
            </button>
          );
        })}
        <button
          type="button"
          className={`${styles.chip} ${value === null ? styles.chipOn : ""}`}
          onClick={() => onChange(null)}
        >
          No date
        </button>
      </div>
    </div>
  );
}
