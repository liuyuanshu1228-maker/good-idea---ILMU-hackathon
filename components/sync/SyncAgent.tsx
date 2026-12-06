"use client";
// P1 (Member 2): invisible. Mounted once in app/layout.tsx. Does nothing unless Supabase is set up.
// - signed in (or just came back from the email link) → sync
// - pantry or profile saved → upload a moment later
// - tab comes back to the front or the phone gets internet again → check the cloud for changes from another device
import { useEffect } from "react";
import { cloud, cloudEnabled, pushSoon, syncNow } from "@/lib/cloud";
import { SAVED_EVENT } from "@/lib/syncSignal";

export default function SyncAgent() {
  useEffect(() => {
    const sb = cloud();
    if (!cloudEnabled || !sb) return;
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      // Don't call Supabase inside this callback (it can deadlock); do it right after
      if (event === "INITIAL_SESSION" || event === "SIGNED_IN") setTimeout(() => void syncNow(session), 0);
      if (event === "SIGNED_OUT") setTimeout(() => void syncNow(null), 0); // session ended (here or expired): back to the login screen
    });
    const onSaved = () => pushSoon();
    const onBack = () => {
      if (document.visibilityState === "visible") void syncNow();
    };
    window.addEventListener(SAVED_EVENT, onSaved);
    window.addEventListener("online", onBack);
    document.addEventListener("visibilitychange", onBack);
    return () => {
      data.subscription.unsubscribe();
      window.removeEventListener(SAVED_EVENT, onSaved);
      window.removeEventListener("online", onBack);
      document.removeEventListener("visibilitychange", onBack);
    };
  }, []);
  return null;
}
