// P4 tests (docs/intent/2026-12-05-p4-body-and-routine.md, R-19): text log, sleep calendar, workouts, both routes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildLogTextMessages, cleanText, fallbackFoods, parseLogText, slotForHour } from "./textLog.ts";
import { cleanLog, makeSaidEntry, weekSummary } from "./mealLog.ts";
import { buildIcs, cleanSleep, googleCalendarUrl, sleepHours, tooShort } from "./sleep.ts";
import {
  MINUTES, backupWorkout, cleanPrefs, cleanWeight, cleanWorkoutLog, fitTo, goalKey, kcalBurned, movedOn, parseWorkout,
} from "./workout.ts";

const T = "2026-12-05";

// ---------- A. say or type what I ate ----------

test("cleanText: strings only, no control characters, max 200", () => {
  assert.equal(cleanText(42), "");
  assert.equal(cleanText("  nasi\n lemak\u0000 "), "nasi lemak");
  assert.equal(cleanText("x".repeat(500)).length, 200);
});

test("slotForHour: morning breakfast, afternoon lunch, evening dinner", () => {
  assert.deepEqual([6, 10, 11, 15, 16, 23].map(slotForHour), ["breakfast", "breakfast", "lunch", "lunch", "dinner", "dinner"]);
  assert.equal(slotForHour(NaN), "lunch");
});

test("log-text prompt: the user's words go in the user message, language and fallback slot in the rules", () => {
  const [sys, user] = buildLogTextMessages("tadi makan roti canai", "ms", "breakfast");
  assert.match(sys.content, /Bahasa Melayu/);
  assert.match(sys.content, /use "breakfast"/);
  assert.equal(user.content, "tadi makan roti canai");
});

test("parseLogText: keeps good entries, fixes slots and emoji, checks nutrition, max 6", () => {
  const items = parseLogText(
    {
      items: [
        { name: "nasi lemak", emoji: "🍛", slot: "lunch", nutrition: { kcal: 650, protein: 18 } },
        { name: "teh tarik", emoji: "", slot: "snack", nutrition: { kcal: 99999 } }, // bad slot, absurd kcal
        { name: "  " },
        "nope",
        ...Array.from({ length: 10 }, (_, i) => ({ name: `kuih ${i}` })),
      ],
    },
    "dinner",
  );
  assert.equal(items.length, 6);
  assert.equal(items[0].nutrition.kcal, 650);
  assert.deepEqual([items[1].slot, items[1].emoji, "nutrition" in items[1]], ["dinner", "🍽️", false]);
  assert.deepEqual(parseLogText("garbage", "lunch"), []);
});

test("fallbackFoods: what they typed becomes one entry with no estimate", () => {
  assert.deepEqual(fallbackFoods("  mee goreng ", "lunch"), [{ name: "mee goreng", emoji: "🍽️", slot: "lunch" }]);
  assert.deepEqual(fallbackFoods("", "lunch"), []);
});

test("said entries go into the P2 log, survive cleaning, and count in the week", () => {
  const e = makeSaidEntry({ name: "nasi lemak", emoji: "🍛", slot: "lunch", nutrition: { kcal: 650, protein: 18, carbs: 80, fat: 28, fibre: 4, sugar: 6, salt: 2.5 } }, T, "a");
  assert.equal(e.source, "said");
  assert.deepEqual(e.rescued, []);
  const [back] = cleanLog(JSON.parse(JSON.stringify([e])));
  assert.equal(back.source, "said");
  assert.equal(weekSummary([back], T).days.at(-1).kcal, 650);
  assert.equal("source" in cleanLog([{ ...e, source: "hacked" }])[0], false);
});

// ---------- C. sleep reminders ----------

test("cleanSleep and sleepHours (across midnight)", () => {
  assert.deepEqual(cleanSleep({ bed: "25:00", wake: "6:30", days: "x" }), { bed: "23:30", wake: "07:30", days: "daily" });
  assert.equal(sleepHours("23:30", "07:30"), 8);
  assert.equal(sleepHours("01:00", "06:30"), 5.5);
  assert.equal(sleepHours("22:00", "22:00"), 0);
  assert.equal(tooShort({ bed: "01:00", wake: "06:30", days: "daily" }), true);
  assert.equal(tooShort({ bed: "23:00", wake: "07:00", days: "daily" }), false);
});

