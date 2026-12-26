import { readFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { BUILTIN_SCHEMATICS } from "../../../lib/schematics";

export async function GET(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!token || !url || !key) return Response.json({ error: "Zaloguj się, aby pobierać schematy." }, { status: 401 });

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: "Zaloguj się, aby pobierać schematy." }, { status: 401 });

  // A banned account still has a valid session, so the database decides.
  const { data: allowed } = await supabase.rpc("has_trapmaster_access");
  if (allowed !== true) return Response.json({ error: "To konto nie ma dostępu." }, { status: 403 });

  // Only names from the fixed list are ever read from disk.
  const file = new URL(request.url).searchParams.get("file");
  const known = BUILTIN_SCHEMATICS.find((name) => name === file);
  if (!known) return Response.json({ error: "Nie ma takiego schematu." }, { status: 404 });

  // The staff can take a file off the library.
  const { data: hidden } = await supabase.from("tm_hidden_files").select("path").eq("path", known);
  if (hidden?.length) return Response.json({ error: "Ten schemat został usunięty." }, { status: 404 });

  const bytes = await readFile(path.join(process.cwd(), "private", "schematics", known));
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(known))}`,
      "Cache-Control": "private, no-store",
    },
  });
}
