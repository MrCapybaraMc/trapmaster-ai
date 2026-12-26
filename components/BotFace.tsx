/* eslint-disable @next/next/no-img-element */
// The characters of the chat bot, drawn on a 16×16 grid. Zapadek himself is a
// redstone robot; the others are choices, some of them only for Trap Creators.
export type Mood = "idle" | "think" | "win" | "lose";
type Rect = [x: number, y: number, w: number, h: number, color: string];
type Bot = { name: string; creator?: boolean; body: Rect[]; eyes: [number, number, number, number][]; ink: string; happy?: string };

const spots = (color: string, cells: [number, number][]): Rect[] => cells.map(([x, y]) => [x, y, 1, 1, color]);

export const BOTS: Record<string, Bot> = {
  robot: {
    name: "Robot z redstone", ink: "#ff3b26", happy: "#ffb12e",
    body: [
      [7, 2, 2, 2, "#6b4a2a"], [7, 0, 2, 2, "#ff3b26"], [7, 0, 1, 1, "#ffd0c4"],
      [2, 4, 12, 10, "#94949c"], [2, 4, 12, 1, "#d0d0d8"], [2, 5, 1, 8, "#b4b4bc"], [13, 5, 1, 9, "#5f5f68"], [3, 13, 11, 1, "#4e4e57"],
      [0, 7, 2, 4, "#c9704e"], [0, 7, 2, 1, "#f0a07c"], [14, 7, 2, 4, "#9c5236"], [14, 7, 2, 1, "#c9704e"],
      [4, 6, 8, 4, "#1c0d0b"], [4, 6, 8, 1, "#3a1712"],
      [5, 11, 6, 2, "#3a3a42"], ...spots("#ff3b26", [[5, 11], [7, 12], [9, 11]]), ...spots("#7d1a10", [[6, 12], [8, 11], [10, 12]]),
      ...spots("#6a6a73", [[3, 5], [12, 5], [3, 12], [12, 12]]),
      [6, 14, 4, 1, "#3a3a42"], [3, 15, 10, 1, "#b01c10"], ...spots("#ff5a40", [[4, 15], [7, 15], [10, 15]]),
    ],
    eyes: [[5, 7, 2, 2], [9, 7, 2, 2]],
  },
  capybara: {
    name: "Kapibara", ink: "#20140c",
    body: [
      [7, 0, 3, 2, "#f28a1d"], [7, 0, 2, 1, "#ffb14d"], [9, 0, 2, 1, "#4c9a2a"],
      [2, 2, 3, 2, "#6e4a2c"], [11, 2, 3, 2, "#6e4a2c"], [3, 3, 1, 1, "#c98f66"], [12, 3, 1, 1, "#c98f66"],
      [3, 2, 10, 12, "#a6743f"], [3, 2, 10, 1, "#c48f58"], [12, 3, 1, 11, "#87592e"],
      ...spots("#b98550", [[5, 4], [8, 3], [10, 5], [6, 5]]),
      [3, 8, 10, 6, "#8a5c36"], [3, 8, 10, 1, "#9c6b40"], [6, 9, 4, 2, "#38241a"], [6, 9, 1, 1, "#5d4030"], [7, 12, 2, 1, "#38241a"],
      [4, 14, 9, 2, "#8a5c36"],
    ],
    eyes: [[4, 6, 1, 2], [11, 6, 1, 2]],
  },
  soul: {
    name: "Femme Soul", creator: true, ink: "#0b4f5c",
    body: [
      ...spots("#c9fdff", [[4, 0], [8, 0], [11, 1]]), [3, 1, 3, 2, "#5be6ee"], [7, 1, 3, 2, "#5be6ee"], [11, 2, 2, 2, "#34c3d1"],
      [2, 3, 12, 11, "#1b9db0"], [2, 3, 12, 1, "#34c3d1"], [1, 6, 1, 8, "#12707f"], [14, 6, 1, 8, "#12707f"], [2, 14, 2, 2, "#1b9db0"], [12, 14, 2, 2, "#1b9db0"],
      [4, 5, 8, 8, "#e4f7f5"], [4, 12, 8, 1, "#b9dfe0"], [4, 5, 3, 1, "#34c3d1"], [8, 5, 4, 1, "#34c3d1"], [4, 6, 1, 1, "#34c3d1"],
      ...spots("#0b2f38", [[4, 7], [11, 7]]), ...spots("#f2a9cb", [[4, 10], [11, 10]]), [7, 11, 2, 1, "#cf5688"],
      [5, 13, 6, 1, "#b9dfe0"], [4, 14, 8, 2, "#123c48"], [7, 14, 2, 1, "#5be6ee"],
    ],
    eyes: [[5, 7, 2, 2], [9, 7, 2, 2]],
  },
  sans: {
    name: "Sans", creator: true, ink: "#ffffff", happy: "#36d6ff",
    body: [
      [4, 0, 8, 1, "#f4f4f4"], [3, 1, 10, 10, "#f4f4f4"], [2, 3, 12, 6, "#f4f4f4"], [13, 3, 1, 6, "#cfcfd6"], [4, 11, 8, 1, "#cfcfd6"],
      [3, 3, 4, 4, "#101014"], [9, 3, 4, 4, "#101014"], [7, 7, 2, 1, "#101014"],
      [3, 8, 1, 1, "#101014"], [12, 8, 1, 1, "#101014"], [4, 9, 8, 1, "#101014"], ...spots("#8d8d96", [[5, 10], [7, 10], [9, 10], [11, 10]]),
      [1, 12, 14, 4, "#2f6fd0"], [1, 12, 14, 1, "#4f8bea"], [3, 11, 10, 2, "#dfe3ea"], [6, 13, 4, 3, "#f4f4f4"], [7, 13, 1, 3, "#c2c6cf"], [14, 13, 1, 3, "#1f4f9c"],
    ],
    eyes: [[4, 4, 2, 2], [10, 4, 2, 2]],
  },
  warden: {
    name: "Strażnik", creator: true, ink: "#3ff2ea",
    body: [
      [0, 1, 3, 6, "#0f4f5b"], [13, 1, 3, 6, "#0f4f5b"], [0, 1, 1, 4, "#29dfeb"], [15, 1, 1, 4, "#29dfeb"], [1, 6, 2, 2, "#0b343f"], [13, 6, 2, 2, "#0b343f"],
      [2, 3, 12, 11, "#0f3d49"], [2, 3, 12, 1, "#17606e"], [13, 4, 1, 10, "#092a33"], ...spots("#17606e", [[4, 5], [9, 4], [11, 6], [3, 11]]),
      [3, 10, 10, 3, "#071d24"], ...spots("#cfd9c8", [[4, 10], [6, 10], [8, 10], [10, 10], [5, 12], [7, 12], [9, 12], [11, 12]]),
      [3, 14, 10, 2, "#0b343f"], [6, 14, 4, 2, "#29dfeb"], [7, 14, 2, 2, "#c9fdff"],
    ],
    eyes: [[4, 7, 2, 2], [10, 7, 2, 2]],
  },
  ender: {
    name: "Enderman", creator: true, ink: "#e07bff",
    body: [
      [2, 1, 12, 13, "#17131c"], [2, 1, 12, 1, "#2c2536"], [13, 2, 1, 12, "#0b090e"], ...spots("#241e2d", [[4, 4], [8, 3], [11, 5], [5, 11], [10, 12]]),
      [3, 7, 4, 2, "#7a2fa8"], [9, 7, 4, 2, "#7a2fa8"], [5, 14, 6, 2, "#0f0c13"], ...spots("#b45cff", [[0, 3], [15, 6], [1, 12], [14, 0]]),
    ],
    eyes: [[4, 7, 2, 2], [10, 7, 2, 2]],
  },
  creeper: {
    name: "Creeper", creator: true, ink: "#0b0f0a",
    body: [
      [2, 1, 12, 13, "#5fbf52"], [2, 1, 12, 1, "#8fe07f"], [13, 2, 1, 12, "#3b8a33"], ...spots("#8fe07f", [[3, 3], [6, 2], [10, 3], [12, 6], [3, 9], [11, 11]]), ...spots("#46a03b", [[4, 2], [8, 4], [11, 2], [3, 12], [12, 9], [7, 3]]), ...spots("#c4f2b8", [[9, 2], [5, 12]]),
      [7, 8, 2, 2, "#0b0f0a"], [5, 9, 6, 3, "#0b0f0a"], [5, 12, 2, 1, "#0b0f0a"], [9, 12, 2, 1, "#0b0f0a"], [4, 14, 8, 2, "#46a03b"],
    ],
    eyes: [[4, 5, 3, 3], [9, 5, 3, 3]],
  },
  trapper: {
    name: "Traper", creator: true, ink: "#17120d",
    body: [
      [4, 0, 8, 1, "#3d4a2c"], [2, 1, 12, 14, "#4a5a34"], [3, 1, 9, 2, "#5f7343"], [13, 3, 1, 12, "#28311d"], [1, 4, 1, 10, "#3d4a2c"], [14, 4, 1, 10, "#28311d"],
      ...spots("#e9e4da", [[10, 1], [12, 1], [11, 2], [10, 3], [12, 3]]),
      [4, 5, 8, 8, "#c98f66"], [4, 5, 8, 2, "#8a5c3f"], [4, 10, 8, 3, "#5a3a22"], [7, 10, 2, 1, "#8f4a3a"], [7, 9, 2, 1, "#a87049"],
      [3, 13, 10, 2, "#c8321f"], [3, 13, 10, 1, "#e04a34"], [5, 15, 7, 1, "#3d4a2c"],
    ],
    eyes: [[5, 7, 2, 2], [9, 7, 2, 2]],
  },
};

