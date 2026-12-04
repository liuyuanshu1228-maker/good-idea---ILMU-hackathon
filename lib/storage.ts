// Member 1 (Pantry): saves the pantry in the browser (localStorage).
// localStorage stays the working copy. P1: if the user signs in, components/sync/SyncAgent.tsx copies it to Supabase.
import { signalSaved } from "./syncSignal";

// TODO(day 1): when Member 4 adds lib/types.ts, delete this type and use:
//   import type { PantryItem } from "./types";
//   export type { PantryItem };
export type PantryItem = {
  id: string; // crypto.randomUUID()
  name: string; // "spinach"
  qty: string; // free text: "1 bunch", "3"
  addedOn: string; // "2026-12-04"
  expiresOn: string | null; // "2026-12-06", or null if unknown
};

export const PANTRY_KEY = "lettuce.pantry";

// True only in the browser. Next.js also runs components on the server,
// where `window` and `localStorage` do not exist.
function inBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function isPantryItem(x: unknown): x is PantryItem {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.id === "string" &&
    typeof o.name === "string" &&
    typeof o.qty === "string" &&
    typeof o.addedOn === "string" &&
    (o.expiresOn === null || typeof o.expiresOn === "string")
  );
}

/** Read the pantry. Never throws: returns [] if nothing is saved or the data is broken. */
export function loadPantry(): PantryItem[] {
  if (!inBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(PANTRY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isPantryItem) : [];
  } catch {
    return [];
  }
}

/**
 * Save the whole pantry. Returns false if the browser refused (private mode, storage full).
 * `quiet`: used by cloud sync when it writes what it just downloaded, so it isn't uploaded straight back.
 */
export function savePantry(items: PantryItem[], quiet = false): boolean {
  if (!inBrowser()) return false;
  try {
    const next = JSON.stringify(items);
    const same = window.localStorage.getItem(PANTRY_KEY) === next;
    window.localStorage.setItem(PANTRY_KEY, next);
    if (!quiet && !same) signalSaved();
    return true;
  } catch {
    return false;
  }
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
