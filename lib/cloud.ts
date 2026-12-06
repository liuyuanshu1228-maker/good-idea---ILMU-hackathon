"use client";
// P1 (Member 2): Supabase login (email + password, 6 Dec) + sync. Browser only.
// Each account has its own pantry, profile, meal log, plan, workouts and sleep times (one row per user, RLS-protected).
// Turned on by NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (see .env.example and README).
// Without them the app works exactly like P0: everything stays in this browser, no login button.
// With them, login is REQUIRED (components/auth/AuthGate.tsx): no screen opens until someone signs in.
// The anon key is MEANT to be public; Row Level Security in supabase/schema.sql keeps each user's row private.

import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { hasProfile, loadProfile, saveProfile } from "./profile";
import { loadPantry, savePantry } from "./storage";
import { authErrorCode, checkInput, type AuthResult } from "./authErrors";
import { PANTRY_KEY } from "./storage";
import { PROFILE_KEY } from "./profile";
import { cleanCloud, EXTRA_KEYS, mergeFirstSignIn, syncDirection, type CloudState, type Extras } from "./syncMerge";
import { DIRTY_KEY, REMOTE_EVENT } from "./syncSignal";

// Written out in full so Next.js puts the values into the browser bundle at build time
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
export const cloudEnabled = Boolean(URL && KEY);

const SYNCED_AT = "lettuce.sync.at"; // server time of our last successful upload or download
const LAST_USER = "lettuce.sync.user"; // who was signed in on this device last (kept after sign-out)

let client: SupabaseClient | null = null;
export function cloud(): SupabaseClient | null {
  if (!cloudEnabled || typeof window === "undefined") return null;
  client ??= createClient(URL!, KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" } });
  return client;
}

// ---------- status, for the account screen and the header ----------

export type SyncStatus = {
  state: "off" | "checking" | "signedOut" | "syncing" | "synced" | "error"; // checking = session not read yet
  email: string | null;
  at: string | null; // last successful sync
};
let status: SyncStatus = { state: cloudEnabled ? "checking" : "off", email: null, at: null };
const listeners = new Set<() => void>();
export const getStatus = () => status;
const SERVER_STATUS: SyncStatus = { state: cloudEnabled ? "checking" : "off", email: null, at: null };
export const getServerStatus = (): SyncStatus => SERVER_STATUS; // the server never knows who is signed in
export function subscribeStatus(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch };
  listeners.forEach((fn) => fn());
}

// ---------- small localStorage helpers ----------

const get = (k: string) => {
  try {
    return window.localStorage.getItem(k);
  } catch {
    return null;
  }
};
const set = (k: string, v: string | null) => {
  try {
    if (v === null) window.localStorage.removeItem(k);
    else window.localStorage.setItem(k, v);
  } catch {
    // storage blocked
  }
};

/** Every key that holds one person's records. */
const USER_KEYS = [PANTRY_KEY, PROFILE_KEY, ...EXTRA_KEYS];

/** Take every record off this device (not the language). */
function clearDevice() {
  for (const k of USER_KEYS) set(k, null);
}

function loadExtras(): Extras {
  const out: Extras = {};
  for (const k of EXTRA_KEYS) {
    const v = get(k);
    if (v !== null) out[k] = v;
  }
  return out;
}

/** Write the account's extras into this browser. Returns true if anything changed (then open screens must reload). */
function applyExtras(extras: Extras): boolean {
  let changed = false;
  for (const k of EXTRA_KEYS) {
    const v = extras[k] ?? null;
    if (get(k) !== v) {
      set(k, v);
      changed = true;
    }
  }
  return changed;
}

// ---------- the sync itself ----------

async function fetchCloud(sb: SupabaseClient, userId: string): Promise<CloudState | null> {
  const { data, error } = await sb.from("user_state").select("pantry, profile, extras, updated_at").eq("user_id", userId).maybeSingle();
  if (error) throw error;
  return cleanCloud(data);
}

async function push(sb: SupabaseClient, userId: string, state?: Pick<CloudState, "pantry" | "profile" | "extras">) {
  const row = state
    ? { user_id: userId, pantry: state.pantry, profile: state.profile, extras: state.extras }
    : { user_id: userId, pantry: loadPantry(), profile: hasProfile() ? loadProfile() : null, extras: loadExtras() };
  set(DIRTY_KEY, null); // edits made while uploading set it again
  const { data, error } = await sb.from("user_state").upsert(row).select("updated_at").single();
  if (error) {
    set(DIRTY_KEY, "1");
    throw error;
  }
  set(SYNCED_AT, (data as { updated_at: string }).updated_at);
}