test(".ics: two repeating events with reminders, floating times, CRLF, escaped text", () => {
  const ics = buildIcs({ bed: "23:30", wake: "07:00", days: "weekdays" }, { bedTitle: "Bed; now", bedNote: "a,b", wakeTitle: "Wake", wakeNote: "x" }, T, new Date("2026-12-05T01:02:03Z"));
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2);
  assert.equal(ics.match(/BEGIN:VALARM/g).length, 2);
  assert.match(ics, /DTSTART:20261205T233000\r\n/);
  assert.match(ics, /DTEND:20261205T234000\r\n/);
  assert.match(ics, /DTSTART:20261205T070000\r\n/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR\r\n/);
  assert.match(ics, /DTSTAMP:20261205T010203Z/);
  assert.match(ics, /SUMMARY:Bed\\; now/);
  assert.match(ics, /DESCRIPTION:a\\,b/);
  assert.doesNotMatch(ics, /TZID|Z\r\nDTEND/); // floating local times
  assert.doesNotMatch(ics.replace(/\r\n/g, ""), /\n/); // no bare LF
});

test(".ics: an event that crosses midnight ends the next day", () => {
  const ics = buildIcs({ bed: "23:55", wake: "07:00", days: "daily" }, { bedTitle: "b", bedNote: "", wakeTitle: "w", wakeNote: "" }, "2026-12-31");
  assert.match(ics, /DTEND:20270101T000500/);
  assert.match(ics, /RRULE:FREQ=DAILY\r\n/);
});

test("Google Calendar link: Google's own page, only title, note, time and repeat", () => {
  const u = new URL(googleCalendarUrl("😴 Bed", "note", T, "23:30", "daily"));
  assert.equal(u.origin + u.pathname, "https://calendar.google.com/calendar/render");
  assert.equal(u.searchParams.get("action"), "TEMPLATE");
  assert.equal(u.searchParams.get("dates"), "20261205T233000/20261205T234000");
  assert.equal(u.searchParams.get("recur"), "RRULE:FREQ=DAILY");
  assert.deepEqual([...u.searchParams.keys()].sort(), ["action", "dates", "details", "recur", "text"]);
});

// ---------- B. workouts ----------

test("goalKey, cleanPrefs, cleanWeight", () => {
  assert.deepEqual(["lose_weight", "muscle", "healthier", "save_money", "be a pro", 5].map(goalKey), ["lose_weight", "muscle", "healthier", "healthier", "healthier", "healthier"]);
  assert.deepEqual(cleanPrefs({ minutes: 45, place: "beach" }), { minutes: 20, place: "home" });
  assert.deepEqual(cleanPrefs({ minutes: "30", place: "gym" }), { minutes: 30, place: "gym" });
  assert.deepEqual(["60", 72.46, 10, 400, "abc", null].map(cleanWeight), [60, 72.5, null, null, null, null]);
});

test("kcalBurned: MET × kg × hours, nothing without a weight", () => {
  const ex = [{ effort: "easy", minutes: 4 }, { effort: "moderate", minutes: 12 }, { effort: "hard", minutes: 4 }];
  // 3*60*4/60 + 5*60*12/60 + 7*60*4/60 = 12 + 60 + 28 = 100
  assert.equal(kcalBurned(ex, 60), 100);
  assert.equal(kcalBurned(ex, null), null);
});

test("fitTo: minutes add up exactly, each at least 1", () => {
  const ex = (m, part = "main") => ({ part, name: "x", emoji: "x", how: "", minutes: m, effort: "moderate" });
  for (const total of [10, 20, 30]) {
    const out = fitTo([ex(4, "warmup"), ex(9), ex(7), ex(13), ex(4, "cooldown")], total);
    assert.equal(out.reduce((s, e) => s + e.minutes, 0), total);
    assert.ok(out.every((e) => e.minutes >= 1));
  }
});

test("parseWorkout: adds a warm-up and cool-down if missing, fits the time, forces them easy", () => {
  const w = parseWorkout(
    { title: "Leg day", exercises: [{ part: "main", name: "Squats", minutes: 10, effort: "hard" }, { name: "Lunges", minutes: 10, effort: "silly" }] },
    20,
    "zh",
  );
  assert.deepEqual(w.exercises.map((e) => e.part), ["warmup", "main", "main", "cooldown"]);
  assert.equal(w.exercises[0].name, "原地踏步 + 手臂绕圈");
  assert.equal(w.exercises.reduce((s, e) => s + e.minutes, 0), 20);
  assert.equal(w.exercises[2].effort, "moderate"); // unknown effort
  assert.ok(["warmup", "cooldown"].every((p) => w.exercises.find((e) => e.part === p).effort === "easy"));
  assert.equal(parseWorkout({ exercises: [{ name: "Only one", part: "main" }] }, 20, "en"), null);
  assert.equal(parseWorkout("nope", 20, "en"), null);
});

test("backup workouts: every goal × place × time × language is complete and fits the time", () => {
  for (const goal of ["lose_weight", "muscle", "healthier"])
    for (const place of ["home", "gym"])
      for (const minutes of MINUTES)
        for (const lang of ["en", "ms", "zh"]) {
          const w = backupWorkout(goal, minutes, place, lang);
          assert.equal(w.source, "mock");
          assert.equal(w.exercises.reduce((s, e) => s + e.minutes, 0), minutes, `${goal}/${place}/${minutes}`);
          assert.equal(w.exercises[0].part, "warmup");
          assert.equal(w.exercises.at(-1).part, "cooldown");
          assert.ok(w.exercises.filter((e) => e.part === "main").length >= 2);
          assert.ok(w.exercises.every((e) => e.name && e.how && e.minutes >= 1));
        }
});

