"use client";
// Form to add a new pantry item. Only the name is required.
import { useState, type FormEvent } from "react";
import { todayISO } from "@/lib/expiry";
import { newId, type PantryItem } from "@/lib/storage";
import ExpiryPicker from "./ExpiryPicker";
import styles from "./pantry.module.css";

type Props = {
  onAdd: (item: PantryItem) => void;
};

export default function AddItemForm({ onAdd }: Props) {
  const [name, setName] = useState("");
  const [qty, setQty] = useState("");
  const [expiresOn, setExpiresOn] = useState<string | null>(null);
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault(); // stop the browser from reloading the page
    const cleanName = name.trim().toLowerCase();
    if (!cleanName) {
      setError("Type what the item is, e.g. spinach.");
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
    setError("");
  }

  return (
    <form className={`${styles.card} ${styles.form}`} onSubmit={handleSubmit}>
      <div className={styles.row2}>
        <label className={styles.label}>
          <span>Item</span>
          <input
            className={styles.input}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="spinach"
            maxLength={60}
            autoComplete="off"
          />
        </label>
        <label className={styles.label}>
          <span>Amount</span>
          <input
            className={styles.input}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            placeholder="1 bunch"
            maxLength={30}
            autoComplete="off"
          />
        </label>
      </div>
      <ExpiryPicker value={expiresOn} onChange={setExpiresOn} />
      {error && <p className={styles.error}>{error}</p>}
      <button className={styles.btn} type="submit">
        ➕ Add to pantry
      </button>
    </form>
  );
}
