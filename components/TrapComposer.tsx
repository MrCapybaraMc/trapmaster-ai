"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { skinHead } from "../lib/socials";
import type { Designer } from "./TrapDesigners";
import { ARMORS, FIT_KEYS, MAX_FILES, MAX_FILE_BYTES, SERVERS, TRAP_TYPES, WHERE, fileSize, type Attachment, type Fit, type Trap, type Variant } from "@/lib/traps";

export type CreatorOption = { user_id: string; name: string; mc?: string | null };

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

export default function TrapComposer({ db, userId, creators, designers, staff, editing, onDone, onCancel }: {
  db: ReturnType<typeof createClient>;
  userId: string;
  creators: CreatorOption[];
  designers: Designer[];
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
  const [kept, setKept] = useState<Attachment[]>(editing?.attachments ?? []);
  const [added, setAdded] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [armor, setArmor] = useState<string[]>(editing?.armor_types ?? []);
  const [fits, setFits] = useState({ puller: editing?.puller_fit ?? "any", totems: editing?.totems_fit ?? "any", feather: editing?.feather_fit ?? "any" } as Record<"puller" | "totems" | "feather", Fit>);
  const [where, setWhere] = useState<Record<string, string[]>>({ biomes: editing?.biomes ?? [], terrains: editing?.terrains ?? [], places: editing?.places ?? [] });
  const [servers, setServers] = useState<string[]>((editing?.servers ?? []).filter((s) => SERVERS.some((known) => known === s)));
  const [type, setType] = useState(editing?.trap_type ?? "standard");
  const [collection, setCollection] = useState<Trap["collection"]>(editing?.collection ?? "traps");
  const [authorId, setAuthorId] = useState(editing?.author_user_id ?? "");
  const [authorName, setAuthorName] = useState(editing?.author_name ?? "");
  const [designerId, setDesignerId] = useState(editing?.designer_id ?? "");
  const mine = !editing || editing.created_by === userId;
  const [signed, setSigned] = useState(editing ? editing.show_uploader === true : true);
  const [choosing, setChoosing] = useState(false);
  const [dynamic, setDynamic] = useState(editing?.dynamic_description ?? false);
  const [variants, setVariants] = useState<Variant[]>(editing?.variants?.length ? editing.variants : [emptyVariant]);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const editedId = editing?.id;
  useEffect(() => {
    if (editedId) void db.rpc("tm_get_trap_note", { p_trap: editedId }).then(({ data }) => setNote((data as string | null) ?? ""));
  }, [db, editedId]);

  // Files of a form that was never finished are of no use to anybody.
  const sent = useRef<[string, string][]>([]);
  async function upload(bucket: string, file: File) {
    const name = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80);
    const target = `${userId}/${crypto.randomUUID()}-${name}`;
    const { error } = await db.storage.from(bucket).upload(target, file);
    if (error) throw new Error(error.message);
    sent.current.push([bucket, target]);
    return target;
  }

  function addFiles(list: FileList | null) {
    // Copy now: the input is cleared right after this call.
    const next = [...added];
    for (const file of Array.from(list ?? [])) {
      if (file.size > MAX_FILE_BYTES) { setMessage(`${file.name}: maksymalnie ${fileSize(MAX_FILE_BYTES)} na plik.`); continue; }
      if (kept.length + next.length >= MAX_FILES) { setMessage(`Maksymalnie ${MAX_FILES} plików na trap.`); break; }
      next.push(file);
    }
    setAdded(next);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const author = creators.find((c) => c.user_id === authorId)?.name ?? authorName.trim();
    if (!author) { setMessage("Podaj autora albo wybierz Trap Creatora lub Trap Designera."); return; }
    if (video && video.size > 50 * 1024 * 1024) { setMessage("Nagranie może mieć maksymalnie 50 MB. Większe wrzuć na YouTube i wklej link."); return; }
    if (schematic && schematic.size > 5 * 1024 * 1024) { setMessage("Schemat może mieć maksymalnie 5 MB."); return; }
    if (!video && !videoUrl.trim()) { setMessage("Dodaj nagranie: plik albo link."); return; }
    setBusy(true); setMessage("");
    try {
      let recording = videoUrl.trim() || null;
      if (video) recording = db.storage.from("trap-videos").getPublicUrl(await upload("trap-videos", video)).data.publicUrl;
      const schematicPath = schematic ? await upload("trap-schematics", schematic) : editing?.schematic_path ?? null;
      const attachments = [...kept];
      for (const file of added) attachments.push({ path: await upload("trap-files", file), name: file.name.slice(0, 120), size: file.size });
      const payload = {
        attachments,
        title: title.trim(), description: description.trim(), summary: description.trim().slice(0, 160),
        instructions: instructions.trim(), video_url: recording, extra_video_url: extraVideoUrl.trim() || null,
        schematic_path: schematicPath, armor_types: armor,
        puller_fit: fits.puller, totems_fit: fits.totems, feather_fit: fits.feather,
        puller: fits.puller === "yes", totems: fits.totems === "yes", feather_falling: fits.feather === "yes",
        biomes: where.biomes, terrains: where.terrains, places: where.places,
        servers, trap_type: type, collection, author_user_id: authorId || null, author_name: author, designer_id: (!authorId && designerId) || null,
        ...(mine ? { show_uploader: signed } : {}),
        dynamic_description: dynamic, variants: dynamic ? variants.filter((v) => v.text.trim()) : [],
        updated_by: userId, published: true,
      };
      const id = editing?.id ?? crypto.randomUUID();
      const { error } = editing
        ? await db.from("traps").update(payload).eq("id", editing.id)
        : await db.from("traps").insert({ ...payload, id, created_by: userId });
      if (error) throw new Error(error.message);
      sent.current = [];
      const { error: noteError } = await db.rpc("tm_set_trap_note", { p_trap: id, p_note: note });
      // The trap itself is already saved, so sending the form again would double it.
      if (noteError) window.alert(`Trap zapisany, ale notka dla bota nie: ${noteError.message}`);
      onDone();
    } catch (error) {
      await Promise.all(sent.current.splice(0).map(([bucket, path]) => db.storage.from(bucket).remove([path])));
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
      <textarea className="tm-input" required rows={4} maxLength={5000} placeholder="Opis" value={description} onChange={(e) => setDescription(e.target.value)} />

      <div className="grid gap-3 rounded-xl border border-dashed border-red-400/40 p-4 md:grid-cols-2">
        <label className="text-sm">🎬 Nagranie (MP4/WebM, do 50 MB)
          <input type="file" accept="video/mp4,video/webm" className="mt-2 block w-full text-sm" onChange={(e) => setVideo(e.target.files?.[0] ?? null)} />
        </label>
        <label className="text-sm">…albo link (np. YouTube)
          <input type="url" className="tm-input mt-2" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} />
        </label>
        <label className="text-sm">Schemat .litematic / .schem (opcjonalnie)
          <input type="file" accept=".litematic,.schem,.schematic" className="mt-2 block w-full text-sm" onChange={(e) => setSchematic(e.target.files?.[0] ?? null)} />
        </label>
        <label className="text-sm">Dodatkowy film (link, opcjonalnie)
          <input type="url" className="tm-input mt-2" value={extraVideoUrl} onChange={(e) => setExtraVideoUrl(e.target.value)} />
        </label>
      </div>

      <div
        className={`rounded-xl border-2 border-dashed p-5 text-center transition ${dragging ? "border-red-400 bg-red-950/50" : "border-red-400/30 bg-black/30"}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
      >
        <p className="font-bold">Pliki do trapa</p>
        <p className="mt-1 text-xs text-white/50">Przeciągnij tutaj albo wybierz. Do {MAX_FILES} plików, każdy do {fileSize(MAX_FILE_BYTES)} (np. zip, schematy, zdjęcia, instrukcje).</p>
        <label className="tm-ghost mt-3 inline-block cursor-pointer">Wybierz pliki
          <input type="file" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        </label>
        <ul className="mt-3 grid gap-2 text-left text-sm">
          {kept.map((file) => (
            <li key={file.path} className="flex items-center justify-between gap-3 rounded-lg bg-black/40 px-3 py-2">
              <span className="min-w-0 truncate">{file.name} <span className="text-white/40">{fileSize(file.size)}</span></span>
              <button type="button" className="tm-ghost" onClick={() => setKept(kept.filter((f) => f.path !== file.path))}>Usuń</button>
            </li>
          ))}
          {added.map((file, index) => (
            <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-3 rounded-lg bg-red-950/40 px-3 py-2">
              <span className="min-w-0 truncate">{file.name} <span className="text-white/40">{fileSize(file.size)} · nowy</span></span>
              <button type="button" className="tm-ghost" onClick={() => setAdded(added.filter((_, i) => i !== index))}>Usuń</button>
            </li>
          ))}
        </ul>
      </div>

      <fieldset className="grid gap-3">
        <legend className="mb-2 font-bold">Do jakich filtrów pasuje?</legend>
        <Chips options={ARMORS} value={armor} onToggle={setArmor} />
        <p className="text-xs text-white/50">Brak zaznaczonej zbroi = pasuje do każdej.</p>
        {FIT_KEYS.map(([key, label]) => <FitPicker key={key} label={label} value={fits[key]} onPick={(v) => setFits({ ...fits, [key]: v })} />)}
        {WHERE.map(([, column, label, , options]) => (
          <div key={column}>
            <p className="mb-2 text-sm text-white/60">{label}</p>
            <div className="flex flex-wrap gap-2">
              {options.map(([value, text]) => (
                <button key={value} type="button" className="tm-chip" aria-pressed={where[column].includes(value)}
                  onClick={() => setWhere({ ...where, [column]: where[column].includes(value) ? where[column].filter((v) => v !== value) : [...where[column], value] })}>{text}</button>
              ))}
            </div>
          </div>
        ))}
        <p className="text-xs text-white/50">Nic nie zaznaczono = pasuje wszędzie.</p>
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
              <textarea className="tm-input" rows={3} maxLength={2000} placeholder="…to pokaż ten tekst" value={variant.text} onChange={(e) => patch(index, { text: e.target.value })} />
              {variants.length > 1 && <button type="button" className="tm-ghost justify-self-start text-sm" onClick={() => setVariants(variants.filter((_, i) => i !== index))}>Usuń wariant</button>}
            </div>
          ))}
          <button type="button" className="tm-ghost justify-self-start" onClick={() => setVariants([...variants, emptyVariant])}>+ Kolejny wariant</button>
        </div>
      )}

      <textarea className="tm-input" rows={3} maxLength={5000} placeholder="Instrukcja budowy (opcjonalnie)" value={instructions} onChange={(e) => setInstructions(e.target.value)} />

      <label className="grid gap-2 rounded-xl border border-dashed border-red-400/40 p-4">
        <span className="font-bold">🤖 Notka tylko dla bota (opcjonalnie)</span>
        <span className="text-xs text-white/60">Gracze jej nie zobaczą. Bot porówna ją z pytaniem gracza i wtedy pokaże ten trap z biblioteki. Wpisz np.: dobry na kopalnie, na chciwych graczy, tani, bez pullera. Czytać i zmieniać mogą ją tylko osoby, które mogą edytować trap.</span>
        <textarea className="tm-input" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>

      <div className="grid gap-3 md:grid-cols-2">
        <select className="tm-input" value={authorId} onChange={(e) => { setAuthorId(e.target.value); setChoosing(false); if (e.target.value) setDesignerId(""); }}>
          <option value="">Autor spoza listy (wpisz obok)</option>
          {creators.map((c) => <option key={c.user_id} value={c.user_id}>{c.name}</option>)}
        </select>
        <div className="flex gap-2">
          <input className="tm-input min-w-0 flex-1" maxLength={60} placeholder="Autor albo Trap Designer" disabled={Boolean(authorId)} value={authorId ? "" : authorName} onChange={(e) => { setAuthorName(e.target.value); setDesignerId(""); }} />
          <button type="button" className="tm-ghost shrink-0 !px-4" aria-expanded={choosing} aria-label="Wybierz Trap Designera" title="Wybierz Trap Designera" onClick={() => setChoosing(!choosing)}>{choosing ? "▲" : "▼"}</button>
        </div>
        {choosing && <div className="rounded-xl bg-black/40 p-3 md:col-span-2">
          <p className="mb-2 text-sm text-white/60">Wybierz Trap Designera, czyli osobę, której trap jest na stronie, choć nie robiła go dla nas.</p>
          <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto">
            {designers.map((d) => <button key={d.id} type="button" className="tm-chip !flex items-center gap-2" aria-pressed={designerId === d.id} onClick={() => { setAuthorId(""); setAuthorName(d.mc); setDesignerId(d.id); setChoosing(false); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={skinHead(d.mc, 48) ?? ""} alt="" className="h-6 w-6" /><span data-noedit>{d.mc}</span></button>)}
            {!designers.length && <p className="text-sm">Lista jest pusta. HeadAdmin albo Owner doda kogoś w zakładce Trap Designers.</p>}
          </div>
        </div>}
        {designerId && !authorId && <p className="text-sm text-white/60 md:col-span-2"><span>Trap Designer:</span> <strong data-noedit>{authorName}</strong></p>}
      </div>

      {mine && <label className="flex items-center gap-3">
        <input type="checkbox" checked={signed} onChange={(e) => setSigned(e.target.checked)} />
        <span><strong className="block">Pokaż wszystkim, że to ja dodaję ten trap</strong><span className="text-sm text-white/60">Pod autorem albo Trap Designerem pojawi się Twój nick.</span></span>
      </label>}

      {message && <p role="alert" className="rounded-lg bg-red-600/25 p-3">{message}</p>}
      <div className="flex flex-wrap gap-3">
        <button className="tm-btn" disabled={busy}>{busy ? "Wysyłanie…" : editing ? "Zapisz zmiany" : "Opublikuj"}</button>
        <button type="button" className="tm-ghost" onClick={onCancel}>Anuluj</button>
      </div>
    </form>
  );
}