function eyeRects(eyes: Bot["eyes"], mood: Mood, ink: string): Rect[] {
  return eyes.flatMap(([x, y, w, h]): Rect[] => {
    if (mood === "win") return [[x, y, w, 1, ink], [x, y + 1, 0.8, 1, ink], [x + w - 0.8, y + 1, 0.8, 1, ink]];
    if (mood === "lose") return [[x, y + h - 1, w, 1, ink]];
    if (mood === "think") return [[x + 0.5, y - 0.5, Math.max(1, w - 0.5), h, ink]];
    return [[x, y, w, h, ink]];
  });
}

const draw = (rects: Rect[]) => rects.map(([x, y, w, h, fill], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />);

// "mine" is the head of the creator's own skin.
export default function BotFace({ bot, mood = "idle", skin = "", className = "" }: { bot: string; mood?: Mood; skin?: string; className?: string }) {
  if (bot === "mine" && /^[A-Za-z0-9_]{3,16}$/.test(skin)) return <img src={`https://mc-heads.net/head/${skin}/128`} alt="" className={`tm-bot ${className}`} data-mood={mood} />;
  const look = BOTS[bot] ?? BOTS.robot;
  return (
    <svg viewBox="0 0 16 16" className={`tm-pixel tm-bot ${className}`} data-mood={mood} data-bot={bot} aria-hidden="true">
      {draw(look.body)}
      <g className={mood === "idle" ? "tm-blink" : undefined}>{draw(eyeRects(look.eyes, mood, mood === "win" ? look.happy ?? look.ink : look.ink))}</g>
    </svg>
  );
}
