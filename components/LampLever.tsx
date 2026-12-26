import type { CSSProperties } from "react";

// A redstone lamp with a lever on its front, built from real 3D boxes in the
// game's proportions: a 6×8×3 cobblestone base and a 2×2×10 stick that points
// up when off and down when on. Lit = light mode.
const LAMP = ["kkkkkkkkkkkkkkkk", "kabbakaabbakaabk", "kbccbkbccckbbcck", "kbccbkbcckkbcckk", "kabbakkkkakkkkak", "kkkkkabbkabbakbk", "kabakbccbkbcbkak", "kbcbkbcckabccbkk", "kbckkabkkbccbkak", "kkkabkkkakabakbk", "kabkbcbkbkkkkabk", "kbcbkbakcbkabbck", "kbccbkkbccbkbcck", "kabbakabbbakabbk", "kkkkkkkkkkkkkkkk", "kkkkkkkkkkkkkkkk"];
const BASE = ["dllldd", "lmmgmd", "mgmmld", "lmdmgd", "mmlmmd", "gmmgld", "lmgmmd", "dddddd"];
const STONE: Record<string, string> = { l: "#a8a8a8", m: "#868686", g: "#6b6b6b", d: "#525252" };
const STICK = ["#b08a55", "#8f6a3c", "#a87f4b", "#7d5a31", "#9c7443", "#84602f", "#a87f4b", "#8f6a3c", "#b08a55", "#d0ab74"];
const U = 2.6;

function Box({ size: [w, h, d], at = [0, 0, 0], children, faces, style, className = "" }: { size: [number, number, number]; at?: [number, number, number]; faces: Partial<Record<"front" | "side" | "top" | "bottom", string>>; children?: React.ReactNode; style?: CSSProperties; className?: string }) {
  const face = (key: string, width: number, height: number, turn: string, out: number, background: string | undefined, light: number, inner?: React.ReactNode) => (
    <span key={key} className="absolute block overflow-hidden" style={{ width: width * U, height: height * U, left: (-width * U) / 2, top: (-height * U) / 2, transform: `${turn} translateZ(${out * U}px)`, background, filter: `brightness(${light})`, backfaceVisibility: "hidden" }}>{inner}</span>
  );
  return (
    <span className={`absolute left-0 top-0 block [transform-style:preserve-3d] ${className}`} style={{ transform: `translate3d(${at[0] * U}px, ${at[1] * U}px, ${at[2] * U}px)`, ...style }}>
      {face("front", w, h, "", d / 2, faces.front, 0.95, children)}
      {face("right", d, h, "rotateY(90deg)", w / 2, faces.side, 0.68, faces.side === "lamp" ? children : undefined)}
      {face("left", d, h, "rotateY(-90deg)", w / 2, faces.side, 0.68, faces.side === "lamp" ? children : undefined)}
      {face("top", w, d, "rotateX(90deg)", h / 2, faces.top, 1.15, faces.top === "lamp" ? children : undefined)}
      {face("bottom", w, d, "rotateX(-90deg)", h / 2, faces.bottom ?? faces.top, 0.5)}
    </span>
  );
}

export default function LampLever({ lit, onFlip }: { lit: boolean; onFlip: () => void }) {
  const ink: Record<string, string> = lit ? { k: "#8a5426", a: "#ffd98a", b: "#ffe9b0", c: "#fffbe6" } : { k: "#2a160d", a: "#5d3920", b: "#734927", c: "#8a5c33" };
  // Along the stick, from the base to the tip.
  const wood = (turn: string) => `linear-gradient(${turn}, ${STICK.map((c, i) => `${c} ${i * 10}% ${(i + 1) * 10}%`).join(", ")})`;
  return (
    <button type="button" className="tm-lamp" data-lit={lit} aria-pressed={lit} aria-label={lit ? "Wyłącz lampę: tryb ciemny" : "Zapal lampę: tryb jasny"} title={lit ? "Tryb jasny" : "Tryb ciemny"} onClick={onFlip}>
      <span className="tm-lamp-scene" aria-hidden="true">
        <Box size={[16, 16, 16]} faces={{ front: "lamp", side: "lamp", top: "lamp", bottom: ink.k }}>
          <svg viewBox="0 0 16 16" className="tm-pixel block h-full w-full">{LAMP.flatMap((row, y) => [...row].map((cell, x) => <rect key={`${x}-${y}`} x={x} y={y} width="1.05" height="1.05" fill={ink[cell]} />))}</svg>
        </Box>
        <span className="tm-lever-stick absolute left-0 top-0 block [transform-style:preserve-3d]" style={{ "--out": `${8.5 * U}px` } as CSSProperties}>
          <Box size={[2, 2, 10]} at={[0, 0, 5]} faces={{ front: "#d9b67f", side: wood("90deg"), top: wood("0deg") }} />
        </span>
        <Box size={[6, 8, 3]} at={[0, 0, 9.5]} faces={{ front: STONE.m, side: "linear-gradient(#a8a8a8 12%, #868686 12% 45%, #6b6b6b 45% 60%, #868686 60% 88%, #525252 88%)", top: "#a8a8a8" }}>
          <svg viewBox="0 0 6 8" className="tm-pixel block h-full w-full">{BASE.flatMap((row, y) => [...row].map((cell, x) => <rect key={`${x}-${y}`} x={x} y={y} width="1.05" height="1.05" fill={STONE[cell]} />))}</svg>
        </Box>
      </span>
    </button>
  );
}
