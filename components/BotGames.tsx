"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { createClient } from "../lib/supabase/client";
import { LampFace, Pixels } from "./LampLever";

// Three small games against the chat bot. Accounts play against the database, so
// a place in the rankings is a real one; guests play right here in the browser.
export type Game = "ttt" | "four" | "lamps";
export type Result = "win" | "lose" | "draw";
type Play = { db: ReturnType<typeof createClient>; ranked: boolean; tr: (text: string) => string; onEnd: (result: Result) => void; onError: (text: string) => void };

export const GAMES: [Game, string][] = [["ttt", "Kółko i krzyżyk"], ["four", "Cztery w rzędzie"], ["lamps", "Lampy redstone"]];
// What the bot says when somebody asks how a game works.
export const RULES: Record<Game, string> = {
  ttt: "Ty stawiasz krzyżyki, a bot kółka, na zmianę. Wygrywa ten, kto pierwszy ułoży trzy swoje znaki w jednej linii: poziomo, pionowo albo na skos. Wygrana daje 1, 2 albo 5 punktów, zależnie od poziomu.",
  four: "Kliknij kolumnę, a Twój czerwony blok spadnie na sam dół. Bot dokłada diamentowe. Wygrywa ten, kto pierwszy ułoży cztery swoje bloki w jednej linii: poziomo, pionowo albo na skos. Wygrana daje 1, 3 albo 6 punktów, zależnie od poziomu.",
  lamps: "Bot zapala lampy po kolei. Gdy skończy, kliknij je w tej samej kolejności. Co rundę dochodzi jedna lampa, a pierwsza pomyłka kończy grę. W rankingu liczy się Twoja najdłuższa runda.",
};

// The end of every game looks the same.
const WORDS = { win: "Wygrana!", lose: "Przegrana", draw: "Remis" };
function Verdict({ result, tr, onAgain }: { result: Result; tr: Play["tr"]; onAgain: () => void }) {
  return <div className="tm-result" data-result={result} role="status"><strong>{tr(WORDS[result])}</strong><button type="button" className="tm-btn" onClick={onAgain}>{tr("Nowa gra")}</button></div>;
}
function Levels({ points, level, locked, tr, onPick }: { points: readonly number[]; level: number; locked: boolean; tr: Play["tr"]; onPick: (level: number) => void }) {
  return <div className="flex flex-wrap gap-1">{LEVELS.map((name, i) => <button key={name} type="button" className="tm-chip !text-[11px]" aria-pressed={level === i} disabled={locked} onClick={() => onPick(i)}>{tr(name)} <span className="tm-num">+{points[i]}</span></button>)}</div>;
}

// Tic tac toe -------------------------------------------------------------------
const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const lineOf = (board: string[]) => LINES.find(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c]);
const free = (board: string[]) => board.flatMap((v, i) => (v ? [] : [i]));
const LEVELS = ["Łatwy", "Średni", "Trudny"] as const;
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
      <Levels points={[1, 2, 5]} level={level} locked={busy || (!empty && !over)} tr={tr} onPick={(i) => void start(i)} />
      <div className="tm-ttt" data-over={over || undefined}>
        {board.map((cell, i) => (
          <button key={i} type="button" aria-label={`${i + 1} ${cell}`} disabled={busy || over || !!cell} data-hit={line?.includes(i) || undefined} onClick={() => void move(i)}>
            {cell ? <span className="tm-mark"><Pixels rows={cell === "X" ? X_MARK : O_MARK} ink={MARK_INK} /></span> : !over && <span className="tm-ghost-mark"><Pixels rows={X_MARK} ink={MARK_INK} /></span>}
          </button>
        ))}
      </div>
      <p className="text-xs opacity-80">{tr("Ty")} {tally[0]} · {tr("Remisy")} {tally[1]} · Bot {tally[2]}</p>
      {over && <Verdict result={line ? (board[line[0]] === "X" ? "win" : "lose") : "draw"} tr={tr} onAgain={() => void start()} />}
    </div>
  );
}

// Four in a row -------------------------------------------------------------------
// Blocks of redstone against blocks of diamond. They fall to the bottom like sand.
const COLS = 7, ROWS = 6, EMPTY = "-".repeat(COLS * ROWS);
const LINES4 = Array.from({ length: COLS * ROWS }, (_, c) => c).flatMap((c) => [1, COLS, COLS + 1, COLS - 1].flatMap((step) => {
  const x = c % COLS, fits = (step === 1 || c < COLS * 3) && (step === COLS || (step === COLS - 1 ? x >= 3 : x <= 3));
  return fits ? [[c, c + step, c + 2 * step, c + 3 * step]] : [];
}));
const drop = (board: string, col: number, side: string) => {
  for (let row = ROWS - 1; row >= 0; row--) { const at = row * COLS + col; if (board[at] === "-") return board.slice(0, at) + side + board.slice(at + 1); }
  return "";
};
// Lines that hold exactly this many blocks of one side and nothing else.
const linesWith = (board: string, side: string, need: number) => LINES4.filter((l) => l.filter((i) => board[i] === side).length === need && l.filter((i) => board[i] === "-").length === 4 - need);
const wins = (board: string, side: string) => !!board && linesWith(board, side, 4).length > 0;
const SLIP4 = [0.45, 0.12, 0];
const columns = Array.from({ length: COLS }, (_, i) => i);

