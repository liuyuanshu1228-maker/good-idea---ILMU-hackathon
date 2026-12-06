// P4 (Yuanshu): 🏋️ a workout for the user's goal. Plain functions (easy to test); the route is app/api/workout/route.ts.
// Safety is in code, not only in the prompt (docs/intent/2026-12-05-p4-body-and-routine.md R-09, R-10):
// every workout gets a warm-up and a cool-down, the time is cut to what the user picked,
// and calories burned are computed here from effort × body weight, never taken from the AI.
import { signalSaved } from "./syncSignal";
import type { ChatMessage } from "./ilmu";
import type { Lang } from "./types";

export type Place = "home" | "gym";
export type Effort = "easy" | "moderate" | "hard";
export type Part = "warmup" | "main" | "cooldown";
export type GoalKey = "lose_weight" | "muscle" | "healthier";
export const MINUTES = [10, 20, 30] as const;
export type Minutes = (typeof MINUTES)[number];

export type Exercise = { part: Part; name: string; emoji: string; how: string; minutes: number; reps?: string; effort: Effort };
export type Workout = { title: string; exercises: Exercise[]; minutes: number; source: "ilmu" | "mock" };
export type WorkoutPrefs = { minutes: Minutes; place: Place };

export const PREFS_KEY = "lettuce.workoutPrefs";
export const LOG_KEY = "lettuce.workoutLog";
export const BODY_KEY = "lettuce.body";
export const MAX_LOG = 200;

/** MET (energy per kg per hour) by effort: walking ≈ 3, brisk bodyweight circuit ≈ 5, vigorous ≈ 7. */
export const MET: Record<Effort, number> = { easy: 3, moderate: 5, hard: 7 };

/** The profile goal → one of three workout goals. "save_money" or free text count as "healthier". */
export function goalKey(goal: unknown): GoalKey {
  return goal === "lose_weight" || goal === "muscle" ? goal : "healthier";
}

export function cleanPrefs(x: unknown): WorkoutPrefs {
  const o = typeof x === "object" && x !== null ? (x as Record<string, unknown>) : {};
  const m = Number(o.minutes);
  return { minutes: (MINUTES as readonly number[]).includes(m) ? (m as Minutes) : 20, place: o.place === "gym" ? "gym" : "home" };
}

/** Body weight in kg, or null. Only used for calories burned; kept in this browser only. */
export function cleanWeight(x: unknown): number | null {
  const n = typeof x === "string" ? parseFloat(x) : typeof x === "number" ? x : NaN;
  return Number.isFinite(n) && n >= 25 && n <= 300 ? Math.round(n * 10) / 10 : null;
}

/** kcal = MET × kg × hours, added over the exercises. null without a weight. */
export function kcalBurned(exercises: Pick<Exercise, "effort" | "minutes">[], kg: number | null): number | null {
  if (kg === null) return null;
  return Math.round(exercises.reduce((s, e) => s + MET[e.effort] * kg * (e.minutes / 60), 0));
}

const LANGUAGE_NAME: Record<Lang, string> = {
  en: "English",
  ms: "Bahasa Melayu (Malaysian Malay)",
  zh: "Simplified Chinese (简体中文)",
};
const GOAL_TEXT: Record<GoalKey, string> = {
  lose_weight: "lose weight (more moving, steady effort)",
  muscle: "build muscle (strength moves, controlled reps)",
  healthier: "feel healthier (a mix of moving, strength and stretching)",
};

export function buildWorkoutMessages(goal: GoalKey, minutes: Minutes, place: Place, lang: Lang): ChatMessage[] {
  const system = `You are a friendly, careful fitness coach for a beginner in Malaysia (often a student in a small room).
Make ONE workout for today.

- Goal: ${GOAL_TEXT[goal]}.
- Total time: ${minutes} minutes, including warm-up and cool-down.
- Place: ${place === "home" ? "at home, no equipment, small space, quiet (no jumping that disturbs neighbours unless low-impact)" : "a normal gym (treadmill, bike, dumbbells, machines)"}.

Rules:
1. Start with a gentle warm-up and end with a cool-down stretch.
2. 3 to 6 main exercises, beginner-friendly, low injury risk. Nothing that needs a spotter. No extreme or "fat-burning" claims.
3. Each item: "part" ("warmup" | "main" | "cooldown"), "name", "emoji", "how" (one short sentence on doing it safely),
   "minutes" (whole number, the time it takes including rest), optional "reps" (like "3 × 10"), "effort" ("easy" | "moderate" | "hard").
4. The minutes must add up to about ${minutes}.
5. Write names and "how" in ${LANGUAGE_NAME[lang]}. JSON keys and the values of "part" and "effort" stay in English.
6. Answer with JSON only, no markdown:
{"title":"short title","exercises":[{"part":"warmup","name":"...","emoji":"🚶","how":"...","minutes":3,"effort":"easy"}]}`;
  return [
    { role: "system", content: system },
    { role: "user", content: "Today's workout, please." },
  ];
}

