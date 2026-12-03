"use client";
// The whole pantry screen. It owns the list in React state and saves every change to localStorage.
import { useEffect, useState } from "react";
import { useLang, useT } from "@/lib/i18n/useLang";
import { loadPantry, savePantry, type PantryItem } from "@/lib/storage";
import LanguageSwitcher from "@/components/i18n/LanguageSwitcher";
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
    setItems(loadPantry());
    setLoaded(true);
  }, []);

  // Save after every change, but not before the first load, or we'd overwrite the saved list with [].
  useEffect(() => {
    if (loaded) setSaveFailed(!savePantry(items));
  }, [items, loaded]);

  const add = (item: PantryItem) => setItems((prev) => [...prev, item]);
  const update = (item: PantryItem) => setItems((prev) => prev.map((i) => (i.id === item.id ? item : i)));
  const remove = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

  return (
    <main className={styles.wrap}>
      {/* TODO: remove once Member 4 puts the switcher in the app header */}
      <div className={styles.topbar}>
        <LanguageSwitcher />
      </div>
      <h1 className={styles.title}>{t("pantry.title")}</h1>
      <p className={styles.subtitle}>{t("pantry.subtitle")}</p>
      {saveFailed && (
        <p className={styles.warn}>{t("pantry.saveFailed")}</p>
      )}
      <AddItemForm onAdd={add} />
      {loaded && <PantryList items={items} onSave={update} onDelete={remove} onLoadDemo={() => setItems(demoItems(lang))} />}
    </main>
  );
}
