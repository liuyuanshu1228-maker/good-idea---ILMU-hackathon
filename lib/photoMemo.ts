// P4: the same meal photo should give the same answer. Even at temperature 0 an AI can vary a little, so the browser
// remembers the last answers by a fingerprint (SHA-256) of the shrunk photo + language + note. Only the answer is kept,
// never the photo. Kept in this browser only (key `lettuce.photoMemo`, newest 20).
import type { SaidFood } from "./textLog";

export const MEMO_KEY = "lettuce.photoMemo";
export const MAX_MEMO = 20;
type Memo = { key: string; items: SaidFood[] }[];

export async function photoKey(image: string, lang: string, note: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${lang}\n${note.trim()}\n${image}`);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Pure, for tests: add or refresh one answer, newest last, at most MAX_MEMO. */
export function remember(memo: Memo, key: string, items: SaidFood[]): Memo {
  return [...memo.filter((m) => m.key !== key), { key, items }].slice(-MAX_MEMO);
}
export const recall = (memo: Memo, key: string): SaidFood[] | null => memo.find((m) => m.key === key)?.items ?? null;

const inBrowser = () => typeof window !== "undefined" && typeof window.localStorage !== "undefined";
export function loadMemo(): Memo {
  if (!inBrowser()) return [];
  try {
    const x = JSON.parse(window.localStorage.getItem(MEMO_KEY) ?? "[]");
    return Array.isArray(x) ? x.filter((m) => m && typeof m.key === "string" && Array.isArray(m.items)) : [];
  } catch {
    return [];
  }
}
export function saveMemo(memo: Memo): void {
  if (!inBrowser()) return;
  try {
    window.localStorage.setItem(MEMO_KEY, JSON.stringify(memo));
  } catch {
    // storage full: the photo still works, it just isn't remembered
  }
}
