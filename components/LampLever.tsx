import type { CSSProperties, ReactNode } from "react";

// A redstone lamp with a lever on its front, built from real 3D boxes in the
// game's proportions: a 6×8×3 cobblestone base and a 2×2×10 stick that points
// up when off and down when on. Lit = light mode.
// One quarter of the lamp face, seen from the outer corner; the rest mirrors it.
const QUARTER = ["kgffgffg", "gfkkkkkk", "fkacbbka", "fkcbbkab", "gkbbkabb", "fkbkabbc", "fkkabbcc", "gkabbccd"];
const HALF = QUARTER.map((row) => row + [...row].reverse().join(""));
const FACE = [...HALF, ...[...HALF].reverse()];
const BASE = ["dllldd", "lmmgmd", "mgmmld", "lmdmgd", "mmlmmd", "gmmgld", "lmgmmd", "dddddd"];
const STONE: Record<string, string> = { l: "#b4b4b4", m: "#8b8b8b", g: "#6f6f6f", d: "#4d4d4d" };
const OFF: Record<string, string> = { k: "#3b2114", f: "#5d3720", g: "#6e4427", a: "#7a4b2a", b: "#8f5d35", c: "#a87245", d: "#c99561" };
const ON: Record<string, string> = { k: "#a35a20", f: "#c9772a", g: "#dd8c36", a: "#ffbe58", b: "#ffd57f", c: "#ffeab0", d: "#ffffff" };
const STICK = ["#b08a55", "#8f6a3c", "#a87f4b", "#7d5a31", "#9c7443", "#84602f", "#a87f4b", "#8f6a3c", "#b08a55", "#d0ab74"];
const U = 3;

// Neighbouring pixels of one colour are one run, so a face is a few short paths.
export function Pixels({ rows, ink }: { rows: string[]; ink: Record<string, string> }) {
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => { for (const run of row.matchAll(/(.)\1*/g)) paths[run[1]] = `${paths[run[1]] ?? ""}M${run.index} ${y}h${run[0].length}v1.04h-${run[0].length}z`; });
  return <svg viewBox={`0 0 ${rows[0].length} ${rows.length}`} className="tm-pixel block h-full w-full">{Object.entries(paths).filter(([key]) => ink[key]).map(([key, d]) => <path key={key} d={d} fill={ink[key]} />)}</svg>;
}

type Faces = Record<"front" | "side" | "top", ReactNode>;
function Box({ size: [w, h, d], z = 0, faces, lit }: { size: [number, number, number]; z?: number; faces: Faces; lit?: boolean }) {
  // Text is a CSS background, anything else is drawn on the face.
  const face = (key: string, width: number, height: number, turn: string, out: number, fill: ReactNode, light: number) => (
    <span key={key} className="absolute block overflow-hidden" style={{ width: width * U, height: height * U, left: (-width * U) / 2, top: (-height * U) / 2, transform: `${turn} translateZ(${out * U}px)`, background: typeof fill === "string" ? fill : undefined, filter: `brightness(${lit ? 0.6 + light * 0.4 : light})`, backfaceVisibility: "hidden" }}>{typeof fill === "string" ? null : fill}</span>
  );
  return (
    <span className="absolute left-0 top-0 block [transform-style:preserve-3d]" style={{ transform: `translateZ(${z * U}px)` }}>
      {face("front", w, h, "", d / 2, faces.front, 1)}
      {face("right", d, h, "rotateY(90deg)", w / 2, faces.side, 0.7)}
      {face("left", d, h, "rotateY(-90deg)", w / 2, faces.side, 0.7)}
      {face("top", w, d, "rotateX(90deg)", h / 2, faces.top, 1.22)}
      {face("bottom", w, d, "rotateX(-90deg)", h / 2, faces.top, 0.5)}
    </span>
  );
}

export default function LampLever({ lit, onFlip }: { lit: boolean; onFlip: () => void }) {
  const lamp = <Pixels rows={FACE} ink={lit ? ON : OFF} />;
  // Along the stick, from the base to the tip.
  const wood = (turn: string) => `linear-gradient(${turn}, ${STICK.map((c, i) => `${c} ${i * 10}% ${(i + 1) * 10}%`).join(", ")})`;
  return (
    <button type="button" className="tm-lamp" data-lit={lit} aria-pressed={lit} aria-label={lit ? "Wyłącz lampę: tryb ciemny" : "Zapal lampę: tryb jasny"} title={lit ? "Tryb jasny" : "Tryb ciemny"} onClick={onFlip}>
      <span className="tm-lamp-glow" aria-hidden="true" />
      <span className="tm-lamp-scene" aria-hidden="true">
        <Box size={[16, 16, 16]} lit={lit} faces={{ front: lamp, side: lamp, top: lamp }} />
        <span className="tm-lever-stick absolute left-0 top-0 block [transform-style:preserve-3d]" style={{ "--out": `${8.5 * U}px` } as CSSProperties}>
          <Box size={[2, 2, 10]} z={5} faces={{ front: "#e2c28d", side: wood("90deg"), top: wood("0deg") }} />
        </span>
        <Box size={[6, 8, 3]} z={9.5} faces={{ front: <Pixels rows={BASE} ink={STONE} />, side: "linear-gradient(#a8a8a8 12%, #868686 12% 45%, #6b6b6b 45% 60%, #868686 60% 88%, #525252 88%)", top: "#a8a8a8" }} />
      </span>
    </button>
  );
}
