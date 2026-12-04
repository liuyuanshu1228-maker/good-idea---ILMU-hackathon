// P1: a tiny "something was saved" signal. lib/storage.ts and lib/profile.ts call it after every save;
// components/sync/SyncAgent.tsx listens and uploads to Supabase (only if sync is set up and the user is signed in).
// No imports here on purpose, so storage.ts can use it without a circular import.

export const SAVED_EVENT = "lettuce:saved"; // local data changed → upload soon
export const REMOTE_EVENT = "lettuce:remote"; // data came down from the cloud → screens reload
export const DIRTY_KEY = "lettuce.sync.dirty"; // "1" = changed on this device since the last upload

export function signalSaved(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DIRTY_KEY, "1");
  } catch {
    // storage blocked: nothing to sync anyway
  }
  window.dispatchEvent(new Event(SAVED_EVENT));
}
