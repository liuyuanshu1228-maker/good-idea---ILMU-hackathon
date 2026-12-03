"use client";
// One pantry item. Shows its colour dot, or an edit form when ✏️ is tapped.
import { useState } from "react";
import { expiryLabel, URGENCY_EMOJI, urgency } from "@/lib/expiry";
import type { PantryItem } from "@/lib/storage";
import ExpiryPicker from "./ExpiryPicker";
import styles from "./pantry.module.css";

type Props = {
  item: PantryItem;
  onSave: (item: PantryItem) => void;
  onDelete: (id: string) => void;
};

export default function PantryItemRow({ item, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);

  if (editing) {
    return (
      <li className={`${styles.card} ${styles.form}`}>
        <div className={styles.row2}>
          <label className={styles.label}>
            <span>Item</span>
            <input
              className={styles.input}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              maxLength={60}
            />
          </label>
          <label className={styles.label}>
            <span>Amount</span>
            <input
              className={styles.input}
              value={draft.qty}
              onChange={(e) => setDraft({ ...draft, qty: e.target.value })}
              maxLength={30}
            />
          </label>
        </div>
        <ExpiryPicker value={draft.expiresOn} onChange={(v) => setDraft({ ...draft, expiresOn: v })} />
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.btn}
            onClick={() => {
              const name = draft.name.trim().toLowerCase();
              if (!name) return; // keep editing until it has a name
              onSave({ ...draft, name, qty: draft.qty.trim() });
              setEditing(false);
            }}
          >
            Save
          </button>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => {
              setDraft(item);
              setEditing(false);
            }}
          >
            Cancel
          </button>
        </div>
      </li>
    );
  }

  const u = urgency(item);
  return (
    <li className={`${styles.item} ${styles[u]}`}>
      <span className={styles.dot} aria-hidden>
        {URGENCY_EMOJI[u]}
      </span>
      <div>
        <div className={styles.name}>{item.name}</div>
        <div className={styles.meta}>
          {item.qty ? `${item.qty} · ` : ""}
          {expiryLabel(item.expiresOn)}
        </div>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label={`Edit ${item.name}`}
          onClick={() => {
            setDraft(item);
            setEditing(true);
          }}
        >
          ✏️
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label={`Delete ${item.name}`}
          onClick={() => onDelete(item.id)}
        >
          🗑️
        </button>
      </div>
    </li>
  );
}
