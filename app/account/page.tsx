"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";
import AccountStats, { type Stat } from "@/components/AccountStats";
import Gifts from "@/components/Gifts";
import TopBar from "@/components/TopBar";
import { bannerStyle } from "@/lib/banners";
import { wearPicture } from "@/lib/pictures";
import { createClient } from "@/lib/supabase/client";
import { ARMORS } from "@/lib/traps";

type Profile = { nickname: string; bio: string; minecraft_nick: string; accent: string; banner: string; favorite_armor: string; avatar_url: string | null; banner_url: string | null };
const EMPTY: Profile = { nickname: "", bio: "", minecraft_nick: "", accent: "red", banner: "dripstone", favorite_armor: "", avatar_url: null, banner_url: null };
const ACCENTS = [["red", "Czerwony"], ["crimson", "Karmazyn"], ["ember", "Lawa"], ["bone", "Kość"]] as const;
type Named = { id: string; title: string };
type Joined = { traps: Named | Named[] | null };
const titles = (rows: unknown) => ((rows ?? []) as Joined[]).flatMap((r) => (Array.isArray(r.traps) ? r.traps : r.traps ? [r.traps] : []));

export default function AccountPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [user, setUser] = useState<{ id: string; email?: string } | null | undefined>(undefined);
  const [profile, setProfile] = useState<Profile>(EMPTY);
  const [favorites, setFavorites] = useState<Named[]>([]);
  const [downloads, setDownloads] = useState<Named[]>([]);
  const [usesPuller, setUsesPuller] = useState(false);
  const [staff, setStaff] = useState(false);
  const [stats, setStats] = useState<Stat[]>([]);
  const [shared, setShared] = useState(false);
  const [message, setMessage] = useState("");
  const [erasing, setErasing] = useState(false);
  const [eraseNote, setEraseNote] = useState("");

  const load = useCallback(async () => {
    const { data: auth } = await db.auth.getUser();
    setUser(auth.user);
    if (!auth.user) return;
    const [{ data: row, error }, { data: favs }, { data: got }, { data: settings }, { data: isStaff }] = await Promise.all([
      db.from("profiles").select("nickname,bio,minecraft_nick,accent,banner,favorite_armor,avatar_url,banner_url").eq("user_id", auth.user.id).maybeSingle(),
      db.from("trap_favorites").select("traps(id,title)"),
      db.from("tm_download_events").select("traps(id,title)").eq("user_id", auth.user.id).order("downloaded_at", { ascending: false }).limit(20),
      db.from("tm_user_settings").select("uses_puller").eq("user_id", auth.user.id).maybeSingle(),
      db.rpc("tm_has_role", { p_roles: ["admin", "headadmin", "owner"] }),
    ]);
    void db.rpc("tm_account_stats", { p_nick: null }).then(({ data }) => { setStats((data as { stats?: Stat[] } | null)?.stats ?? []); setShared((data as { public?: boolean } | null)?.public === true); });
    if (error) setMessage("Nie udało się wczytać profilu: " + error.message);
    if (row) setProfile({ ...EMPTY, ...row, nickname: row.nickname ?? "", minecraft_nick: row.minecraft_nick ?? "" });
    setFavorites(titles(favs));
    setDownloads(titles(got));
    setUsesPuller(settings?.uses_puller ?? false);
    setStaff(isStaff === true);
  }, [db]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const set = (change: Partial<Profile>) => setProfile((p) => ({ ...p, ...change }));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    if (profile.nickname.includes("@")) { setMessage("Nick widzą wszyscy, więc nie wpisuj w nim adresu e-mail."); return; }
    const { error } = await db.from("profiles").update({
      nickname: profile.nickname.trim(), bio: profile.bio.trim(), minecraft_nick: profile.minecraft_nick.trim() || null,
      accent: profile.accent, banner: profile.banner, favorite_armor: profile.favorite_armor,
    }).eq("user_id", user.id);
    if (error) { setMessage(error.message); return; }
    localStorage.setItem("trapmasters-accent", profile.accent);
    document.documentElement.dataset.accent = profile.accent;
    setMessage("Zapisano.");
  }

  async function upload(event: ChangeEvent<HTMLInputElement>, kind: "avatar" | "banner") {
    const file = event.target.files?.[0];
    if (!file || !user) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 3 * 1024 * 1024) { setMessage("Wybierz PNG, JPG lub WEBP do 3 MB."); return; }
    try { const url = await wearPicture(db, user.id, kind, file); set(kind === "avatar" ? { avatar_url: url } : { banner_url: url }); } catch (error) { setMessage((error as Error).message); }
  }

  async function removeBanner() {
    const { error } = await db.from("profiles").update({ banner_url: null }).eq("user_id", user!.id);
    if (error) setMessage(error.message); else set({ banner_url: null });
  }
  async function share(next: boolean) {
    const { error } = await db.rpc("tm_my_prefs", { p_stats: next });
    if (error) setMessage(error.message); else setShared(next);
  }

  async function savePuller(next: boolean) {
    setUsesPuller(next);
    const { error } = await db.from("tm_user_settings").upsert({ user_id: user!.id, uses_puller: next }, { onConflict: "user_id" });
    setMessage(error ? error.message : "Zapisano.");
  }

  // The password is asked again, so that nobody deletes an account left open on a shared computer.
  async function erase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user?.email || erasing) return;
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    if (!window.confirm("Usunąć konto na zawsze? Tego nie da się cofnąć.")) return;
    setErasing(true);
    setEraseNote("");
    const { error: wrong } = await db.auth.signInWithPassword({ email: user.email, password });
    if (wrong) { setEraseNote(wrong.code === "invalid_credentials" ? "Złe hasło." : "Nie udało się sprawdzić hasła. Spróbuj ponownie."); setErasing(false); return; }
    const { error } = await db.rpc("tm_delete_my_account");
    if (error) { setEraseNote(error.message); setErasing(false); return; }
    for (const bucket of ["avatars", "open-media", "open-files"]) {
      const { data: files } = await db.storage.from(bucket).list(user.id, { limit: 1000 });
      if (files?.length) await db.storage.from(bucket).remove(files.map((file) => `${user.id}/${file.name}`));
    }
    await db.auth.signOut({ scope: "local" });
    window.location.assign("/");
  }

  const mc = /^[A-Za-z0-9_]{3,16}$/.test(profile.minecraft_nick) ? profile.minecraft_nick : null;

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <TopBar active="/account" />
        {user === undefined && <p>Ładowanie konta…</p>}
        {user === null && <div className="tm-panel p-8 text-center"><h1 className="text-3xl font-black">Moje konto</h1><a href="/login" className="tm-btn mt-5 inline-block">Zaloguj się / Załóż konto</a></div>}
        {user && <>
          <section className="tm-panel overflow-hidden">
            <div className="aspect-[4/1] max-h-56 w-full" style={bannerStyle(profile.banner, profile.banner_url)} />
            <div className="flex flex-wrap items-end gap-4 p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={profile.avatar_url ?? (mc ? `https://mc-heads.net/avatar/${mc}/96` : "/skins/zenek.png")} alt="" className="-mt-16 h-24 w-24 rounded-2xl border-4 border-red-600 bg-black object-cover" />
              <div><h1 className="text-3xl font-black">{profile.nickname || "Gracz"}</h1>{staff && <p data-noedit className="text-sm text-white/50">{user.email}</p>}</div>
              <p className="w-full whitespace-pre-wrap text-white/80">{profile.bio}</p>
              {profile.favorite_armor && <span className="tm-chip">Ulubiona zbroja: {profile.favorite_armor}</span>}
            </div>
          </section>

          {message && <p role="status" className="tm-panel mt-4 p-3">{message}</p>}

          <form onSubmit={save} className="tm-panel mt-6 grid gap-4 p-6 md:grid-cols-2">
            <h2 className="text-2xl font-black md:col-span-2">Personalizacja</h2>
            <label className="text-sm">Nick<input className="tm-input mt-1" required minLength={3} maxLength={32} value={profile.nickname} onChange={(e) => set({ nickname: e.target.value })} /></label>
            <label className="text-sm">Nick Minecraft<input className="tm-input mt-1" maxLength={16} pattern="[A-Za-z0-9_]{3,16}" value={profile.minecraft_nick} onChange={(e) => set({ minecraft_nick: e.target.value })} /></label>
            <label className="text-sm md:col-span-2">O mnie<textarea className="tm-input mt-1" rows={3} maxLength={500} value={profile.bio} onChange={(e) => set({ bio: e.target.value })} /></label>
            <label className="text-sm">Baner<select className="tm-input mt-1" value={profile.banner} onChange={(e) => set({ banner: e.target.value })}><option value="dripstone">Dripstone</option><option value="lava">Lawa</option><option value="obsidian">Obsydian</option></select></label>
            <label className="text-sm">Ulubiona zbroja<select className="tm-input mt-1" value={profile.favorite_armor} onChange={(e) => set({ favorite_armor: e.target.value })}><option value="">—</option>{ARMORS.map((a) => <option key={a}>{a}</option>)}</select></label>
            <div className="text-sm">Kolor nagłówków<div className="mt-2 flex flex-wrap gap-2">{ACCENTS.map(([key, label]) => <button key={key} type="button" className="tm-chip" aria-pressed={profile.accent === key} onClick={() => set({ accent: key })}>{label}</button>)}</div></div>
            <label className="text-sm">Avatar (PNG/JPG/WEBP do 3 MB)<input type="file" accept="image/png,image/jpeg,image/webp" className="mt-2 block w-full" onChange={(e) => void upload(e, "avatar")} /></label>
            <div className="text-sm"><label>Własny baner (PNG/JPG/WEBP do 3 MB)<input type="file" accept="image/png,image/jpeg,image/webp" className="mt-2 block w-full" onChange={(e) => void upload(e, "banner")} /></label>{profile.banner_url && <button type="button" className="mt-2 underline" onClick={() => void removeBanner()}>Usuń własny baner</button>}</div>
            <label className="flex items-center gap-2 text-sm md:col-span-2"><input type="checkbox" checked={usesPuller} onChange={(e) => void savePuller(e.target.checked)} /> Korzystam z Pullera (ukryj backupy dla graczy bez Pullera)</label>
            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button className="tm-btn">Zapisz profil</button>
              <button type="button" className="tm-ghost" onClick={() => void db.auth.signOut({ scope: "local" }).then(() => window.location.assign("/"))}>Wyloguj się</button>
            </div>
          </form>

          <section className="tm-panel mt-6 p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Moje statystyki</h2>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={shared} onChange={(e) => void share(e.target.checked)} /> <span>Pokaż moje statystyki wszystkim</span></label></div>
            <AccountStats stats={stats} />
            <p className="mt-3 text-xs text-white/60">Owner i HeadAdmin widzą statystyki zawsze, także gdy są prywatne.</p>
            <a href="/update-1/player" className="tm-ghost mt-3 inline-block text-sm">Zobacz profile innych</a>
          </section>

          <Gifts db={db} userId={user.id} onWorn={() => void load()} />

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {([["Ulubione trapy", favorites], ["Ostatnio pobierane", downloads]] as const).map(([label, list]) => (
              <section key={label} className="tm-panel p-5">
                <h2 className="mb-3 text-xl font-bold">{label}</h2>
                {list === favorites && !!list.length && <a href="/update-1?list=saved" className="tm-ghost mb-2 inline-block text-sm">Otwórz ulubione</a>}
                {list.map((t, i) => <p data-noedit key={`${t.id}-${i}`} className="border-b border-white/10 py-2">{t.title}</p>)}
                {!list.length && <p className="text-white/50">Jeszcze pusto.</p>}
              </section>
            ))}
          </div>

          <details className="tm-panel mt-6 p-5">
            <summary className="cursor-pointer font-bold">Usuń konto</summary>
            <p className="mt-3 text-sm text-white/70">Znikną Twój profil, polubienia, oceny, wpisy na forum i trapy z otwartej biblioteki. Tego nie da się cofnąć.</p>
            <form onSubmit={erase} className="mt-4 flex flex-wrap items-end gap-3">
              <label className="min-w-0 flex-1 text-sm">Twoje hasło<input className="tm-input mt-1" type="password" name="password" required autoComplete="current-password" /></label>
              <button className="tm-ghost" disabled={erasing}>{erasing ? "Usuwanie…" : "Usuń konto na zawsze"}</button>
            </form>
            {eraseNote && <p role="alert" className="mt-3 rounded-lg bg-red-600/25 p-3">{eraseNote}</p>}
          </details>
        </>}
      </div>
    </main>
  );
}
