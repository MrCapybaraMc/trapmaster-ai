import { PUBLIC_DATA } from "@/lib/publicData";

// One copy of the public lists for all guests. A thousand people opening the site
// at once mean one question to the database, not a thousand.
const KEEP = 20000;
const kept = new Map<string, { at: number; body: string }>();
const asking = new Map<string, Promise<string>>();

async function ask(name: string) {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: "POST", headers: { apikey: key, "Content-Type": "application/json" }, body: "{}", cache: "no-store", signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error(String(response.status));
  const body = await response.text();
  kept.set(name, { at: Date.now(), body });
  return body;
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!PUBLIC_DATA.includes(name)) return Response.json(null, { status: 404 });
  // The countdown to the start compares clocks, so its copy is the shortest.
  const live = name === "tm_launch_state";
  const old = kept.get(name);
  let body = old && Date.now() - old.at < (live ? 3000 : KEEP) ? old.body : undefined;
  if (body === undefined) {
    let question = asking.get(name);
    if (!question) { question = ask(name).finally(() => asking.delete(name)); asking.set(name, question); }
    try { body = await question; } catch { body = old?.body; }
  }
  if (body === undefined) return Response.json(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  return new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": live ? "public, max-age=0, s-maxage=5" : "public, max-age=0, s-maxage=20, stale-while-revalidate=60" } });
}
