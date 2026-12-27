"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { skinHead } from "../lib/socials";

export type Kind = "site" | "trap" | "creator";
export type Score = { avg: number; n: number; downloads?: number; likes?: number };
export type Scores = { site: Score; traps: Record<string, Score>; creators: Record<string, Score> };
type Review = { id: string; nick: string; mc: string | null; rating: number | null; body: string; created_at: string; mine: boolean };
type Db = ReturnType<typeof createClient>;

const NO_SCORES: Scores = { site: { avg: 0, n: 0 }, traps: {}, creators: {} };

export function useScores(db: Db): [Scores, () => Promise<void>] {
  const [scores, setScores] = useState(NO_SCORES);
  const load = useCallback(async () => {
    const { data } = await db.rpc("tm_score_summary");
    if (data) setScores(data as Scores);
  }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);
  return [scores, load];
}

const verdict = (avg: number) => (avg >= 8.5 ? ["Świetnie", "good"] : avg >= 7 ? ["Dobrze", "good"] : avg >= 5 ? ["Średnio", "mid"] : avg >= 3 ? ["Słabo", "bad"] : ["Źle", "bad"]);

function Stars({ value }: { value: number }) {
  return <span className="inline-flex" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <span key={i} className="tm-star" data-on={value >= i + 0.5} />)}</span>;
}

// Average, number of votes and a word saying if that is good or bad.
export function ScoreLine({ score }: { score?: Score }) {
  if (!score?.n) return <p className="flex flex-wrap items-center gap-2 text-sm text-white/60"><Stars value={0} /><span>Brak ocen</span></p>;
  const [word, tone] = verdict(score.avg);
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      <Stars value={score.avg} /><strong>{Number(score.avg).toFixed(1)}/10</strong><span className="tm-verdict" data-tone={tone}>{word}</span>
      <span className="text-white/60"><span>Liczba ocen:</span> <span>{score.n}</span></span>
    </p>
  );
}

// Everybody reads the reviews with nicks; accounts add one of their own.
export default function Reviews({ db, kind, target = null, signedIn, staff = false, own = false, onChange }: { db: Db; kind: Kind; target?: string | null; signedIn: boolean; staff?: boolean; own?: boolean; onChange?: () => void }) {
  const [list, setList] = useState<Review[] | null>(null);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await db.rpc("tm_reviews", { p_kind: kind, p_target: target });
    if (error) { setMessage(error.message); return; }
    const rows = (data ?? []) as Review[];
    setList(rows);
    const mine = rows.find((r) => r.mine);
    if (mine) { setRating(mine.rating ?? 0); setBody(mine.body); }
  }, [db, kind, target]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!rating) { setMessage("Wybierz od 1 do 10 gwiazdek."); return; }
    setBusy(true);
    const { error } = await db.rpc("tm_save_review", { p_kind: kind, p_target: target, p_rating: rating, p_body: body });
    setBusy(false);
    setMessage(error ? error.message : "Opinia zapisana.");
    if (!error) { await load(); onChange?.(); }
  }

  async function remove(review: Review) {
    if (!window.confirm("Usunąć tę opinię?")) return;
    const { error } = await db.rpc("tm_delete_review", { p_kind: kind, p_id: review.id });
    setMessage(error ? error.message : "Opinia usunięta.");
    if (!error) { if (review.mine) { setRating(0); setBody(""); } await load(); onChange?.(); }
  }

  return (
    <div className="grid gap-3 text-left text-sm">
      {signedIn && !own && (
        <form onSubmit={save} className="grid gap-3 rounded-xl bg-black/30 p-3">
          <div className="flex flex-wrap items-center gap-1 text-2xl" role="radiogroup" aria-label="Twoja ocena">
            {Array.from({ length: 10 }, (_, i) => (
              <button key={i} type="button" role="radio" aria-checked={rating === i + 1} aria-label={`${i + 1}/10`} className="p-0.5 leading-none" onClick={() => setRating(i + 1)}><span className="tm-star" data-on={rating > i} /></button>
            ))}
            <strong className="ml-2 text-base">{rating || "–"}/10</strong>
          </div>
          <textarea className="tm-input" rows={2} maxLength={2000} placeholder="Napisz opinię (opcjonalnie)" value={body} onChange={(e) => setBody(e.target.value)} />
          <button className="tm-btn justify-self-start" disabled={busy}>Zapisz opinię</button>
        </form>
      )}
      {!signedIn && <a href="/login" className="tm-ghost justify-self-start">Zaloguj się, aby ocenić</a>}
      {message && <p role="status" className="rounded-lg bg-black/30 p-2">{message}</p>}
      {list?.map((review) => {
        const face = skinHead(review.mc, 48);
        return (
          <article key={review.id} className="rounded-xl bg-black/30 p-3">
            <div className="flex flex-wrap items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {face && <img src={face} alt="" loading="lazy" className="h-7 w-7 [image-rendering:pixelated]" />}
              <strong data-noedit>{review.nick}</strong>
              {review.rating && <><Stars value={review.rating} /><span>{review.rating}/10</span></>}
              <time data-noedit className="ml-auto text-xs text-white/60">{new Date(review.created_at).toLocaleDateString()}</time>
              {(review.mine || staff) && <button type="button" className="tm-ghost !px-2 !py-1 text-xs" onClick={() => void remove(review)}>Usuń</button>}
            </div>
            {review.body && <p data-noedit className="mt-2 whitespace-pre-wrap break-words text-white/85">{review.body}</p>}
          </article>
        );
      })}
      {list && !list.length && <p className="text-white/60">Brak opinii.</p>}
    </div>
  );
}
