"use client";

import { useEffect, useRef, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { Pixels } from "./LampLever";
import { LampFace } from "./LampLever";

// Three small games against the chat bot. Accounts play against the database, so
// a place in the rankings is a real one; guests play right here in the browser.
export type Game = "ttt" | "mines" | "lamps";
export type Result = "win" | "lose" | "draw";
type Play = { db: ReturnType<typeof createClient>; ranked: boolean; tr: (text: string) => string; onEnd: (result: Result) => void; onError: (text: string) => void };

export const GAMES: [Game, string, string][] = [["ttt", "❌", "Kółko i krzyżyk"], ["mines", "🧨", "Pole TNT"], ["lamps", "💡", "Lampy redstone"]];

// Tic tac toe -------------------------------------------------------------------
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const lineOf = (board: string[]) => LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]);
const free = (board: string[]) => board.flatMap((v, i) => (v ? [] : [i]));
const LEVELS = [["Łatwy", 1], ["Średni", 2], ["Trudny", 5]] as const;
const SLIP = [0.6, 0.2, 0];

function reply(board: string[], level: number) {
  const open = free(board);
  const pick = (cells: number[]) => cells[Math.floor(Math.random() * cells.length)];
  if (Math.random() < SLIP[level]) return pick(open);
  for (const side of ["O", "X"]) for (const i of open) { const next = [...board]; next[i] = side; if (lineOf(next)) return i; }
  if (!board[4]) return 4;
  const corners = open.filter((i) => [0, 2, 6, 8].includes(i));
  return pick(level === 2 && corners.length ? corners : open);
}

const X_MARK = ["rr....rr", "rRr..rRr", ".rRrrRr.", "..rRRr..", "..rRRr..", ".rRrrRr.", "rRr..rRr", "rr....rr"];
const O_MARK = ["..eeee..", ".eEEEEe.", "eEl..EEe", "eE....Ee", "eE....Ee", "eEE..EEe", ".eEEEEe.", "..eeee.."];
const MARK_INK = { r: "#a3180d", R: "#ff5a41", e: "#0f5f59", E: "#2fc7b8", l: "#d3fff8" };

function TicTacToe({ db, ranked, tr, onEnd, onError }: Play) {
  const [board, setBoard] = useState<string[]>(Array(9).fill(""));
  const [level, setLevel] = useState(1);
  const [tally, setTally] = useState([0, 0, 0]);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const line = lineOf(board);
  const over = !!line || !free(board).length;
  const empty = free(board).length === 9;

  async function start(next = level) {
    setLevel(next);
    setBoard(Array(9).fill(""));
    setReady(false);
  }
  function finish(result: Result) {
    setTally(([w, d, l]) => [w + +(result === "win"), d + +(result === "draw"), l + +(result === "lose")]);
    onEnd(result);
  }
  async function move(index: number) {
    if (busy || over || board[index]) return;
    const next = [...board];
    next[index] = "X";
    setBoard(next);
    setBusy(true);
    if (ranked) {
      // The game begins in the database together with the first move.
      if (!ready) { const { error } = await db.rpc("tm_ttt_move", { p_cell: null, p_level: level }); if (error) { setBusy(false); setBoard(board); onError(error.message); return; } setReady(true); }
      const { data, error } = await db.rpc("tm_ttt_move", { p_cell: index + 1, p_level: level });
      setBusy(false);
      if (error || !data) { setBoard(board); onError(error?.message ?? "?"); return; }
      const answer = data as { board: string; result: "" | Result };
      setBoard([...answer.board].map((cell) => (cell === "-" ? "" : cell)));
      if (answer.result) finish(answer.result);
      return;
    }
    // A short pause, so it feels like somebody is thinking.
    window.setTimeout(() => {
      const spot = !lineOf(next) && free(next).length ? reply(next, level) : -1;
      const after = next.map((cell, i) => (i === spot ? "O" : cell));
      setBoard(after);
      setBusy(false);
      const won = lineOf(after);
      if (won || !free(after).length) finish(won ? (after[won[0]] === "X" ? "win" : "lose") : "draw");
    }, 320);
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-1">{LEVELS.map(([name, points], i) => <button key={name} type="button" className="tm-chip !text-[11px]" aria-pressed={level === i} disabled={busy || (!empty && !over)} onClick={() => void start(i)}>{tr(name)} <span className="tm-num">+{points}</span></button>)}</div>
      <div className="tm-ttt" data-over={over || undefined}>
        {board.map((cell, i) => (
          <button key={i} type="button" aria-label={`${i + 1} ${cell}`} disabled={busy || over || !!cell} data-hit={line?.includes(i) || undefined} onClick={() => void move(i)}>
            {cell && <span className="tm-mark"><Pixels rows={cell === "X" ? X_MARK : O_MARK} ink={MARK_INK} /></span>}
          </button>
        ))}
      </div>
      <p className="text-xs opacity-80">{tr("Ty")} {tally[0]} · {tr("Remisy")} {tally[1]} · Bot {tally[2]}</p>
      {over && <button type="button" className="tm-btn justify-self-start" onClick={() => void start()}>{tr("Nowa gra")}</button>}
    </div>
  );
}

