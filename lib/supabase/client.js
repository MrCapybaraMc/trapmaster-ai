import { createBrowserClient } from "@supabase/ssr";
import { PUBLIC_DATA } from "../publicData";

const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const OFFLINE = "Brak połączenia. Sprawdź internet i spróbuj ponownie.";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Every request to the database goes through here, so that a weak connection or
// a crowd of visitors is handled in one place.
async function reach(input, init = {}) {
  const url = typeof input === "string" ? input : input.url ?? String(input);
  const method = (init.method ?? "GET").toUpperCase();
  const name = url.split("/rest/v1/rpc/")[1]?.split("?")[0];

  // Guests all see the same lists, so they get a copy kept for a few seconds
  // instead of asking the database one by one.
  if (typeof window !== "undefined" && name && PUBLIC_DATA.includes(name)) {
    const token = new Headers(init.headers).get("Authorization") ?? "";
    if (!token || token === `Bearer ${KEY}`) {
      try {
        const copy = await fetch(`/data/${name}`, { signal: AbortSignal.timeout?.(8000) });
        if (copy.ok) return copy;
      } catch { /* the database itself answers below */ }
    }
  }

  const files = url.includes("/storage/v1/");
  for (let tries = 0; ; tries++) {
    try {
      // A large file on a slow connection may take long; everything else may not.
      return await fetch(input, { ...init, signal: init.signal ?? (files ? undefined : AbortSignal.timeout?.(20000)) });
    } catch (error) {
      if (init.signal?.aborted) throw error;
      // Only reading is repeated: writing twice could add something twice.
      if (method === "GET" && tries === 0 && error?.name !== "TimeoutError") { await wait(800); continue; }
      // Signing in has its own handling of a lost connection.
      if (url.includes("/auth/v1/")) throw error;
      return new Response(JSON.stringify({ code: "offline", error: "offline", statusCode: "503", message: OFFLINE }), { status: 503, headers: { "Content-Type": "application/json" } });
    }
  }
}

export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL, KEY, { global: { fetch: reach } });
}
