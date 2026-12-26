// Zapadek ("zapadnia" is Polish for trapdoor): a small hooded trapper who sits
// under a trapdoor and lifts it to look out.
export type Mood = "idle" | "think" | "win" | "lose";

const INK: Record<string, string> = {
  h: "#3d4a2c", H: "#56683c", d: "#28311d", k: "#15110d", s: "#c98f66", S: "#a87049", b: "#5a3a22", w: "#e9e4da", n: "#8f8a80", r: "#c8321f",
};
// Hood with a cobweb caught on it, a shaded face, a short beard and a red scarf.
const HEAD = [
  "....dhhhhhd.....",
  "..dhHHHHHHhhd...",
  ".dhHHHHHhnhnhd..",
  ".hHHHHHHHnwnhd..",
  "dhHHdddddnhnhhd.",
  "dhHdkkkkkkkdhhd.",
  "hHdkSSSSSSSkdhd.",
  "hHdSssssssssdhd.",
  "hhdsssssssssdhd.",
  "hhdsssssssssdhd.",
  "dhdSsssSSssSdhd.",
  ".hhbsbbbbbsbhd..",
  ".dhhbbbbbbbhhd..",
  "..rrrrrrrrrrr...",
  ".rrrrrrrrrrrrr..",
  ".hHhhrrhhhhhhh..",
];
// Eyes sit in rows 8-9, the mouth in row 11.
const FACES: Record<Mood, [number, number, string][]> = {
  idle: [[5, 8, "w"], [6, 8, "k"], [9, 8, "w"], [10, 8, "k"], [7, 11, "k"], [8, 11, "k"]],
  think: [[5, 7, "k"], [6, 7, "w"], [9, 7, "k"], [10, 7, "w"], [8, 11, "k"]],
  win: [[4, 9, "k"], [5, 8, "k"], [6, 9, "k"], [8, 9, "k"], [9, 8, "k"], [10, 9, "k"], [6, 11, "w"], [7, 11, "w"], [8, 11, "w"]],
  lose: [[5, 9, "w"], [6, 9, "k"], [9, 9, "w"], [10, 9, "k"], [4, 7, "b"], [5, 7, "b"], [9, 7, "b"], [10, 7, "b"], [6, 12, "k"], [7, 11, "k"], [8, 12, "k"]],
};

export function Head({ mood = "idle", className = "" }: { mood?: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`tm-pixel ${className}`} aria-hidden="true">
      {HEAD.flatMap((row, y) => [...row].map((cell, x) => INK[cell] && <rect key={`${x}-${y}`} x={x} y={y} width="1.04" height="1.04" fill={INK[cell]} />))}
      <g className={mood === "idle" ? "tm-blink" : undefined}>{FACES[mood].map(([x, y, cell]) => <rect key={`${x}-${y}`} x={x} y={y} width="1.04" height="1.04" fill={INK[cell]} />)}</g>
    </svg>
  );
}

// The chat button: he peeks out while it is closed and climbs up when it opens.
export default function Zapadek({ mood, open }: { mood: Mood; open: boolean }) {
  return (
    <span className="tm-hatch" data-open={open}>
      <span className="tm-hatch-hole"><Head mood={mood} className="tm-hatch-head" /></span>
      <svg viewBox="0 0 16 6" className="tm-pixel tm-hatch-door" aria-hidden="true">
        <rect width="16" height="6" fill="#7a5530" /><rect width="16" height="1" fill="#a87a48" /><rect y="5" width="16" height="1" fill="#4c331b" />
        {[3, 7.5, 12].map((x) => <rect key={x} x={x} y="1" width="1" height="4" fill="#5d3f22" />)}
        <rect x="6.5" y="2" width="3" height="2" fill="#9a9a9a" /><rect x="7.2" y="2.6" width="1.6" height=".8" fill="#4a4a4a" />
      </svg>
    </span>
  );
}
