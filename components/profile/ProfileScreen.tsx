"use client";
// Member 2: onboarding screen. Allergies, diet and goal. Saves after every tap.
import { useEffect, useState, type FormEvent } from "react";
import { useT } from "@/lib/i18n/useLang";
import { REMOTE_EVENT } from "@/lib/syncSignal";
import { CUISINES, EMPTY_PROFILE, loadProfile, saveProfile, type Diet, type Profile } from "@/lib/profile";
import styles from "./profile.module.css";

const ALLERGY_CHIPS: { key: string; emoji: string }[] = [
  { key: "peanut", emoji: "🥜" },
  { key: "treenut", emoji: "🌰" },
  { key: "shellfish", emoji: "🦐" },
  { key: "fish", emoji: "🐟" },
  { key: "egg", emoji: "🥚" },
  { key: "dairy", emoji: "🥛" },
  { key: "soy", emoji: "🫘" },
  { key: "gluten", emoji: "🌾" },
  { key: "sesame", emoji: "🫓" },
];
const KNOWN = new Set(ALLERGY_CHIPS.map((c) => c.key));

const DIET_OPTIONS: { key: Diet; emoji: string }[] = [
  { key: "none", emoji: "🍽️" },
  { key: "halal", emoji: "✅" },
  { key: "vegetarian", emoji: "🥕" },
  { key: "vegan", emoji: "🌱" },
];

const CUISINE_EMOJI: Record<(typeof CUISINES)[number], string> = {
  malaysian: "🇲🇾", chinese: "🥢", indian: "🍛", western: "🥩", italian: "🍝", japanese: "🍣", korean: "🥘", thai: "🌶️",
};

const GOALS: { key: string; emoji: string }[] = [
  { key: "healthier", emoji: "💚" },
  { key: "lose_weight", emoji: "⚖️" },
  { key: "muscle", emoji: "💪" },
  { key: "save_money", emoji: "💰" },
];

export default function ProfileScreen() {
  const t = useT();
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState<"idle" | "ok" | "failed">("idle");
  const [other, setOther] = useState("");

  useEffect(() => {
    setProfile(loadProfile());
    setLoaded(true);
    // P1: the profile changed on another device and sync just downloaded it
    const reload = () => setProfile(loadProfile());
    window.addEventListener(REMOTE_EVENT, reload);
    return () => window.removeEventListener(REMOTE_EVENT, reload);
  }, []);

  // Every change goes through here, so the profile is always saved.
  function change(next: Profile) {
    setProfile(next);
    setSaved(saveProfile(next) ? "ok" : "failed");
  }

  function toggleAllergy(key: string) {
    const has = profile.allergies.includes(key);
    change({ ...profile, allergies: has ? profile.allergies.filter((a) => a !== key) : [...profile.allergies, key] });
  }

  function addOther(e: FormEvent) {
    e.preventDefault();
    const word = other.trim().toLowerCase();
    if (word && !profile.allergies.includes(word)) change({ ...profile, allergies: [...profile.allergies, word] });
    setOther("");
  }

  const custom = profile.allergies.filter((a) => !KNOWN.has(a));

  return (
    <main className={styles.wrap}>
      <h1 className={styles.title}>{t("profile.title")}</h1>
      <p className={styles.subtitle}>{t("profile.subtitle")}</p>

      {/* Render the form only after loading, so a saved profile never flashes as empty */}
      {loaded && (
        <>
          <section className={styles.card} aria-labelledby="allergies-title">
            <h2 id="allergies-title" className={styles.h2}>🚫 {t("profile.allergiesTitle")}</h2>
            <p className={styles.hint}>{t("profile.allergiesHint")}</p>
            <div className={styles.chips}>
              {ALLERGY_CHIPS.map((c) => {
                const on = profile.allergies.includes(c.key);
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={on}
                    className={`${styles.chip} ${on ? styles.chipOn : ""}`}
                    onClick={() => toggleAllergy(c.key)}
                  >
                    {c.emoji} {t(`profile.${c.key}`)}
                  </button>
                );
              })}
              {custom.map((word) => (
                <button
                  key={word}
                  type="button"
                  aria-label={t("profile.remove", { name: word })}
                  className={`${styles.chip} ${styles.chipOn}`}
                  onClick={() => toggleAllergy(word)}
                >
                  {word} ✕
                </button>
              ))}
            </div>
            <form className={styles.row} onSubmit={addOther}>
              <input
                id="other-allergy"
                className={styles.input}
                value={other}
                onChange={(e) => setOther(e.target.value)}
                placeholder={t("profile.otherHint")}
                aria-label={t("profile.otherLabel")}
                maxLength={40}
                autoComplete="off"
              />
              <button type="submit" className={styles.btnGhost}>
                {t("profile.otherAdd")}
              </button>
            </form>
          </section>

          <section className={styles.card} aria-labelledby="diet-title">
            <h2 id="diet-title" className={styles.h2}>🥗 {t("profile.dietTitle")}</h2>
            <div className={styles.options} role="radiogroup" aria-labelledby="diet-title">
              {DIET_OPTIONS.map((d) => {
                const on = profile.diet === d.key;
                return (
                  <button
                    key={d.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className={`${styles.option} ${on ? styles.optionOn : ""}`}
                    onClick={() => change({ ...profile, diet: d.key })}
                  >
                    <span>
                      {d.emoji} {t(`profile.diet_${d.key}`)}
                    </span>
                    <small>{t(`profile.dietNote_${d.key}`)}</small>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={styles.card} aria-labelledby="goal-title">
            <h2 id="goal-title" className={styles.h2}>🎯 {t("profile.goalTitle")}</h2>
            <div className={styles.chips} role="radiogroup" aria-labelledby="goal-title">
              {GOALS.map((g) => {
                const on = profile.goal === g.key;
                return (
                  <button
                    key={g.key}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    className={`${styles.chip} ${on ? styles.chipOnGreen : ""}`}
                    onClick={() => change({ ...profile, goal: g.key })}
                  >
                    {g.emoji} {t(`profile.goal_${g.key}`)}
                  </button>
                );
              })}
            </div>
          </section>

          <section className={styles.card} aria-labelledby="cuisine-title">
            <h2 id="cuisine-title" className={styles.h2}>🌏 {t("profile.cuisineTitle")}</h2>
            <p className={styles.hint}>{t("profile.cuisineHint")}</p>
            <div className={styles.chips}>
              {CUISINES.map((c) => {
                const list = profile.cuisines ?? [];
                const on = list.includes(c);
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={on}
                    className={`${styles.chip} ${on ? styles.chipOnGreen : ""}`}
                    onClick={() => change({ ...profile, cuisines: on ? list.filter((x) => x !== c) : [...list, c] })}
                  >
                    {CUISINE_EMOJI[c]} {t(`profile.cuisine_${c}`)}
                  </button>
                );
              })}
            </div>
          </section>

          <p className={styles.warn}>{t("profile.warning")}</p>

          <div className={styles.footer}>
            <span aria-live="polite" className={saved === "failed" ? styles.error : styles.status}>
              {saved === "ok" ? t("profile.saved") : saved === "failed" ? t("profile.saveFailed") : ""}
            </span>
            <a className={styles.next} href="/pantry">
              {t("profile.next")}
            </a>
          </div>
        </>
      )}
    </main>
  );
}
