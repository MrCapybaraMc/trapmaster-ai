import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!baseUrl || !publishableKey) {
    return NextResponse.json({ error: "Tracking is not configured." }, { status: 503 });
  }

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/rest/v1/rpc/tm_resolve_tracked_link`, {
      method: "POST",
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${publishableKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ p_slug: slug }),
      cache: "no-store",
    });

    if (!response.ok) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    const destination: unknown = await response.json();
    // No such link is a real 404, not a jump to the home page.
    if (typeof destination !== "string") {
      return new Response('<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>404 — TrapMasters</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0a0506;color:#fff;font-family:system-ui;text-align:center"><main><h1>404 — wpadłeś w trapa</h1><p>Takiego linku nie ma.</p><a href="/" style="color:#fca5a5">Strona główna</a></main>', { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
    }

    const target = new URL(destination);
    if (!["http:", "https:"].includes(target.protocol)) {
      return NextResponse.redirect(new URL("/", request.url));
    }

    return NextResponse.redirect(target);
  } catch {
    return NextResponse.redirect(new URL("/", request.url));
  }
}
