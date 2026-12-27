// Looks a name up in Wikipedia for the bot studio. Only this one address is ever
// asked, and only the name leaves the site.
type Page = { index?: number; title?: string; extract?: string; fullurl?: string };

async function search(lang: "pl" | "en", name: string) {
  const query = new URLSearchParams({ action: "query", format: "json", generator: "search", gsrsearch: name, gsrlimit: "4", prop: "extracts|info", exintro: "1", explaintext: "1", exsentences: "3", exlimit: "4", inprop: "url" });
  const response = await fetch(`https://${lang}.wikipedia.org/w/api.php?${query}`, { headers: { "User-Agent": "TrapMasters-site/1.0" }, cache: "no-store", signal: AbortSignal.timeout(6000) });
  if (!response.ok) return [];
  const pages = Object.values(((await response.json()) as { query?: { pages?: Record<string, Page> } }).query?.pages ?? {});
  return pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).filter((page) => page.extract?.trim()).map((page) => ({ title: String(page.title), text: page.extract!.trim().slice(0, 500), url: String(page.fullurl ?? "") }));
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const name = (params.get("q") ?? "").replace(/[^\p{L}\p{N} .'-]/gu, " ").trim().slice(0, 60);
  if (name.length < 2) return Response.json([], { status: 400 });
  const first = params.get("lang") === "pl" ? "pl" : "en";
  try {
    const pages = (await Promise.all((first === "pl" ? ["pl", "en"] as const : ["en"] as const).map((lang) => search(lang, name)))).flat();
    // A page that carries the name in its title is most likely the right one.
    const named = (page: { title: string }) => (page.title.toLowerCase().includes(name.toLowerCase()) ? 0 : 1);
    const found = pages.sort((a, b) => named(a) - named(b)).slice(0, 5);
    return Response.json(found, { headers: { "Cache-Control": "public, s-maxage=86400" } });
  } catch { return Response.json([], { status: 502 }); }
}
