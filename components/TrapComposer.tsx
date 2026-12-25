"use client";

import { FormEvent, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { ARMORS, FIT_KEYS, SERVERS, TRAP_TYPES, type Fit, type Trap, type Variant } from "../lib/traps";

export type CreatorOption = { user_id: string; name: string };

const FIT_LABELS: [Fit, string][] = [["any", "obojętnie"], ["yes", "tak"], ["no", "nie"]];
const emptyVariant: Variant = { armor: [], puller: "any", totems: "any", feather: "any", text: "" };

function Chips({ options, value, onToggle }: { options: readonly string[]; value: string[]; onToggle: (next: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <button key={option} type="button" className="tm-chip" aria-pressed={value.includes(option)}
          onClick={() => onToggle(value.includes(option) ? value.filter((v) => v !== option) : [...value, option])}>
          {option}
        </button>
      ))}
    </div>
  );
}

function FitPicker({ label, value, onPick }: { label: string; value: Fit; onPick: (next: Fit) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="w-32 text-white/60">{label}</span>
      {FIT_LABELS.map(([key, text]) => (
        <button key={key} type="button" className="tm-chip" aria-pressed={value === key} onClick={() => onPick(key)}>{text}</button>
      ))}
    </div>
  );
}

export default function TrapComposer({ db, userId, creators, staff, editing, onDone, onCancel }: {
  db: ReturnType<typeof createClient>;
  userId: string;
  creators: CreatorOption[];
  staff: boolean;
  editing: Trap | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(editing?.title ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [instructions, setInstructions] = useState(editing?.instructions ?? "");
  const [videoUrl, setVideoUrl] = useState(editing?.video_url ?? "");
  const [extraVideoUrl, setExtraVideoUrl] = useState(editing?.extra_video_url ?? "");
  const [video, setVideo] = useState<File | null>(null);
  const [schematic, setSchematic] = useState<File | null>(null);
  const [armor, setArmor] = useState<string[]>(editing?.armor_types ?? []);
  const [fits, setFits] = useState({ puller: editing?.puller_fit ?? "any", totems: editing?.totems_fit ?? "any", feather: editing?.feather_fit ?? "any" } as Record<"puller" | "totems" | "feather", Fit>);
  const [servers, setServers] = useState<string[]>(editing?.servers ?? []);
  const [type, setType] = useState(editing?.trap_type ?? "standard");
  const [collection, setCollection] = useState<Trap["collection"]>(editing?.collection ?? "traps");
  const [authorId, setAuthorId] = useState(editing?.author_user_id ?? "");
  const [authorName, setAuthorName] = useState(editing?.author_name ?? "");
  const [dynamic, setDynamic] = useState(editing?.dynamic_description ?? false);
  const [variants, setVariants] = useState<Variant[]>(editing?.variants?.length ? editing.variants : [emptyVariant]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(bucket: string, file: File) {
    const name = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80);
    const target = `${userId}/${crypto.randomUUID()}-${name}`;
    const { error } = await db.storage.from(bucket).upload(target, file);
    if (error) throw new Error(error.message);
    return target;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const author = creators.find((c) => c.user_id === authorId)?.name ?? authorName.trim();
    if (!author) { setMessage("Podaj autora albo wybierz Trap Creatora."); return; }
    if (video && video.size > 50 * 1024 * 1024) { setMessage("Nagranie może mieć maksymalnie 50 MB. Większe wrzuć na YouTube i wklej link."); return; }
    if (schematic && schematic.size > 5 * 1024 * 1024) { setMessage("Schemat może mieć maksymalnie 5 MB."); return; }
    if (!video && !videoUrl.trim()) { setMessage("Dodaj nagranie: plik albo link."); return; }
    setBusy(true); setMessage("");
    try {
      let recording = videoUrl.trim() || null;
      if (video) recording = db.storage.from("trap-videos").getPublicUrl(await upload("trap-videos", video)).data.publicUrl;
      const schematicPath = schematic ? await upload("trap-schematics", schematic) : editing?.schematic_path ?? null;
      const payload = {
        title: title.trim(), description: description.trim(), summary: description.trim().slice(0, 160),
        instructions: instructions.trim(), video_url: recording, extra_video_url: extraVideoUrl.trim() || null,
        schematic_path: schematicPath, armor_types: armor,
        puller_fit: fits.puller, totems_fit: fits.totems, feather_fit: fits.feather,
        puller: fits.puller === "yes", totems: fits.totems === "yes", feather_falling: fits.feather === "yes",
        servers, trap_type: type, collection, author_user_id: authorId || null, author_name: author,
        dynamic_description: dynamic, variants: dynamic ? variants.filter((v) => v.text.trim()) : [],
        updated_by: userId, published: true,
      };
      const { error } = editing
        ? await db.from("traps").update(payload).eq("id", editing.id)
        : await db.from("traps").insert({ ...payload, created_by: userId });
      if (error) throw new Error(error.message);
      onDone();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Nie udało się zapisać.");
    } finally {
      setBusy(false);
    }
  }

  const patch = (index: number, change: Partial<Variant>) => setVariants((list) => list.map((v, i) => (i === index ? { ...v, ...change } : v)));

  return (
    <form onSubmit={submit} className="tm-panel mb-8 grid gap-4 p-5">
      <h2 className="text-2xl font-black">{editing ? "Edytuj trap" : "Nowy trap"}</h2>
      <input className="tm-input" required minLength={3} maxLength={120} placeholder="Nazwa" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea className="tm-input" required rows={4} placeholder="Opis" value={description} onChange={(e) => setDescription(e.target.value)} />

      <div className="grid gap-3 rounded-xl border border-dashed border-red-400/40 p-4 md:grid-cols-2">
        <label className="text-sm">🎬 Nagranie (MP4/WebM, do 50 MB)
          <input type="file" accept="video/mp4,video/webm" className="mt-2 block w-full text-sm" onChange={(e) => setVideo(e.target.files?.[0] ?? null)} />
        </label>
        <label className="text-sm">…albo link (np. YouTube)
          <input type="url" className="tm-input mt-2" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
        </label>
        <label className="text-sm">📦 Schemat .litematic / .schem (opcjonalnie)
          <input type="file" accept=".litematic,.schem,.schematic" className="mt-2 block w-full text-sm" onChange={(e) => setSchematic(e.target.files?.[0] ?? null)} />
        </label>
        <label className="text-sm">Dodatkowy film (link, opcjonalnie)
          <input type="url" className="tm-input mt-2" value={extraVideoUrl} onChange={(e) => setExtraVideoUrl(e.target.value)} />
        </label>
      </div>

      <fieldset className="grid gap-3">
        <legend className="mb-2 font-bold">Do jakich filtrów pasuje?</legend>
        <Chips options={ARMORS} value={armor} onToggle={setArmor} />
        <p className="text-xs text-white/50">Brak zaznaczonej zbroi = pasuje do każdej.</p>
        {FIT_KEYS.map(([key, label]) => <FitPicker key={key} label={label} value={fits[key]} onPick={(v) => setFits({ ...fits, [key]: v })} />)}
        <Chips options={SERVERS} value={servers} onToggle={setServers} />
        <div className="grid gap-3 md:grid-cols-2">
          <select className="tm-input" value={type} onChange={(e) => setType(e.target.value)}>{TRAP_TYPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          <select className="tm-input" value={collection} onChange={(e) => setCollection(e.target.value as Trap["collection"])}>
            <option value="traps">Trapy</option><option value="library">Biblioteka</option>{staff && <option value="backup">Backup</option>}
          </select>
        </div>
      </fieldset>

      <label className="flex items-center gap-3 font-bold">
        <input type="checkbox" checked={dynamic} onChange={(e) => setDynamic(e.target.checked)} />
        Opis ma się zmieniać przy innych filtrach
      </label>
      {dynamic && (
        <div className="grid gap-3">
          {variants.map((variant, index) => (
            <div key={index} className="grid gap-2 rounded-xl border border-red-400/30 bg-black/30 p-4">
              <p className="text-sm font-bold">Gdy gracz wybierze:</p>
              <Chips options={ARMORS} value={variant.armor} onToggle={(next) => patch(index, { armor: next })} />
              {FIT_KEYS.map(([key, label]) => <FitPicker key={key} label={label} value={variant[key]} onPick={(v) => patch(index, { [key]: v })} />)}
              <textarea className="tm-input" rows={3} placeholder="…to pokaż ten tekst" value={variant.text} onChange={(e) => patch(index, { text: e.target.value })} />
              {variants.length > 1 && <button type="button" className="tm-ghost justify-self-start text-sm" onClick={() => setVariants(variants.filter((_, i) => i !== index))}>Usuń wariant</button>}
            </div>
          ))}
          <button type="button" className="tm-ghost justify-self-start" onClick={() => setVariants([...variants, emptyVariant])}>+ Kolejny wariant</button>
        </div>
      )}

      <textarea className="tm-input" rows={3} placeholder="Instrukcja budowy (opcjonalnie)" value={instructions} onChange={(e) => setInstructions(e.target.value)} />

      <div className="grid gap-3 md:grid-cols-2">
        <select className="tm-input" value={authorId} onChange={(e) => setAuthorId(e.target.value)}>
          <option value="">Autor spoza listy (wpisz obok)</option>
          {creators.map((c) => <option key={c.user_id} value={c.user_id}>{c.name}</option>)}
        </select>
        <input className="tm-input" maxLength={60} placeholder="Autor" disabled={Boolean(authorId)} value={authorId ? "" : authorName} onChange={(e) => setAuthorName(e.target.value)} />
      </div>

      {message && <p role="alert" className="rounded-lg bg-red-600/25 p-3">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="tm-btn" disabled={busy}>{busy ? "Wysyłanie…" : editing ? "Zapisz zmiany" : "Opublikuj"}</button>
        <button type="button" className="tm-ghost" onClick={onCancel}>Anuluj</button>
      </div>
    </form>
  );
}
