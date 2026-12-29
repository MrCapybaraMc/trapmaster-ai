"use client";

import { useEffect, useRef } from "react";
import type { createClient } from "../lib/supabase/client";

// Re-checks every 15 seconds, and on coming back to the tab, that the account is still signed in and still holds one
// of the given roles. This only keeps the screen honest: the real protection is
// row level security in the database, which checks every request.
export function useSessionGuard(
  db: ReturnType<typeof createClient>,
  roles: readonly string[],
  active: boolean,
  onDenied: (reason: "signed-out" | "no-role") => void,
) {
  const denied = useRef(onDenied);
  useEffect(() => { denied.current = onDenied; }, [onDenied]);
  const wanted = roles.join(",");

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let running = false;

    async function check() {
      // Never stack requests on a slow connection; skip hidden tabs.
      if (running || document.visibilityState === "hidden") return;
      running = true;
      try {
        const { data, error } = await db.auth.getUser();
        if (stopped) return;
        if (!data.user) {
          // A network failure is not a logout.
          if (!error || error.status === 401 || error.status === 403 || error.name === "AuthSessionMissingError") denied.current("signed-out");
          return;
        }
        const { data: allowed, error: roleError } = await db.rpc("tm_has_role", { p_roles: wanted.split(",") });
        if (!stopped && !roleError && allowed !== true) denied.current("no-role");
      } finally {
        running = false;
      }
    }

    const timer = window.setInterval(() => void check(), 15000);
    const onBack = () => void check();
    document.addEventListener("visibilitychange", onBack);
    return () => { stopped = true; window.clearInterval(timer); document.removeEventListener("visibilitychange", onBack); };
  }, [db, wanted, active]);
}