const PARTS: Part[] = ["warmup", "main", "cooldown"];
const EFFORTS: Effort[] = ["easy", "moderate", "hard"];
const str = (x: unknown, max: number) => (typeof x === "string" ? x.trim().slice(0, max) : "");

/** Scale the minutes so they add up to exactly `total` (each at least 1). */
export function fitTo(exercises: Exercise[], total: number): Exercise[] {
  if (exercises.length === 0) return [];
  const sum = exercises.reduce((s, e) => s + e.minutes, 0) || exercises.length;
  const out = exercises.map((e) => ({ ...e, minutes: Math.max(1, Math.round(((e.minutes || 1) * total) / sum)) }));
  // fix rounding on the longest main exercise (or the longest item)
  let diff = total - out.reduce((s, e) => s + e.minutes, 0);
  const order = [...out.keys()].sort((a, b) => (out[b].part === "main" ? 1 : 0) - (out[a].part === "main" ? 1 : 0) || out[b].minutes - out[a].minutes);
  for (const i of order) {
    if (diff === 0) break;
    const next = Math.max(1, out[i].minutes + diff);
    diff -= next - out[i].minutes;
    out[i] = { ...out[i], minutes: next };
  }
  return out;
}

/**
 * Check the AI's workout. Returns null if there are fewer than 2 usable main exercises.
 * Missing warm-up or cool-down is added from our own (safe) ones. Total minutes are fitted to the pick.
 */
export function parseWorkout(raw: unknown, minutes: Minutes, lang: Lang): Omit<Workout, "source"> | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const list = Array.isArray(o.exercises) ? o.exercises : [];
  const items: Exercise[] = [];
  for (const x of list.slice(0, 10)) {
    if (typeof x !== "object" || x === null) continue;
    const e = x as Record<string, unknown>;
    const name = str(e.name, 60);
    if (!name) continue;
    const m = Number(e.minutes);
    items.push({
      part: PARTS.includes(e.part as Part) ? (e.part as Part) : "main",
      name,
      emoji: str(e.emoji, 8) || "💪",
      how: str(e.how, 160),
      minutes: Number.isFinite(m) && m > 0 ? Math.min(Math.round(m), 30) : 3,
      ...(str(e.reps, 20) ? { reps: str(e.reps, 20) } : {}),
      effort: EFFORTS.includes(e.effort as Effort) ? (e.effort as Effort) : "moderate",
    });
  }
  const mains = items.filter((e) => e.part === "main").slice(0, 6);
  if (mains.length < 2) return null;
  const warm = items.find((e) => e.part === "warmup") ?? backupPart("warmup", lang);
  const cool = items.find((e) => e.part === "cooldown") ?? backupPart("cooldown", lang);
  const exercises = fitTo([{ ...warm, effort: "easy" }, ...mains, { ...cool, effort: "easy" }], minutes);
  return { title: str(o.title, 60) || BACKUP_TITLE[lang], exercises, minutes };
}

// ---------- backup workouts (ILMU down or no key): 3 goals × home / gym, in en / ms / zh ----------

type T3 = Record<Lang, string>;
type Move = { part: Part; emoji: string; effort: Effort; minutes: number; reps?: string; name: T3; how: T3 };

const WARM: Move = {
  part: "warmup", emoji: "🚶", effort: "easy", minutes: 4,
  name: { en: "March on the spot + arm circles", ms: "Berkawad setempat + putar lengan", zh: "原地踏步 + 手臂绕圈" },
  how: { en: "Easy pace, swing your arms, roll the shoulders.", ms: "Rentak perlahan, hayun lengan, putar bahu.", zh: "慢速，甩动手臂，转动肩膀。" },
};
const COOL: Move = {
  part: "cooldown", emoji: "🧘", effort: "easy", minutes: 4,
  name: { en: "Stretch: legs, chest, back", ms: "Regangan: kaki, dada, belakang", zh: "拉伸：腿、胸、背" },
  how: { en: "Hold each stretch 20–30 seconds, breathe slowly, no bouncing.", ms: "Tahan setiap regangan 20–30 saat, bernafas perlahan, jangan melantun.", zh: "每个动作保持 20–30 秒，慢慢呼吸，不要弹振。" },
};
const M = (emoji: string, effort: Effort, minutes: number, reps: string | undefined, name: T3, how: T3): Move => ({ part: "main", emoji, effort, minutes, reps, name, how });

