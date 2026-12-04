// P1 (Member 2): the decisions behind cloud sync, as plain functions so they can be tested without Supabase.
// Rule of thumb: localStorage is the working copy; the cloud is the backup that other devices read.
import { addToPantry } from "./foods";
import { cleanProfile } from "./profile";
import type { PantryItem, Profile } from "./types";

export type CloudState = { pantry: PantryItem[]; profile: Profile | null; updatedAt: string };
export type LocalState = { pantry: PantryItem[]; profile: Profile | null }; // profile null = never set on this device

function isItem(x: unknown): x is PantryItem {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o.id === "string" && typeof o.name === "string" && typeof o.qty === "string" && typeof o.addedOn === "string" &&
    (o.expiresOn === null || typeof o.expiresOn === "string");
}

/** Never trust the database row either: someone could have edited it by hand. */
export function cleanCloud(row: unknown): CloudState | null {
  if (typeof row !== "object" || row === null) return null;
  const o = row as Record<string, unknown>;
  if (typeof o.updated_at !== "string") return null;
  return {
    pantry: Array.isArray(o.pantry) ? o.pantry.filter(isItem).slice(0, 300) : [],
    profile: o.profile && typeof o.profile === "object" ? cleanProfile(o.profile) : null,
    updatedAt: o.updated_at,
  };
}

/**
 * First sign-in on this device. Nothing is thrown away:
 * - pantry: everything in the cloud, plus local items the cloud doesn't have (same food + same date merges);
 * - profile: the cloud's if it has one (it was set up on purpose), otherwise this device's.
 * `sameUserAsBefore = false` means someone ELSE was signed in on this device last time:
 * then this device's data is theirs, so we take only the cloud copy.
 */
export function mergeFirstSignIn(local: LocalState, cloud: CloudState | null, sameUserAsBefore: boolean): LocalState {
  if (!sameUserAsBefore) return { pantry: cloud?.pantry ?? [], profile: cloud?.profile ?? null };
  if (!cloud) return local;
  const ids = new Set(cloud.pantry.map((p) => p.id));
  const pantry = local.pantry.filter((p) => !ids.has(p.id)).reduce(addToPantry, cloud.pantry);
  return { pantry, profile: cloud.profile ?? local.profile };
}

/**
 * Already signed in, app opened again (or tab came back to the front). Which way should data go?
 * - local changes not uploaded yet → push (the last device you touched wins)
 * - cloud is newer than our last sync → pull (you edited on your other phone)
 */
export function syncDirection(localDirty: boolean, lastSyncedAt: string | null, cloud: CloudState | null): "push" | "pull" | "none" {
  if (!cloud) return "push";
  if (localDirty) return "push";
  if (!lastSyncedAt || Date.parse(cloud.updatedAt) > Date.parse(lastSyncedAt)) return "pull";
  return "none";
}