function replyFour(board: string, level: number) {
  const sloppy = Math.random() < SLIP4[level];
  const scored = columns.flatMap((c) => {
    const next = drop(board, c, "O");
    if (!next) return [];
    if (sloppy) return [[Math.random(), next] as const];
    const opens = columns.filter((n) => wins(drop(next, n, "X"), "X")).length;
    const score = Math.random() + 3 - Math.abs(c - 3) + 5 * linesWith(next, "O", 3).length + linesWith(next, "O", 2).length - 4 * linesWith(next, "X", 3).length
      + (wins(next, "O") ? 100000 : 0) + (wins(drop(board, c, "X"), "X") ? 10000 : 0) - 1000 * opens;
    return [[score, next] as const];
  });
  return scored.sort((a, b) => b[0] - a[0])[0]?.[1] ?? board;
}

const RED_BLOCK = ["pppppppd", "pRRrRRRd", "pRrRRrRd", "pRRRrRRd", "prRRRRrd", "pRRrRRRd", "pRrRRrRd", "dddddddd"];
const GEM_BLOCK = ["pppppppd", "pwRRRRRd", "pRRRRwRd", "pRRRwRRd", "pRRwRRrd", "pRwRRRrd", "pRRRRrrd", "dddddddd"];
const RED_INK = { p: "#ff8a70", R: "#d8301c", r: "#a81c0e", d: "#6d0f07" };
const GEM_INK = { p: "#c2fff6", w: "#e9fffb", R: "#4fe0d2", r: "#2fb9ae", d: "#13756e" };

function Four({ db, ranked, tr, onEnd, onError }: Play) {
  const [board, setBoard] = useState(EMPTY);
  const [level, setLevel] = useState(1);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [over, setOver] = useState<"" | Result>("");
  const [tally, setTally] = useState([0, 0, 0]);
  const line = over === "win" || over === "lose" ? linesWith(board, over === "win" ? "X" : "O", 4).flat() : [];

  function start(next = level) { setLevel(next); setBoard(EMPTY); setOver(""); setReady(false); }
  function settle(next: string, result: "" | Result) {
    setBoard(next);
    setBusy(false);
    if (!result) return;
    setOver(result);
    setTally(([w, d, l]) => [w + +(result === "win"), d + +(result === "draw"), l + +(result === "lose")]);
    onEnd(result);
  }
  async function move(col: number) {
    const next = drop(board, col, "X");
    if (busy || over || !next) return;
    setBusy(true);
    setBoard(next);
    if (!ranked) {
      if (wins(next, "X")) { settle(next, "win"); return; }
      // The reply waits until the player's block has landed.
      window.setTimeout(() => { const after = replyFour(next, level); settle(after, wins(after, "O") ? "lose" : after.includes("-") ? "" : "draw"); }, 480);
      return;
    }
    if (!ready) { const { error } = await db.rpc("tm_four_play", { p_col: null, p_level: level }); if (error) { setBusy(false); setBoard(board); onError(error.message); return; } setReady(true); }
    const { data, error } = await db.rpc("tm_four_play", { p_col: col });
    if (error || !data) { setBusy(false); setBoard(board); onError(error?.message ?? "?"); return; }
    const answer = data as { board: string; result: "" | Result };
    settle(answer.board, answer.result);
  }

  return (
    <div className="grid gap-2">
      <Levels points={[1, 3, 6]} level={level} locked={busy || (board !== EMPTY && !over)} tr={tr} onPick={start} />
      <div className="tm-four" data-over={over || undefined}>
        {columns.map((col) => (
          <button key={col} type="button" aria-label={`${tr("Kolumna")} ${col + 1}`} disabled={busy || !!over || board[col] !== "-"} onClick={() => void move(col)}>
            {Array.from({ length: ROWS }, (_, row) => { const at = row * COLS + col, cell = board[at]; return <span key={row} data-hit={line.includes(at) || undefined}>{cell !== "-" && <b style={{ "--fall": row + 1 } as CSSProperties}><Pixels rows={cell === "X" ? RED_BLOCK : GEM_BLOCK} ink={cell === "X" ? RED_INK : GEM_INK} /></b>}</span>; })}
          </button>
        ))}
      </div>
      <p className="text-xs opacity-80">{tr("Ty")} {tally[0]} · {tr("Remisy")} {tally[1]} · Bot {tally[2]}{!over && <> · {busy ? tr("Bot myśli…") : tr("Twój ruch")}</>}</p>
      {over && <Verdict result={over} tr={tr} onAgain={() => start()} />}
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
    const first = data as { seq: string; best?: number };
    setBest(Math.max(best, first.best ?? 0));
    show(first.seq);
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
      <div className="tm-lamps" data-busy={showing || busy || over || undefined}>
        {[0, 1, 2, 3].map((key) => <button key={key} type="button" data-quiet aria-label={`${tr("Lampa")} ${key + 1}`} data-lit={lit === key || undefined} onClick={() => void press(key)}><span style={{ filter: TINTS[key] }}><LampFace lit={lit === key} /></span></button>)}
      </div>
      <p className="text-xs opacity-80">{tr("Runda")} {round} · {tr("Rekord")} {best}{!over && <> · {showing ? tr("Patrz…") : tr("Twój ruch")}</>}</p>
      <div className="tm-steps" aria-hidden="true">{[...seq].map((_, i) => <i key={i} data-on={i < typed.length || undefined} />)}</div>
      {over && <button type="button" className="tm-btn justify-self-start" disabled={busy} onClick={() => void start()}>{seq ? tr("Nowa gra") : "Start"}</button>}
    </div>
  );
}

export default function BotGames({ game, ...play }: Play & { game: Game }) {
  return game === "ttt" ? <TicTacToe {...play} /> : game === "four" ? <Four {...play} /> : <Lamps {...play} />;
}
