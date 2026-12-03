"use client";
// The sorted list. "Use soon" items come first.
import { sortByExpiry } from "@/lib/expiry";
import { useT } from "@/lib/i18n/useLang";
import type { PantryItem } from "@/lib/storage";
import PantryItemRow from "./PantryItemRow";
import styles from "./pantry.module.css";

type Props = {
  items: PantryItem[];
  onSave: (item: PantryItem) => void;
  onDelete: (id: string) => void;
  onLoadDemo: () => void;
};

export default function PantryList({ items, onSave, onDelete, onLoadDemo }: Props) {
  const t = useT();
  if (items.length === 0) {
    return (
      <div className={`${styles.card} ${styles.empty}`}>
        <p>{t("pantry.empty")}</p>
        <button type="button" className={styles.btnGhost} onClick={onLoadDemo}>
          {t("pantry.tryDemo")}
        </button>
      </div>
    );
  }

  return (
    <>
      <p className={styles.legend}>
        <span>🔴 {t("pantry.legendRed")}</span>
        <span>🟡 {t("pantry.legendYellow")}</span>
        <span>🟢 {t("pantry.legendGreen")}</span>
        <span>⚪ {t("pantry.legendUnknown")}</span>
      </p>
      <ul className={styles.list}>
        {sortByExpiry(items).map((item) => (
          // key = item.id, so React keeps each row's edit state with the right item after re-sorting
          <PantryItemRow key={item.id} item={item} onSave={onSave} onDelete={onDelete} />
        ))}
      </ul>
    </>
  );
}