// TNT field ----------------------------------------------------------------------
const SIDE = 6, BOMBS = 6, TILES = SIDE * SIDE;
const near = (a: number, b: number) => Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE)) <= 1 && Math.abs((a % SIDE) - (b % SIDE)) <= 1;
const all = Array.from({ length: TILES }, (_, i) => i);
const TNT = ["rRrrRrrR", "RrrRrrRr", "wwwwwwww", "wkkwkwkk", "wwkkwkkw", "wwwwwwww", "RrrRrrRr", "rRrrRrrR"];
const TNT_INK = { r: "#c62a18", R: "#e8513c", w: "#f1ece6", k: "#2a1b18" };
const FLAG = [".kr.....", ".krrr...", ".krrrrr.", ".krrr...", ".kr.....", ".k......", ".k......", "kkk....."];
const COUNT_COLORS = ["", "#7cc7ff", "#7fe38b", "#ff8a7a", "#c79bff", "#ffb35c", "#5fe3e0", "#fff", "#bbb"];

function Mines({ db, ranked, tr, onEnd, onError }: Play) {
  const [board, setBoard] = useState("#".repeat(TILES));
  const [flags, setFlags] = useState<number[]>([]);
  const [flagging, setFlagging] = useState(false);
  const [over, setOver] = useState<"" | Result>("");
  const [busy, setBusy] = useState(false);
  const mines = useRef<number[]>([]);
  const ready = useRef(false);

  function start() { setBoard("#".repeat(TILES)); setFlags([]); setOver(""); setFlagging(false); mines.current = []; ready.current = false; }
  const flag = (i: number) => { if (!over && board[i] === "#") setFlags(flags.includes(i) ? flags.filter((f) => f !== i) : [...flags, i]); };

  function local(cell: number): { board: string; result: "" | Result } {
    if (!mines.current.length) mines.current = all.filter((i) => !near(i, cell)).sort(() => Math.random() - 0.5).slice(0, BOMBS);
    const count = (i: number) => mines.current.filter((m) => near(m, i)).length;
    const opened = new Set(all.filter((i) => board[i] !== "#"));
    const lost = mines.current.includes(cell);
    const todo = lost ? [] : [cell];
    while (todo.length) { const at = todo.pop()!; if (opened.has(at)) continue; opened.add(at); if (!count(at)) todo.push(...all.filter((i) => near(i, at) && !opened.has(i))); }
    const result = lost ? "lose" : opened.size === TILES - BOMBS ? "win" : "";
    return { result, board: all.map((i) => (result && mines.current.includes(i) ? "*" : opened.has(i) ? String(count(i)) : "#")).join("") };
  }

  async function step(cell: number) {
    if (flagging) { flag(cell); return; }
    if (busy || over || board[cell] !== "#" || flags.includes(cell)) return;
    let answer: { board: string; result: "" | Result };
    if (ranked) {
      setBusy(true);
      if (!ready.current) { await db.rpc("tm_mines_play", { p_cell: null }); ready.current = true; }
      const { data, error } = await db.rpc("tm_mines_play", { p_cell: cell });
      setBusy(false);
      if (error || !data) { onError(error?.message ?? "?"); return; }
      answer = data as typeof answer;
    } else answer = local(cell);
    setBoard(answer.board);
    if (answer.result) { setOver(answer.result); onEnd(answer.result); }
  }

  return (
    <div className="grid gap-2">
      <p className="text-xs opacity-80">{tr("Odkryj wszystkie płytki bez TNT. Liczba mówi, ile TNT leży obok.")}</p>
      <div className="tm-mines" data-over={over || undefined}>
        {[...board].map((cell, i) => (
          <button key={i} type="button" data-cell={cell === "#" ? "closed" : cell === "*" ? "tnt" : "open"} aria-label={`${i + 1}: ${cell === "#" ? (flags.includes(i) ? "flag" : "?") : cell}`} onClick={() => void step(i)} onContextMenu={(e) => { e.preventDefault(); flag(i); }} style={{ color: COUNT_COLORS[Number(cell)] }}>
            {cell === "*" ? <Pixels rows={TNT} ink={TNT_INK} /> : cell === "#" ? flags.includes(i) && <Pixels rows={FLAG} ink={{ k: "#3a2413", r: "#ff5a41" }} /> : cell === "0" ? "" : cell}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="tm-chip" aria-pressed={flagging} disabled={!!over} onClick={() => setFlagging(!flagging)}>🚩 {tr("Flaga")}</button>
        <span className="text-xs opacity-80">TNT: {BOMBS - flags.length}</span>
        {over && <button type="button" className="tm-btn" onClick={start}>{tr("Nowa gra")}</button>}
      </div>
    </div>
  );
}

// Redstone lamps -----------------------------------------------------------------
const NOTES = [262, 330, 392, 523];
const grow = (text: string) => text + Math.floor(Math.random() * 4);
const TINTS = ["none", "hue-rotate(70deg)", "hue-rotate(150deg)", "hue-rotate(250deg)"];

function Lamps({ db, ranked, tr, onEnd, onError }: Play) {
  const [seq, setSeq] = useState("");
  const [typed, setTyped] = useState("");
  const [lit, setLit] = useState(-1);
  const [showing, setShowing] = useState(false);
  const [round, setRound] = useState(0);
  const [best, setBest] = useState(0);
  const [over, setOver] = useState(true);
  const [busy, setBusy] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const timers = useRef<number[]>([]);
  const later = (run: () => void, wait: number) => { timers.current.push(window.setTimeout(run, wait)); };
  useEffect(() => { const list = timers; return () => { list.current.forEach(clearTimeout); void audio.current?.close(); }; }, []);

  function note(key: number, bad = false) {
    const volume = Number(localStorage.getItem("trapmasters-volume") ?? 60) / 100;
    if (localStorage.getItem("trapmasters-sfx") === "off" || !volume) return;
    const context = (audio.current ??= new AudioContext());
    void context.resume();
    const [tone, gain] = [context.createOscillator(), context.createGain()];
    tone.type = bad ? "sawtooth" : "triangle";
    tone.frequency.value = bad ? 92 : NOTES[key];
    gain.gain.setValueAtTime(volume * 0.22, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.34);
    tone.connect(gain).connect(context.destination);
    tone.start();
    tone.stop(context.currentTime + 0.36);
  }

  function show(next: string) {
    const pace = Math.max(300, 620 - next.length * 25);
    setSeq(next); setTyped(""); setShowing(true);
    [...next].forEach((key, i) => { later(() => { setLit(Number(key)); note(Number(key)); }, 500 + i * pace); later(() => setLit(-1), 500 + i * pace + pace * 0.62); });
    later(() => setShowing(false), 500 + next.length * pace);
  }
  async function start() {
    setOver(false); setRound(0);
    if (!ranked) { show(grow(grow(grow("")))); return; }
    setBusy(true);
    const { data, error } = await db.rpc("tm_lamps_play", { p_answer: null });
    setBusy(false);
    if (error || !data) { setOver(true); onError(error?.message ?? "?"); return; }
    show((data as { seq: string }).seq);
  }
  function lose() { note(0, true); setOver(true); onEnd("lose"); }

  async function press(key: number) {
    if (over || showing || busy) return;
    const now = typed + key;
    setTyped(now);
    setLit(key); note(key); later(() => setLit(-1), 170);
    const wrong = !seq.startsWith(now);
    if (!wrong && now.length < seq.length) return;
    if (!ranked) {
      if (wrong) { lose(); return; }
      setRound(round + 1); setBest(Math.max(best, round + 1)); show(grow(seq));
      return;
    }
    setBusy(true);
    const { data, error } = await db.rpc("tm_lamps_play", { p_answer: now });
    setBusy(false);
    if (error || !data) { setOver(true); onError(error?.message ?? "?"); return; }
    const answer = data as { seq: string; round: number; result: string; best?: number };
    setRound(answer.round); setBest(Math.max(best, answer.round, answer.best ?? 0));
    if (answer.result) lose(); else show(answer.seq);
  }

  return (
    <div className="grid gap-2">
      <p className="text-xs opacity-80">{tr("Zapamiętaj kolejność lamp i powtórz ją. Co rundę dochodzi jedna.")}</p>
      <div className="tm-lamps" data-busy={showing || busy || over || undefined}>
        {[0, 1, 2, 3].map((key) => <button key={key} type="button" data-quiet aria-label={`${tr("Lampa")} ${key + 1}`} data-lit={lit === key || undefined} onClick={() => void press(key)}><span style={{ filter: TINTS[key] }}><LampFace lit={lit === key} /></span></button>)}
      </div>
      <p className="text-xs opacity-80">{tr("Runda")} {round} · {tr("Rekord")} {best}{!over && <> · {showing ? tr("Patrz…") : `${typed.length}/${seq.length}`}</>}</p>
      {over && <button type="button" className="tm-btn justify-self-start" disabled={busy} onClick={() => void start()}>{seq ? tr("Nowa gra") : "Start"}</button>}
    </div>
  );
}

export default function BotGames({ game, ...play }: Play & { game: Game }) {
  return game === "ttt" ? <TicTacToe {...play} /> : game === "mines" ? <Mines {...play} /> : <Lamps {...play} />;
}