function applyLocally(state: Pick<CloudState, "pantry" | "profile" | "extras">, updatedAt: string | null) {
  savePantry(state.pantry, true);
  if (state.profile) saveProfile(state.profile, true);
  else set(PROFILE_KEY, null); // never keep a profile the account doesn't have
  const extrasChanged = applyExtras(state.extras);
  if (updatedAt) set(SYNCED_AT, updatedAt);
  window.dispatchEvent(new Event(REMOTE_EVENT)); // pantry and profile screens reload themselves
  // The other screens read their data once when they open: reload the page so they show this account's data.
  if (extrasChanged) window.location.reload();
}

let running: Promise<void> | null = null;

/** Bring this device and the cloud in line. Safe to call often; calls never overlap. */
export function syncNow(session?: Session | null): Promise<void> {
  if (running) return running;
  running = (async () => {
    const sb = cloud();
    if (!sb) return;
    const s = session ?? (await sb.auth.getSession()).data.session;
    if (!s) {
      setStatus({ state: "signedOut", email: null });
      return;
    }
    setStatus({ state: "syncing", email: s.user.email ?? null });
    try {
      const userId = s.user.id;
      const remote = await fetchCloud(sb, userId);
      const lastUser = get(LAST_USER);
      if (lastUser !== userId) {
        // First sign-in of this account on this device. Login is required (6 Dec), so anything already on the
        // device was never this account's: take ONLY the account's own records, never merge the device's in.
        const own = mergeFirstSignIn({ pantry: [], profile: null, extras: {} }, remote, false);
        clearDevice();
        set(DIRTY_KEY, null);
        set(SYNCED_AT, remote?.updatedAt ?? null);
        set(LAST_USER, userId);
        if (!remote) await push(sb, userId, own); // brand-new account: create its row
        applyLocally(own, null);
      } else {
        const dir = syncDirection(get(DIRTY_KEY) === "1", get(SYNCED_AT), remote);
        if (dir === "push") await push(sb, userId);
        if (dir === "pull" && remote) applyLocally(remote, remote.updatedAt);
      }
      setStatus({ state: "synced", at: new Date().toISOString() });
    } catch (e) {
      console.error("[sync]", e);
      setStatus({ state: "error" });
    }
  })().finally(() => {
    running = null;
    // Edited again while we were uploading: go once more (but don't hammer the server after an error)
    if (get(DIRTY_KEY) === "1" && status.state === "synced") pushSoon();
  });
  return running;
}

/** Upload soon after a change (several quick taps → one upload). */
let timer: ReturnType<typeof setTimeout> | null = null;
export function pushSoon() {
  if (!cloudEnabled) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void syncNow(), 1500);
}

export async function sendLoginLink(email: string): Promise<"sent" | "error"> {
  const sb = cloud();
  if (!sb) return "error";
  const { error } = await sb.auth.signInWithOtp({
    email: email.trim(),
    options: { emailRedirectTo: `${window.location.origin}/account` },
  });
  if (error) console.error("[sync] login link:", error.message);
  return error ? "error" : "sent";
}

/** Make a new account. With "Confirm email" off in Supabase the user is signed in at once. */
export async function signUp(email: string, password: string): Promise<AuthResult> {
  const bad = checkInput(email, password);
  if (bad) return bad;
  const sb = cloud();
  if (!sb) return "error";
  const { data, error } = await sb.auth.signUp({
    email: email.trim(),
    password,
    options: { emailRedirectTo: `${window.location.origin}/account` },
  });
  if (error) return authErrorCode(error);
  // Supabase hides "already registered" when confirmation is on: it answers with a user that has no identities
  if (data.user && (data.user.identities?.length ?? 0) === 0) return "taken";
  return data.session ? "ok" : "checkEmail";
}

export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "badEmail";
  if (!password) return "wrongPassword";
  const sb = cloud();
  if (!sb) return "error";
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
  return authErrorCode(error);
}


/**
 * Sign out. Several people can share one phone, so after the last edits are safely uploaded this account's data
 * is taken off the device (it is in the cloud, and comes back on the next sign-in). If the upload fails we keep
 * everything here and stay signed in: losing data is worse than a short wait.
 */
export async function signOut(): Promise<"ok" | "notSaved"> {
  const sb = cloud();
  if (!sb) return "ok";
  await syncNow().catch(() => {});
  if (status.state === "error" || get(DIRTY_KEY) === "1") return "notSaved";
  await sb.auth.signOut();
  clearDevice();
  for (const k of [SYNCED_AT, LAST_USER, DIRTY_KEY]) set(k, null);
  setStatus({ state: "signedOut", email: null, at: null });
  window.location.reload(); // back to the login screen, nothing of this account left on the device
  return "ok";
}
