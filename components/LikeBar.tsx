"use client";

import { useState } from "react";

const HEART = [".##...##.", "####.####", "#########", "#########", ".#######.", "..#####..", "...###...", "....#...."];
const FLAG = ["#######", "#######", "#######", "#######", "#######", "#######", "###.###", "##...##"];

export function PixelIcon({ rows, className = "h-5 w-5" }: { rows: string[]; className?: string }) {
  const w = rows[0].length;
  const h = rows.length;
  const on = (x: number, y: number) => rows[y]?.[x] === "#";
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={`tm-pixel ${className}`} aria-hidden="true">
      {rows.flatMap((row, y) => [...row].map((cell, x) => {
        if (cell !== "#") return null;
        const edge = !on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1);
        return <rect key={`${x}-${y}`} x={x} y={y} width="1.03" height="1.03" className={edge ? "tm-rim" : "tm-core"} />;
      }))}
    </svg>
  );
}

// The heart and the bookmark under a trap. "Liked" and "saved" belong to the account.
export default function LikeBar({ liked, saved, likes, onLike, onSave }: { liked: boolean; saved: boolean; likes: number; onLike: () => void; onSave: () => void }) {
  const [beat, setBeat] = useState(0);
  return (
    <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      <button type="button" className="tm-like" aria-pressed={liked} aria-label="Polub" onClick={() => { if (!liked) setBeat(beat + 1); onLike(); }}>
        <span key={beat} className={beat ? "tm-beat" : ""}><PixelIcon rows={HEART} /></span><strong data-noedit className="tm-num">{likes}</strong>
      </button>
      <button type="button" className="tm-like tm-save" aria-pressed={saved} onClick={onSave}><PixelIcon rows={FLAG} className="h-5 w-4" /><span>{saved ? "Zapisane" : "Zapisz"}</span></button>
    </div>
  );
}

// The big heart after a double click on a trap.
export function BigHeart() {
  return <span className="tm-big-heart" aria-hidden="true"><PixelIcon rows={HEART} className="h-28 w-32" /></span>;
}