const SQUAT = M("🦵", "moderate", 5, "3 × 12", { en: "Bodyweight squats", ms: "Cangkung berat badan", zh: "徒手深蹲" }, { en: "Feet shoulder-width, sit back like onto a chair, knees over toes.", ms: "Kaki selebar bahu, duduk ke belakang seperti ke kerusi, lutut selari jari kaki.", zh: "双脚与肩同宽，像坐椅子一样向后坐，膝盖对准脚尖。" });
const PUSH = M("💪", "moderate", 5, "3 × 8", { en: "Knee or wall push-ups", ms: "Tekan tubi lutut atau dinding", zh: "跪姿或扶墙俯卧撑" }, { en: "Body in a straight line, lower slowly, push back up.", ms: "Badan lurus, turun perlahan, tolak semula.", zh: "身体保持一条直线，慢慢下落，再推起。" });
const BRIDGE = M("🍑", "easy", 4, "3 × 12", { en: "Glute bridge", ms: "Jambatan glut", zh: "臀桥" }, { en: "Lie on your back, push through heels, lift hips, squeeze, lower.", ms: "Baring, tolak melalui tumit, angkat pinggul, ketatkan, turunkan.", zh: "仰卧，用脚跟发力抬起臀部，收紧，再放下。" });
const PLANK = M("🧱", "moderate", 3, "3 × 20 s", { en: "Plank", ms: "Papan (plank)", zh: "平板支撑" }, { en: "Forearms down, body straight, don't let hips sag. Knees down is fine.", ms: "Lengan bawah di lantai, badan lurus, jangan biar pinggul jatuh. Boleh berlutut.", zh: "前臂撑地，身体挺直，别塌腰。膝盖着地也可以。" });
const STEPJACK = M("⭐", "moderate", 6, undefined, { en: "Step jacks (low-impact jumping jacks)", ms: "Lompat bintang tanpa lompat", zh: "低冲击开合步" }, { en: "Step one foot out while raising arms, alternate sides, keep it quiet.", ms: "Langkah sebelah kaki ke tepi sambil angkat tangan, selang-seli, tanpa bunyi.", zh: "一只脚向侧迈出同时举手，左右交替，不跳不吵。" });
const LUNGE = M("🚶‍♀️", "moderate", 5, "3 × 8 each", { en: "Reverse lunges", ms: "Terjah ke belakang", zh: "后撤弓步" }, { en: "Step back, lower the back knee gently, push up through the front heel.", ms: "Langkah ke belakang, turunkan lutut belakang perlahan, tolak melalui tumit depan.", zh: "向后撤一步，后膝慢慢下沉，前脚跟发力站起。" });
const STAIRS = M("🪜", "moderate", 8, undefined, { en: "Brisk walk or stairs", ms: "Jalan pantas atau naik tangga", zh: "快走或爬楼梯" }, { en: "A pace where you can talk but not sing. Hold the rail on stairs.", ms: "Rentak yang boleh bercakap tapi tak boleh menyanyi. Pegang pemegang tangga.", zh: "能说话但唱不了歌的速度。爬楼梯扶好扶手。" });
const TREAD = M("🏃", "moderate", 10, undefined, { en: "Incline walk on the treadmill", ms: "Jalan mendaki di treadmill", zh: "跑步机坡度快走" }, { en: "Incline 5–8%, a pace you can keep, don't hold the rails tightly.", ms: "Kecerunan 5–8%, rentak yang boleh dikekalkan, jangan genggam pemegang kuat.", zh: "坡度 5–8%，保持能持续的速度，不要紧抓扶手。" });
const BIKE = M("🚴", "moderate", 8, undefined, { en: "Stationary bike", ms: "Basikal statik", zh: "动感单车" }, { en: "Steady pedalling, light-to-medium resistance.", ms: "Kayuh stabil, rintangan ringan ke sederhana.", zh: "稳定蹬踏，轻到中等阻力。" });
const GOBLET = M("🏋️", "moderate", 6, "3 × 10", { en: "Dumbbell goblet squat", ms: "Cangkung goblet dumbel", zh: "哑铃高脚杯深蹲" }, { en: "Hold one light dumbbell at your chest, squat with a straight back.", ms: "Pegang satu dumbel ringan di dada, cangkung dengan belakang lurus.", zh: "胸前抱一个轻哑铃，背挺直下蹲。" });
const ROW = M("🚣", "moderate", 6, "3 × 10 each", { en: "One-arm dumbbell row", ms: "Dayung dumbel sebelah tangan", zh: "单臂哑铃划船" }, { en: "Hand and knee on a bench, pull the dumbbell to your hip, lower slowly.", ms: "Tangan dan lutut di bangku, tarik dumbel ke pinggul, turunkan perlahan.", zh: "一手一膝撑凳，把哑铃拉向髋部，再慢慢放下。" });
const PRESS = M("🙌", "moderate", 6, "3 × 10", { en: "Dumbbell chest press", ms: "Tekan dada dumbel", zh: "哑铃卧推" }, { en: "Lie on a bench, press light dumbbells up, lower to chest level.", ms: "Baring di bangku, tolak dumbel ringan ke atas, turunkan ke paras dada.", zh: "仰卧凳上，把轻哑铃推起，再放到胸口高度。" });

