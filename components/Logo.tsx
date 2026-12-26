// The TrapMasters sign: a redstone T between dripstone jaws. The same drawing is
// the tab icon in app/icon.svg.
type Rect = [number, number, number, number, string];

const teeth = (down: boolean): Rect[] => [3, 7, 11, 15, 19].flatMap((x, i) => {
  const tall = [5, 3, 2, 3, 5][i];
  const at = (from: number, h: number) => (down ? from : 24 - from - h);
  return [[x - 1, at(3, 2), 4, 2, "#8a6a55"], [x, at(5, tall - 1), 2, tall - 1, "#b08d74"], [x, at(5, tall - 1), 1, tall - 1, "#d6b79e"], [x, at(4 + tall, 1), 1, 1, "#d6b79e"]] as Rect[];
});
export const LOGO: Rect[] = [
  [1, 0, 22, 24, "#5e5e67"], [0, 1, 24, 22, "#5e5e67"], [1, 0, 22, 1, "#a9a9b3"], [0, 1, 1, 22, "#8d8d97"], [1, 23, 22, 1, "#35353c"], [23, 1, 1, 22, "#43434b"],
  [2, 2, 20, 20, "#160809"], [2, 2, 20, 1, "#2a0f10"],
  ...teeth(true), ...teeth(false),
  [6, 7, 12, 4, "#7d1a10"], [10, 8, 4, 10, "#7d1a10"],
  [6, 7, 12, 3, "#ff3b26"], [10, 9, 4, 8, "#ff3b26"], [6, 7, 12, 1, "#ff9a80"], [10, 10, 1, 7, "#ff7a5c"],
  [1, 1, 1, 1, "#d8d8e0"], [22, 1, 1, 1, "#d8d8e0"], [1, 22, 1, 1, "#d8d8e0"], [22, 22, 1, 1, "#d8d8e0"],
];

export default function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={`tm-pixel inline-block shrink-0 align-middle ${className}`} aria-hidden="true">{LOGO.map(([x, y, w, h, fill], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />)}</svg>;
}
