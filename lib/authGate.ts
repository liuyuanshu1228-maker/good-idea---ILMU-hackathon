// Login required (6 Dec): what the app shows for a sync status. Plain function so it can be tested.
export type GateStatus = { state: "off" | "checking" | "signedOut" | "syncing" | "synced" | "error"; at: string | null };

/** off = no Supabase (local dev, no login); wait = loading; out = login screen; in = the app. */
export function gateFor(st: GateStatus): "off" | "wait" | "out" | "in" {
  if (st.state === "off") return "off";
  if (st.state === "checking") return "wait";
  if (st.state === "signedOut") return "out";
  // First sync after the page opened: wait, so the screens read this account's records, not an empty device
  if (st.state === "syncing" && st.at === null) return "wait";
  return "in"; // synced, later syncs, or offline (error): the account's own copy on this device
}
