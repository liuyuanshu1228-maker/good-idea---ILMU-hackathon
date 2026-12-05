"use client";
// P3 (Yunxi Kang): "🍽️ Don't feel like cooking?" card. Decisions: docs/intent/2026-12-05-p3-outside-world.md (R-09 to R-11).
// A Google Maps link only: the app never reads location, and allergies never go into the link (only the diet word).
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/useLang";
import { dineOutUrl } from "@/lib/outside";
import { loadProfile } from "@/lib/profile";
import type { Diet, Lang } from "@/lib/types";
import s from "./meals.module.css";

export default function DineOut({ lang }: { lang: Lang }) {
  const t = useT();
  const [diet, setDiet] = useState<Diet>("none");
  useEffect(() => setDiet(loadProfile().diet), []);

  return (
    <section className={`${s.card} ${s.dine}`}>
      <strong>{t("meals.dineTitle")}</strong>
      <a className={`${s.ghost} ${s.outLink}`} href={dineOutUrl(diet, lang)} target="_blank" rel="noopener noreferrer">
        {t("meals.dineBtn")}
      </a>
      <p className={s.nutriNote}>
        ⚠️ {t("meals.dineNote")}
        {diet === "halal" && ` ${t("meals.dineHalal")}`}
      </p>
    </section>
  );
}