const PLANS: Record<GoalKey, Record<Place, Move[]>> = {
  lose_weight: { home: [STEPJACK, SQUAT, STAIRS, BRIDGE], gym: [TREAD, BIKE, GOBLET] },
  muscle: { home: [SQUAT, PUSH, LUNGE, PLANK], gym: [GOBLET, ROW, PRESS, PLANK] },
  healthier: { home: [STAIRS, SQUAT, PUSH, PLANK], gym: [BIKE, GOBLET, ROW] },
};
export const BACKUP_TITLE: T3 = { en: "Today's workout", ms: "Senaman hari ini", zh: "今天的运动" };

const toExercise = (m: Move, lang: Lang): Exercise => ({
  part: m.part, name: m.name[lang], emoji: m.emoji, how: m.how[lang], minutes: m.minutes, effort: m.effort, ...(m.reps ? { reps: m.reps } : {}),
});
const backupPart = (part: "warmup" | "cooldown", lang: Lang) => toExercise(part === "warmup" ? WARM : COOL, lang);

/** Our own workout, cut to the minutes picked. Used when ILMU fails, so the screen always has something. */
export function backupWorkout(goal: GoalKey, minutes: Minutes, place: Place, lang: Lang): Workout {
  const moves = [WARM, ...PLANS[goal][place], COOL].map((m) => toExercise(m, lang));
  // 10 minutes: keep the two shortest-to-explain main moves so each still gets ~3 minutes
  const trimmed = minutes === 10 ? [moves[0], ...moves.slice(1, -1).slice(0, 2), moves[moves.length - 1]] : moves;
  return { title: BACKUP_TITLE[lang], exercises: fitTo(trimmed, minutes), minutes, source: "mock" };
}

// ---------- the "done" log (this browser only) ----------

export type WorkoutLog = { id: string; date: string; name: string; minutes: number; kcal?: number };

export function cleanWorkoutLog(x: unknown): WorkoutLog[] {
  if (!Array.isArray(x)) return [];
  const out: WorkoutLog[] = [];
  for (const e of x) {
    if (typeof e !== "object" || e === null) continue;
    const o = e as Record<string, unknown>;
    if (typeof o.id !== "string" || typeof o.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) continue;
    const m = Number(o.minutes);
    if (!Number.isFinite(m) || m <= 0 || m > 300) continue;
    const k = Number(o.kcal);
    out.push({
      id: o.id.slice(0, 64),
      date: o.date,
      name: typeof o.name === "string" ? o.name.slice(0, 60) : "",
      minutes: Math.round(m),
      ...(Number.isFinite(k) && k >= 0 && k < 3000 ? { kcal: Math.round(k) } : {}),
    });
  }
  return out.slice(-MAX_LOG);
}

/** Minutes moved and kcal burned per date (kcal only from workouts that had a weight). */
export function movedOn(log: WorkoutLog[], date: string): { minutes: number; kcal: number; withKcal: number } {
  const es = log.filter((e) => e.date === date);
  return {
    minutes: es.reduce((s, e) => s + e.minutes, 0),
    kcal: es.reduce((s, e) => s + (e.kcal ?? 0), 0),
    withKcal: es.filter((e) => e.kcal !== undefined).length,
  };
}

// ---------- browser storage ----------
function load<T>(key: string, clean: (x: unknown) => T, fallback: T): T {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    return raw ? clean(JSON.parse(raw)) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
    signalSaved();
  } catch {
    // storage blocked: works for this visit only
  }
}
export const loadPrefs = () => load(PREFS_KEY, cleanPrefs, cleanPrefs(null));
export const savePrefs = (p: WorkoutPrefs) => save(PREFS_KEY, cleanPrefs(p));
export const loadWeight = () => load(BODY_KEY, (x) => cleanWeight((x as { kg?: unknown } | null)?.kg), null);
export const saveWeight = (kg: number | null) => save(BODY_KEY, kg === null ? null : { kg });
export const loadWorkoutLog = () => load(LOG_KEY, cleanWorkoutLog, [] as WorkoutLog[]);
export const saveWorkoutLog = (log: WorkoutLog[]) => save(LOG_KEY, log.slice(-MAX_LOG));
