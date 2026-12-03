"use client";
import Link from "next/link";
// The whole pantry screen. It owns the list in React state and saves every change to localStorage.
import { useEffect, useState } from "react";
import { addToPantry } from "@/lib/foods";
import { useLang, useT } from "@/lib/i18n/useLang";
import { loadPantry, savePantry, type PantryItem } from "@/lib/storage";
import AddItemForm from "./AddItemForm";
import PantryList from "./PantryList";
import { demoItems } from "./demoItems";
import styles from "./pantry.module.css";

export default function PantryScreen() {
  const t = useT();
  const lang = useLang();
  const [items, setItems] = useState<PantryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  // Load once, after the page appears in the browser. (On the server there is no localStorage.)
  useEffect(() => {
    // Also tidies up duplicates saved before merging existed.
    setItems(loadPantry().reduce<PantryItem[]>(addToPantry, []));
    setLoaded(true);
  }, []);

  // Save after every change, but not before the first load, or we'd overwrite the saved list with [].
  useEffect(() => {
    if (loaded) setSaveFailed(!savePantry(items));
  }, [items, loaded]);

  // Same food + same expiry date → one row with the amounts added (see addToPantry in lib/foods.ts).
  const add = (item: PantryItem) => setItems((prev) => addToPantry(prev, item));
  const update = (item: PantryItem) => setItems((prev) => addToPantry(prev.filter((i) => i.id !== item.id), item));
  const remove = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  return (
    <main className={styles.wrap}>
      <h1 className={styles.title}>{t("pantry.title")}</h1>
      <p className={styles.subtitle}>{t("pantry.subtitle")}</p>
      {saveFailed && (
        <p className={styles.warn}>{t("pantry.saveFailed")}</p>
      )}
      <AddItemForm onAdd={add} />
      {loaded && <PantryList items={items} onSave={update} onDelete={remove} onLoadDemo={() => setItems(demoItems(lang))} />}
      {loaded && items.length > 0 && (
        <div className={styles.footer}>
          <Link className={styles.next} href="/">
            {t("pantry.next")}
          </Link>
        </div>
      )}
    </main>
  );
}
