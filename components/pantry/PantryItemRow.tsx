"use client";
// One pantry item. Shows its colour dot, or an edit form when ✏️ is tapped.
import { useState } from "react";
import { expiryKind, URGENCY_EMOJI, urgency, type ExpiryKind } from "@/lib/expiry";
import { foodName, foodQty } from "@/lib/foods";
import { useLang, useT } from "@/lib/i18n/useLang";
import type { PantryItem } from "@/lib/storage";
import ExpiryPicker from "./ExpiryPicker";
import styles from "./pantry.module.css";

type Props = {
  item: PantryItem;
  onSave: (item: PantryItem) => void;
  onDelete: (id: string) => void;
};

const LABEL_KEY: Record<ExpiryKind["kind"], string> = {
  noDate: "pantry.noDate",
  expired: "pantry.expired",
  expiredYesterday: "pantry.expiredYesterday",
  today: "pantry.expiresToday",
  tomorrow: "pantry.expiresTomorrow",
  inDays: "pantry.inDays",
};

export default function PantryItemRow({ item, onSave, onDelete }: Props) {
  const t = useT();
  const lang = useLang();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item);

  if (editing) {
    return (
      <li className={`${styles.card} ${styles.form}`}>
        <div className={styles.row2}>
          <label className={styles.label}>
            <span>{t("pantry.item")}</span>
            <input
              className={styles.input}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              maxLength={60}
            />
          </label>
          <label className={styles.label}>
            <span>{t("pantry.amount")}</span>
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
            {t("common.save")}
          </button>
          <button
            type="button"
            className={styles.btnGhost}
            onClick={() => {
              setDraft(item);
              setEditing(false);
            }}
          >
            {t("common.cancel")}
          </button>
        </div>
      </li>
    );
  }

  const u = urgency(item);
  const k = expiryKind(item.expiresOn);
  const label = t(LABEL_KEY[k.kind], "n" in k ? { n: k.n } : undefined);
  return (
    <li className={`${styles.item} ${styles[u]}`}>
      <span className={styles.dot} aria-hidden>
        {URGENCY_EMOJI[u]}
      </span>
      <div>
        <div className={styles.name}>{foodName(item.name, lang)}</div>
        <div className={styles.meta}>
          {item.qty ? `${foodQty(item.qty, lang)} · ` : ""}
          {label}
        </div>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label={t("pantry.edit", { name: foodName(item.name, lang) })}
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
          aria-label={t("pantry.delete", { name: foodName(item.name, lang) })}
          onClick={() => onDelete(item.id)}
        >
          🗑️
        </button>
      </div>
    </li>
  );
}
