"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "../lib/supabase/client";

// Counts page views (random id per browser tab, no personal data) and, for
// signed-in accounts, the minutes with the page really on screen.
export default function Tracker() {
  const path = usePathname() ?? "/";

  // The page for "no internet". Not in the preview, where files change all the time.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") void navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);

  useEffect(() => {
    let id = sessionStorage.getItem("trapmasters-session");
    if (!id) { id = crypto.randomUUID(); sessionStorage.setItem("trapmasters-session", id); }
    void createClient().rpc("tm_track_view", { p_session: id, p_path: path }).then(() => {});
  }, [path]);

  useEffect(() => {
    const db = createClient();
    let seconds = 0;
    const timer = window.setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      seconds += 15;
      if (seconds < 60) return;
      seconds = 0;
      const { data } = await db.auth.getSession();
      if (data.session) await db.rpc("tm_log_active_time", { p_seconds: 60, p_page_path: path });
    }, 15000);
    return () => window.clearInterval(timer);
  }, [path]);

  return null;
}
