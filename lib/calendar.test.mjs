// Meal history calendar (Isaac, 6 Dec): month grid and day detail. Decisions: docs/intent/2026-12-05-p3-outside-world.md (R-17 to R-20).
import { test } from "node:test";
import assert from "node:assert/strict";
import { compareMonth, dayDetail, daysInMonth, firstLoggedMonth, monthGrid, monthOf, shiftMonth } from "./mealCalendar.ts";
import { t } from "./i18n/index.ts";

const N = (kcal, protein = 10) => ({ kcal, protein, carbs: 20, fat: 5, fibre: 2, sugar: 3, salt: 0.5 });
const e = (id, date, slot, kcal, at = "12:00") => ({
  id, date, slot, name: id, emoji: "🍚", rescued: [], loggedAt: `${date}T${at}:00.000Z`, ...(kcal ? { nutrition: N(kcal) } : {}),
});

test("calendar: shiftMonth crosses years both ways", () => {
  assert.deepEqual(shiftMonth({ y: 2026, m: 12 }, 1), { y: 2027, m: 1 });
  assert.deepEqual(shiftMonth({ y: 2026, m: 1 }, -1), { y: 2025, m: 12 });
  assert.deepEqual(shiftMonth({ y: 2026, m: 12 }, -14), { y: 2025, m: 10 });
  assert.deepEqual(monthOf("2026-12-06"), { y: 2026, m: 12 });
  assert.ok(compareMonth({ y: 2026, m: 11 }, { y: 2026, m: 12 }) < 0);
});

test("calendar: days in month, leap February", () => {
  assert.equal(daysInMonth({ y: 2026, m: 12 }), 31);
  assert.equal(daysInMonth({ y: 2028, m: 2 }), 29);
  assert.equal(daysInMonth({ y: 2026, m: 2 }), 28);
});

test("calendar: December 2026 starts on Tuesday, so one blank before day 1 (Monday first)", () => {
  const rows = monthGrid([], { y: 2026, m: 12 });
  assert.ok(rows.every((r) => r.length === 7));
  assert.equal(rows[0][0], null);
  assert.equal(rows[0][1].date, "2026-12-01");
  const days = rows.flat().filter(Boolean);
  assert.equal(days.length, 31);
  assert.equal(days.at(-1).date, "2026-12-31");
});

test("calendar: a month starting on Monday has no blank first cell", () => {
  const rows = monthGrid([], { y: 2026, m: 6 }); // 1 June 2026 is a Monday
  assert.equal(rows[0][0].date, "2026-06-01");
});

test("calendar: each day counts its foods and adds kcal only from estimates; other months ignored", () => {
  const log = [e("a", "2026-12-05", "breakfast", 300), e("b", "2026-12-05", "dinner", 0), e("c", "2026-12-06", "lunch", 450.4), e("x", "2026-11-05", "lunch", 999)];
  const cells = monthGrid(log, { y: 2026, m: 12 }).flat().filter(Boolean);
  const d5 = cells.find((c) => c.date === "2026-12-05");
  assert.deepEqual(d5, { date: "2026-12-05", meals: 2, kcal: 300, moved: 0 });
  assert.equal(cells.find((c) => c.date === "2026-12-06").kcal, 450);
  assert.equal(cells.find((c) => c.date === "2026-12-01").meals, 0);
});

test("calendar: day detail groups by meal in log order, with totals", () => {
  const log = [e("late", "2026-12-05", "lunch", 200, "13:00"), e("early", "2026-12-05", "lunch", 100, "12:00"), e("bf", "2026-12-05", "breakfast", 300), e("no", "2026-12-05", "dinner", 0), e("other", "2026-12-04", "dinner", 500)];
  const d = dayDetail(log, "2026-12-05");
  assert.deepEqual(d.bySlot.lunch.map((x) => x.id), ["early", "late"]);
  assert.deepEqual(d.bySlot.breakfast.map((x) => x.id), ["bf"]);
  assert.equal(d.bySlot.dinner.length, 1);
  assert.equal(d.total.meals, 4);
  assert.equal(d.total.count, 3);
  assert.equal(d.total.kcal, 600);
  assert.equal(d.total.protein, 30);
  assert.equal(dayDetail(log, "2026-12-01").total.meals, 0);
});

test("calendar: first logged month, or null for an empty log", () => {
  assert.equal(firstLoggedMonth([]), null);
  assert.deepEqual(firstLoggedMonth([e("a", "2026-12-05", "lunch", 1), e("b", "2026-10-30", "lunch", 1)]), { y: 2026, m: 10 });
});

test("calendar: text exists in en, ms and zh", () => {
  for (const k of ["calTitle", "calNote", "calPrev", "calNext", "calLegend", "calPick", "calDayLabel", "calEmptyDay", "calDaySum", "calNoEst", "calTotalNote"]) {
    const en = t("en", `week.${k}`);
    assert.notEqual(en, `week.${k}`, k);
    assert.notEqual(t("ms", `week.${k}`), en, `ms ${k}`);
    assert.notEqual(t("zh", `week.${k}`), en, `zh ${k}`);
  }
});

// ---------- Summary tab (6 Dec): workouts and sleep ----------
const w = (id, date, minutes, kcal) => ({ id, date, name: `w${id}`, minutes, ...(kcal !== undefined ? { kcal } : {}) });

test("summary: calendar days add up workout minutes; other months ignored", () => {
  const cells = monthGrid([], { y: 2026, m: 12 }, [w("1", "2026-12-03", 20), w("2", "2026-12-03", 10), w("3", "2026-11-30", 30)]).flat().filter(Boolean);
  assert.equal(cells.find((c) => c.date === "2026-12-03").moved, 30);
  assert.equal(cells.find((c) => c.date === "2026-12-01").moved, 0);
  assert.equal(monthGrid([], { y: 2026, m: 12 }).flat().filter(Boolean)[0].moved, 0); // no workouts given
});

test("summary: day detail lists that day's workouts only", () => {
  const d = dayDetail([], "2026-12-03", [w("1", "2026-12-03", 20, 150), w("2", "2026-12-04", 10)]);
  assert.deepEqual(d.workouts.map((x) => x.id), ["1"]);
  assert.equal(d.total.meals, 0);
  assert.deepEqual(dayDetail([], "2026-12-03").workouts, []);
});

test("summary: the ‹ arrow reaches the first month with a meal or a workout", () => {
  assert.deepEqual(firstLoggedMonth([e("a", "2026-12-05", "lunch", 1)], [w("1", "2026-09-10", 10)]), { y: 2026, m: 9 });
  assert.deepEqual(firstLoggedMonth([], [w("1", "2026-11-10", 10)]), { y: 2026, m: 11 });
});

test("summary: tab is called Summary / Ringkasan / 总结, and the new text exists in all 3 languages", () => {
  assert.equal(t("en", "common.tabWeek"), "Summary");
  assert.equal(t("ms", "common.tabWeek"), "Ringkasan");
  assert.equal(t("zh", "common.tabWeek"), "总结");
  for (const k of ["calMoved", "calMovedLine", "calMovedKcal", "calDayLabelMoved", "sleepTitle", "sleepLine", "sleepDays_daily", "sleepDays_weekdays", "sleepShort", "sleepNone", "sleepNote", "sleepGo"]) {
    for (const lang of ["en", "ms", "zh"]) assert.notEqual(t(lang, `week.${k}`), `week.${k}`, `${lang} ${k}`);
    assert.notEqual(t("zh", `week.${k}`), t("en", `week.${k}`), `zh ${k}`);
  }
});
