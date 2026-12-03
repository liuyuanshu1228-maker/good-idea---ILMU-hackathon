"use client";
// The sorted list. "Use soon" items come first.
import { sortByExpiry } from "@/lib/expiry";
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
  if (items.length === 0) {
    return (
      <div className={`${styles.card} ${styles.empty}`}>
        <p>🥬 Your pantry is empty. Add what's in your fridge above.</p>
        <button type="button" className={styles.btnGhost} onClick={onLoadDemo}>
          Try with sample items
        </button>
      </div>
    );
  }

  return (
    <>
      <p className={styles.legend}>
        <span>🔴 use in 2 days</span>
        <span>🟡 within 5 days</span>
        <span>🟢 later</span>
        <span>⚪ no date</span>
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
