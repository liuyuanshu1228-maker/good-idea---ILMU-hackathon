"use client";
// Form to add a new pantry item. Only the name is required.
import { useState, type FormEvent } from "react";
import { todayISO } from "@/lib/expiry";
import { foodSuggestions } from "@/lib/foods";
import { useLang, useT } from "@/lib/i18n/useLang";
import { newId, type PantryItem } from "@/lib/storage";
import ExpiryPicker from "./ExpiryPicker";
import styles from "./pantry.module.css";

type Props = {
  onAdd: (item: PantryItem) => void;
};

export default function AddItemForm({ onAdd }: Props) {
  const t = useT();
  const lang = useLang();
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [expiresOn, setExpiresOn] = useState<string | null>(null);
  const [error, setError] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault(); // stop the browser from reloading the page
    const cleanName = name.trim().toLowerCase(); // lowercase only changes Latin letters; 菠菜 stays 菠菜
    if (!cleanName) {
      setError(true);
      return;
    }
    onAdd({
      id: newId(),
      name: cleanName,
      qty: qty.trim(),
      addedOn: todayISO(),
      expiresOn,
    });
    setName("");
    setQty("");
    setExpiresOn(null);
    setError(false);
  }

  return (
    <form className={`${styles.card} ${styles.form}`} onSubmit={handleSubmit}>
      <div className={styles.row2}>
        <label className={styles.label}>
          <span>{t("pantry.item")}</span>
          <input
            className={styles.input}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(false);
            }}
            aria-invalid={error}
            list="pantry-food-suggestions"
            placeholder={t("pantry.itemHint")}
            maxLength={60}
            autoComplete="off"
          />
        </label>
        <label className={styles.label}>
          <span>{t("pantry.amount")}</span>
          <input
            className={styles.input}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder={t("pantry.amountHint")}
            maxLength={30}
            autoComplete="off"
          />
        </label>
      </div>
      {/* Typing "spi" suggests "spinach"; picking a known food means it can be translated later */}
      <datalist id="pantry-food-suggestions">
        {foodSuggestions(lang).map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      <ExpiryPicker value={expiresOn} onChange={setExpiresOn} />
      {error && <p className={styles.error}>{t("pantry.nameMissing")}</p>}
      <button className={styles.btn} type="submit">
        {t("pantry.add")}
      </button>
    </form>
  );
}