test("workout log: cleaned, and minutes / kcal per day", () => {
  const log = cleanWorkoutLog([
    { id: "a", date: T, name: "x", minutes: 20, kcal: 100 },
    { id: "b", date: T, name: "y", minutes: 10 },
    { id: "c", date: "bad", minutes: 10 },
    { id: "d", date: T, minutes: -5 },
    { id: "e", date: T, minutes: 10, kcal: 99999 },
  ]);
  assert.deepEqual(log.map((e) => e.id), ["a", "b", "e"]);
  assert.equal("kcal" in log[2], false);
  assert.deepEqual(movedOn(log, T), { minutes: 40, kcal: 100, withKcal: 1 });
});

// ---------- the two routes: never crash, backup marked "mock", ILMU answer marked "ilmu" ----------

const realFetch = globalThis.fetch;
const ilmuReply = (content, status = 200) => async () =>
  new Response(JSON.stringify({ choices: [{ message: { content }, finish_reason: "stop" }] }), { status });

async function withFetch(fake, fn) {
  process.env.ILMU_API_KEY = "sk-test";
  globalThis.fetch = fake;
  try {
    return await fn();
  } finally {
    globalThis.fetch = realFetch;
    delete process.env.ILMU_API_KEY;
  }
}
const post = (mod, body) => mod.POST(new Request("http://x", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));

test("api/log-text: no key, ILMU errors and bad answers → 200 backup; good answer → ilmu", async () => {
  const mod = await import("../app/api/log-text/route.ts");
  delete process.env.ILMU_API_KEY;
  let r = await (await post(mod, { text: "mee goreng", lang: "en", hour: 13 })).json();
  assert.deepEqual(r, { items: [{ name: "mee goreng", emoji: "🍽️", slot: "lunch" }], source: "mock" });
  r = await (await post(mod, { text: "   ", lang: "en" })).json();
  assert.equal(r.error, "empty");
  r = await (await post(mod, "{not json")).json();
  assert.equal(r.error, "empty");

  for (const fake of [ilmuReply("", 500), ilmuReply("not json"), ilmuReply('{"items":[]}'), async () => { throw new Error("network"); }]) {
    const res = await withFetch(fake, () => post(mod, { text: "roti canai", lang: "ms", hour: 8 }));
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.source, "mock");
    assert.equal(j.items[0].slot, "breakfast");
  }
  const good = await withFetch(ilmuReply('{"items":[{"name":"roti canai","emoji":"🫓","slot":"breakfast","nutrition":{"kcal":300}}]}'), () =>
    post(mod, { text: "roti canai", lang: "ms", hour: 8 }),
  );
  const j = await good.json();
  assert.equal(j.source, "ilmu");
  assert.equal(j.items[0].nutrition.kcal, 300);
});

test("api/workout: no key or bad answers → 200 backup that fits the time; good answer → ilmu", async () => {
  const mod = await import("../app/api/workout/route.ts");
  delete process.env.ILMU_API_KEY;
  let w = await (await post(mod, { goal: "muscle", minutes: 10, place: "gym", lang: "zh" })).json();
  assert.equal(w.source, "mock");
  assert.equal(w.exercises.reduce((s, e) => s + e.minutes, 0), 10);
  w = await (await post(mod, "{broken")).json();
  assert.equal(w.minutes, 20);

  for (const fake of [ilmuReply("", 429), ilmuReply('{"exercises":[]}'), async () => { throw new Error("timeout"); }]) {
    const res = await withFetch(fake, () => post(mod, { goal: "lose_weight", minutes: 30, place: "home", lang: "en" }));
    assert.equal(res.status, 200);
    assert.equal((await res.json()).source, "mock");
  }
  const ai = JSON.stringify({
    title: "Quick legs",
    exercises: [
      { part: "warmup", name: "March", minutes: 3, effort: "easy" },
      { part: "main", name: "Squats", minutes: 8, effort: "moderate", reps: "3 × 12" },
      { part: "main", name: "Bridges", minutes: 8, effort: "easy" },
      { part: "cooldown", name: "Stretch", minutes: 3, effort: "easy" },
    ],
  });
  const res = await withFetch(ilmuReply(ai), () => post(mod, { goal: "healthier", minutes: 20, place: "home", lang: "en" }));
  w = await res.json();
  assert.equal(w.source, "ilmu");
  assert.equal(w.title, "Quick legs");
  assert.equal(w.exercises.reduce((s, e) => s + e.minutes, 0), 20);
});
