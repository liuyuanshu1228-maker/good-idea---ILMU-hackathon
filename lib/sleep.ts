// P4 (Yuanshu): 😴 sleep and wake reminders through the phone's own calendar.
// A website can't ring an alarm when it's closed (docs/product/risks-and-decisions.md), so we hand the times to the
// calendar app: an .ics file made in the browser (nothing uploaded), or Google Calendar's own "new event" page.
// Times are "floating" (no time zone): the phone shows them at the same clock time wherever it is.
import { signalSaved } from "./syncSignal";

export type SleepDays = "daily" | "weekdays";
export type SleepPrefs = { bed: string; wake: string; days: SleepDays };

export const SLEEP_KEY = "lettuce.sleep";
export const DEFAULT_SLEEP: SleepPrefs = { bed: "23:30", wake: "07:30", days: "daily" };
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function cleanSleep(x: unknown): SleepPrefs {
  const o = typeof x === "object" && x !== null ? (x as Record<string, unknown>) : {};
  return {
    bed: typeof o.bed === "string" && TIME.test(o.bed) ? o.bed : DEFAULT_SLEEP.bed,
    wake: typeof o.wake === "string" && TIME.test(o.wake) ? o.wake : DEFAULT_SLEEP.wake,
    days: o.days === "weekdays" ? "weekdays" : "daily",
  };
}

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Hours between bedtime and wake-up, across midnight. 23:30 → 07:30 = 8. */
export function sleepHours(bed: string, wake: string): number {
  const d = (minutes(wake) - minutes(bed) + 24 * 60) % (24 * 60);
  return Math.round((d / 60) * 10) / 10;
}

/** Adults usually need 7–9 hours (shown as a gentle note, never a rule). */
export const tooShort = (p: SleepPrefs) => sleepHours(p.bed, p.wake) < 7;

/** "2026-12-05" + "23:30" → "20261205T233000" (floating local time). */
const stamp = (date: string, hhmm: string) => `${date.replace(/-/g, "")}T${hhmm.replace(":", "")}00`;
const addMinutes = (date: string, hhmm: string, n: number) => {
  const t = new Date(`${date}T${hhmm}:00Z`).getTime() + n * 60000;
  const d = new Date(t).toISOString();
  return { date: d.slice(0, 10), time: d.slice(11, 16) };
};

/** iCalendar text must escape \ , ; and new lines. */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

export const rrule = (days: SleepDays) => (days === "weekdays" ? "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR" : "FREQ=DAILY");

export type SleepText = { bedTitle: string; bedNote: string; wakeTitle: string; wakeNote: string };

/**
 * Two repeating 10-minute events, each with a reminder at its start.
 * `today` is the first day; `nowUtc` only fills DTSTAMP. Lines end with CRLF as the standard asks.
 */
export function buildIcs(p: SleepPrefs, text: SleepText, today: string, nowUtc: Date = new Date()): string {
  const dtstamp = nowUtc.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const event = (id: string, time: string, title: string, note: string) => {
    const end = addMinutes(today, time, 10);
    return [
      "BEGIN:VEVENT",
      `UID:lettuce-eat-${id}-${today}@good-idea-ilmu-hackathon.vercel.app`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${stamp(today, time)}`,
      `DTEND:${stamp(end.date, end.time)}`,
      `RRULE:${rrule(p.days)}`,
      `SUMMARY:${esc(title)}`,
      `DESCRIPTION:${esc(note)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(title)}`,
      "TRIGGER:PT0S",
      "END:VALARM",
      "END:VEVENT",
    ];
  };
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lettuce Eat//Sleep reminders//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...event("bed", p.bed, text.bedTitle, text.bedNote),
    ...event("wake", p.wake, text.wakeTitle, text.wakeNote),
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

/** Google Calendar's own "new event" page with the time and repeat filled in. Only the time and title go to Google. */
export function googleCalendarUrl(title: string, note: string, today: string, time: string, days: SleepDays): string {
  const end = addMinutes(today, time, 10);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    details: note,
    dates: `${stamp(today, time)}/${stamp(end.date, end.time)}`,
    recur: `RRULE:${rrule(days)}`,
  });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}

// ---------- browser storage ----------
export function loadSleep(): SleepPrefs {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(SLEEP_KEY) : null;
    return raw ? cleanSleep(JSON.parse(raw)) : DEFAULT_SLEEP;
  } catch {
    return DEFAULT_SLEEP;
  }
}

/** The saved times, or null when the user never set them (the Summary tab says "not set" instead of showing defaults). */
export function loadSavedSleep(): SleepPrefs | null {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(SLEEP_KEY) : null;
    return raw ? cleanSleep(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveSleep(p: SleepPrefs): void {
  try {
    window.localStorage.setItem(SLEEP_KEY, JSON.stringify(cleanSleep(p)));
    signalSaved();
  } catch {
    // storage blocked: the reminders still work, the times just aren't remembered
  }
}
