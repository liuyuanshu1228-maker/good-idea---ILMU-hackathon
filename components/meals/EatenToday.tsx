"use client";
// P2 (Jingyu): today's "I ate this" log on the Meals screen: total, and each dish with a way to remove it.
// Grouped by meal (breakfast / lunch / dinner), and each food has "Move to" so a photo or typed food can be put in the
// right meal. This shows even when there is no meal plan today, so a logged food always has a meal to live in.
// ⠿ Drag: hold the handle and drag the food onto another meal. Pointer events (not the HTML drag API, which phones
// don't support), and `touch-action: none` on the handle only, so the rest of the list still scrolls.
import Link from "next/link";
import { useState, type PointerEvent } from "react";
import { totalOf, type MealLog } from "@/lib/mealLog";
import { useT } from "@/lib/i18n/useLang";
import type { Slot } from "@/lib/types";
import s from "./meals.module.css";
import { NutritionTable } from "./NutritionPanel";

const SLOTS: Slot[] = ["breakfast", "lunch", "dinner"];

export default function EatenToday({
  entries,
  onRemove,
  onMove,
}: {
  entries: MealLog[];
  onRemove: (id: string) => void;
  onMove?: (id: string, slot: Slot) => void;
}) {
  const t = useT();
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; over: Slot | null } | null>(null);
  if (entries.length === 0) return null;

  const slotAt = (x: number, y: number): Slot | null => {
    const el = document.elementFromPoint(x, y)?.closest("[data-drop-slot]");
    const v = el?.getAttribute("data-drop-slot");
    return SLOTS.includes(v as Slot) ? (v as Slot) : null;
  };
  const start = (e: PointerEvent<HTMLSpanElement>, id: string) => {
    if (!onMove) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDrag({ id, x: e.clientX, y: e.clientY, over: slotAt(e.clientX, e.clientY) });
  };
  const moveTo = (e: PointerEvent<HTMLSpanElement>) => {
    if (drag) setDrag({ ...drag, x: e.clientX, y: e.clientY, over: slotAt(e.clientX, e.clientY) });
  };
  const end = (e: PointerEvent<HTMLSpanElement>) => {
    if (!drag) return;
    const to = slotAt(e.clientX, e.clientY);
    const from = entries.find((x) => x.id === drag.id)?.slot;
    if (to && to !== from) onMove?.(drag.id, to);
    setDrag(null);
  };
  const dragged = drag ? entries.find((x) => x.id === drag.id) : undefined;
  const total = totalOf(entries);
  const missing = total.meals - total.count;
  return (
    <section className={`${s.card} ${s.eaten}`} aria-label={t("meals.eatenTitle")}>
      <strong>{t("meals.eatenTitle")}</strong>
      <p className={s.eatenSum}>{t("meals.eatenSummary", { n: total.meals, kcal: total.kcal })}</p>
      {SLOTS.map((slot) => {
        const here = entries.filter((e) => e.slot === slot);
        // Empty meals only show while dragging (as drop targets), or when there's a way to move food into them
        if (here.length === 0 && !drag) return null;
        return (
          <div key={slot} data-drop-slot={slot} className={`${s.eatenGroup} ${drag?.over === slot ? s.dropOver : ""}`}>
            <p className={s.eatenSlot}>{t(`meals.${slot}`)}</p>
            {here.length === 0 && <p className={s.dropHint}>{t("meals.dropHere")}</p>}
            <ul className={s.eatenList}>
              {here.map((e) => (
                <li key={e.id} className={drag?.id === e.id ? s.dragging : ""}>
                  {onMove && (
                    <span
                      className={s.handle}
                      onPointerDown={(ev) => start(ev, e.id)}
                      onPointerMove={moveTo}
                      onPointerUp={end}
                      onPointerCancel={() => setDrag(null)}
                      role="img"
                      aria-label={t("meals.dragHint")}
                      title={t("meals.dragHint")}
                    >
                      ⠿
                    </span>
                  )}
                  <span className={s.shopName}>
                    {e.emoji} {e.name}
                    {e.nutrition && <span className={s.meta}> · {e.nutrition.kcal} {t("meals.kcal")}</span>}
                  </span>
                  {onMove && (
                    <label className={`${s.meta} ${s.moveTo}`}>
                      {t("meals.moveTo")}{" "}
                      <select value={e.slot} onChange={(ev) => onMove(e.id, ev.target.value as Slot)} aria-label={`${t("meals.moveTo")}: ${e.name}`}>
                        {SLOTS.map((sl) => (
                          <option key={sl} value={sl}>
                            {t(`meals.${sl}`)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <button className={s.mini} onClick={() => onRemove(e.id)} aria-label={`${t("meals.eatenRemove")}: ${e.name}`}>
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {onMove && <p className={s.dropHint}>{t("meals.dragHint")}</p>}
      {drag && dragged && (
        <div className={s.ghostChip} style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          {dragged.emoji} {dragged.name}
        </div>
      )}
      {total.count > 0 && <NutritionTable n={total} note={t("meals.eatenEstimate")} />}
      {missing > 0 && <p className={s.warn}>{t("meals.eatenPartial", { m: missing, n: total.meals })}</p>}
      <Link href="/week" className={s.linkBtn}>
        {t("meals.seeWeek")}
      </Link>
    </section>
  );
}
