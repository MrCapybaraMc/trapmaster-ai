/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";

// The characters of the chat bot. Most are smooth drawings on a 64×64 sheet;
// mobs that are cubes in the game stay pixel art on a 16×16 grid.
// Zapadek himself is the redstone robot.
export type Mood = "idle" | "think" | "win" | "lose";
type Rect = [x: number, y: number, w: number, h: number, color: string];
type Smooth = (mood: Mood) => ReactNode;
type Bot = { name: string; creator?: boolean; staff?: boolean } & ({ draw: Smooth } | { body: Rect[]; eyes: [number, number, number, number][]; ink: string });

const spots = (color: string, cells: [number, number][]): Rect[] => cells.map(([x, y]) => [x, y, 1, 1, color]);
const blink = (mood: Mood) => (mood === "idle" ? "tm-blink" : undefined);

// A pair of eyes for the smooth characters: open, happy, sad or looking up.
function Eyes({ mood, at, r = 4, ink, shine = "#fff" }: { mood: Mood; at: [number, number, number]; r?: number; ink: string; shine?: string }) {
  const [left, right, y] = at;
  const line = { stroke: ink, strokeWidth: r * 0.65, strokeLinecap: "round" as const, fill: "none" };
  return (
    <g className={blink(mood)}>
      {[left, right].map((x) => mood === "win" ? <path key={x} d={`M${x - r} ${y + r / 2}Q${x} ${y - r * 1.4} ${x + r} ${y + r / 2}`} {...line} />
        : mood === "lose" ? <path key={x} d={`M${x - r} ${y}Q${x} ${y + r} ${x + r} ${y}`} {...line} />
          : <g key={x} transform={mood === "think" ? "translate(1.5 -2)" : undefined}><ellipse cx={x} cy={y} rx={r * 0.85} ry={r * 1.15} fill={ink} /><circle cx={x + r * 0.3} cy={y - r * 0.45} r={r * 0.34} fill={shine} /></g>)}
    </g>
  );
}

const robot: Smooth = (mood) => {
  const glow = mood === "win" ? "#ffc23d" : mood === "lose" ? "#8f2a1c" : "#ff4a2e";
  return <>
    <defs>
      <linearGradient id="bot-iron" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#eceef4" /><stop offset=".5" stopColor="#a5a9b6" /><stop offset="1" stopColor="#626674" /></linearGradient>
      <linearGradient id="bot-copper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffb48e" /><stop offset="1" stopColor="#9a4a2c" /></linearGradient>
    </defs>
    <path d="M32 14V7" stroke="#8a5f36" strokeWidth="3.5" strokeLinecap="round" /><circle cx="32" cy="6" r="8" fill={glow} opacity=".25" /><circle cx="32" cy="6" r="4" fill={glow} /><circle cx="30.8" cy="4.8" r="1.3" fill="#fff" opacity=".9" />
    <rect x="18" y="47" width="28" height="15" rx="6" fill="url(#bot-iron)" stroke="#2b2d36" strokeWidth="1.5" /><path d="M24 52h5l2 4 3-6 2 4h4" stroke={glow} strokeWidth="1.8" fill="none" strokeLinejoin="round" strokeLinecap="round" />
    <rect x="3" y="24" width="9" height="16" rx="4" fill="url(#bot-copper)" stroke="#4a2415" strokeWidth="1.3" /><rect x="52" y="24" width="9" height="16" rx="4" fill="url(#bot-copper)" stroke="#4a2415" strokeWidth="1.3" />
    <rect x="9" y="13" width="46" height="36" rx="11" fill="url(#bot-iron)" stroke="#2b2d36" strokeWidth="1.6" /><path d="M18 16.5h28" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".75" />
    <rect x="15" y="22" width="34" height="19" rx="8" fill="#170a0a" stroke="#3a3d48" strokeWidth="1.5" />
    <Eyes mood={mood} at={[25, 39, 31]} r={4.2} ink={glow} shine="#ffe4d6" />
    {[[14, 18], [50, 18], [14, 44], [50, 44]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.5" fill="#4a4d59" />)}
    <path d={mood === "lose" ? "M27 46q5-3 10 0" : "M27 44.5q5 3 10 0"} stroke="#33353f" strokeWidth="1.8" fill="none" strokeLinecap="round" />
  </>;
};

const capybara: Smooth = (mood) => <>
  <defs><linearGradient id="bot-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c98f58" /><stop offset="1" stopColor="#8a5a33" /></linearGradient></defs>
  <path d="M14 63c0-10 6-15 18-15s18 5 18 15z" fill="#7d502c" />
  <ellipse cx="14.5" cy="19" rx="6" ry="6.5" fill="#7d502c" /><ellipse cx="49.5" cy="19" rx="6" ry="6.5" fill="#7d502c" /><ellipse cx="14.5" cy="20" rx="3" ry="3.5" fill="#d9a07c" /><ellipse cx="49.5" cy="20" rx="3" ry="3.5" fill="#d9a07c" />
  <path d="M32 12c14 0 20 8 20 21 0 15-7 24-20 24s-20-9-20-24c0-13 6-21 20-21z" fill="url(#bot-fur)" stroke="#5d3a1f" strokeWidth="1.3" />
  <path d="M32 34c10 0 14 4 14 11 0 8-6 12-14 12s-14-4-14-12c0-7 4-11 14-11z" fill="#a4703f" /><path d="M32 37c5 0 7.500 1.600 7.500 4S36 45.500 32 45.500 24.500 43.400 24.500 41 27 37 32 37z" fill="#3a2316" />
  <ellipse cx="29" cy="40" rx="1.8" ry="1" fill="#6d4a35" /><path d="M32 45.500v3M27 50q5 3.500 10 0" stroke="#3a2316" strokeWidth="1.8" fill="none" strokeLinecap="round" />
  <Eyes mood={mood} at={[21, 43, 29]} r={3} ink="#20130b" />
  <circle cx="32" cy="8" r="6.500" fill="#ff9a24" /><path d="M29 4.500q2-1.500 4-1" stroke="#ffd9a0" strokeWidth="1.500" fill="none" strokeLinecap="round" /><path d="M33 2.500c3-3 7-2 8 0-2 2.500-6 2.500-8 0z" fill="#58a83a" />
</>;

// Our own ghost girl: soul fire for hair and a veil instead of legs.
const soul: Smooth = (mood) => <>
  <defs>
    <linearGradient id="bot-veil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#d5f7fa" /><stop offset="1" stopColor="#6fdde8" stopOpacity=".55" /></linearGradient>
    <linearGradient id="bot-fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d4ffff" /><stop offset=".3" stopColor="#54e6ee" /><stop offset="1" stopColor="#1583a8" /></linearGradient>
    <radialGradient id="bot-aura"><stop offset="0" stopColor="#54e6ee" stopOpacity=".5" /><stop offset="1" stopColor="#54e6ee" stopOpacity="0" /></radialGradient>
  </defs>
  <circle cx="32" cy="32" r="32" fill="url(#bot-aura)" />
  <path className="tm-soul-hair" d="M32 5c3-3 3-5 2-5 7 2 8 6 7 9 4-1 5-3 5-5 5 6 4 10 3 12 5 5 6 14 5 24-1 9 3 11 5 11-6 5-12 2-13-3l-3-26H21l-3 26c-1 5-7 8-13 3 2 0 6-2 5-11-1-10 0-19 5-24-2-4-1-9 4-13 0 3 1 5 4 6 0-5 3-9 9-12-1 3-1 6 0 8z" fill="url(#bot-fire)" />
  <path className="tm-soul-body" d="M17 32c0-10 6-17 15-17s15 7 15 17v19c0 5 2 8 4 10-5 2-9 0-10-3-2 4-6 5-9 2-3 3-7 2-9-2-1 3-5 5-10 3 2-2 4-5 4-10z" fill="url(#bot-veil)" stroke="#2aa6bd" strokeWidth="1.2" />
  <path d="M17 31c0-11 6-17 15-17s15 6 15 17c-3-2-5-5-6-9-3 4-8 6-13 6 1-1 2-2 2-4-3 4-8 6-13 7z" fill="url(#bot-fire)" />
  <ellipse cx="21.500" cy="41" rx="3.200" ry="1.900" fill="#ff9cc4" opacity=".75" /><ellipse cx="42.500" cy="41" rx="3.200" ry="1.900" fill="#ff9cc4" opacity=".75" />
  <Eyes mood={mood} at={[25, 39, 35.500]} r={3.600} ink="#0d4f66" shine="#eaffff" />
  {(mood === "idle" || mood === "think") && <path d="M21.500 32l-2.500-1.500M22.500 30.800l-1.500-2M42.500 32l2.500-1.500M41.500 30.800l1.500-2" stroke="#0d4f66" strokeWidth="1.300" strokeLinecap="round" />}
  <path d={mood === "lose" ? "M29.500 44q2.500-2 5 0" : "M29.500 42.500q2.500 2.500 5 0"} stroke="#c94f86" strokeWidth="1.700" fill="none" strokeLinecap="round" />
  <path className="tm-soul-heart" d="M32 57c-5-3-6.500-5-6.500-7.200 0-3.200 4.600-4 6.500-1 1.900-3 6.500-2.200 6.500 1C38.500 52 37 54 32 57z" fill="#35d3e2" stroke="#eaffff" strokeWidth="1.200" />
  <path d="M46 14l5-3v7zM46 14l-5-3v7z" fill="#ff7fb2" /><circle cx="46" cy="14" r="1.800" fill="#ffd0e3" />
</>;

const sans: Smooth = (mood) => <>
  <defs>
    <linearGradient id="bot-bone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#cfd3dd" /></linearGradient>
    <linearGradient id="bot-hood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4f8df0" /><stop offset="1" stopColor="#1f4da8" /></linearGradient>
  </defs>
  <path d="M4 64c0-11 7-17 16-18h24c9 1 16 7 16 18z" fill="url(#bot-hood)" stroke="#14316e" strokeWidth="1.300" /><path d="M14 51c4-6 32-6 36 0-4 6-32 6-36 0z" fill="#e8ecf4" stroke="#aab2c4" /><path d="M27 54h10v10H27z" fill="#f7f8fb" /><path d="M32 54v10" stroke="#aab2c4" strokeWidth="1.500" />
  <path d="M32 4c16 0 25 9 25 22 0 8-3 11-5 14-2 6-9 10-20 10s-18-4-20-10c-2-3-5-6-5-14C7 13 16 4 32 4z" fill="url(#bot-bone)" stroke="#8f95a5" strokeWidth="1.300" />
  <ellipse cx="21" cy="25" rx="8" ry="8.500" fill="#0c0d12" /><ellipse cx="43" cy="25" rx="8" ry="8.500" fill="#0c0d12" />
  {mood === "win" ? <><circle cx="21" cy="25" r="2" fill="#0c0d12" /><circle cx="43" cy="25" r="7" fill="#24c8ff" opacity=".35" /><circle cx="43" cy="25" r="4.200" fill="#35d4ff" /><circle cx="43" cy="25" r="1.700" fill="#fff" /></>
    : <g className={blink(mood)} opacity={mood === "lose" ? 0 : 1} transform={mood === "think" ? "translate(2 -2)" : undefined}><circle cx="21" cy="25" r="3" fill="#fff" /><circle cx="43" cy="25" r="3" fill="#fff" /></g>}
  <path d="M32 30l-3 5h6z" fill="#0c0d12" /><path d="M14 37c8 6 28 6 36 0-2 8-9 10-18 10s-16-2-18-10z" fill="#fff" stroke="#0c0d12" strokeWidth="1.700" strokeLinejoin="round" /><path d="M20.500 40.500v4M26 42v4.500M32 42.500v4.500M38 42v4.500M43.500 40.500v4" stroke="#0c0d12" strokeWidth="1.400" />
</>;

const trapper: Smooth = (mood) => <>
  <defs><linearGradient id="bot-cloak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#71864c" /><stop offset="1" stopColor="#2f3b1f" /></linearGradient></defs>
  <path d="M8 64c0-9 5-14 11-16h26c6 2 11 7 11 16z" fill="url(#bot-cloak)" /><path d="M32 3C48 3 56 15 56 31c0 9-3 17-8 22H16C11 48 8 40 8 31 8 15 16 3 32 3z" fill="url(#bot-cloak)" stroke="#1f2815" strokeWidth="1.400" />
  <path d="M32 13c10 0 16 7 16 18s-6 21-16 21-16-10-16-21 6-18 16-18z" fill="#1c140e" /><path d="M32 17c9 0 13 6 13 14 0 11-5 19-13 19s-13-8-13-19c0-8 4-14 13-14z" fill="#d79c70" />
  <path d="M19 28c2-9 7-11 13-11s11 2 13 11c-4-4-8-6-13-6s-9 2-13 6z" fill="#6b4329" /><path d="M20 38c3-2 7-3 12-3s9 1 12 3c0 9-5 14-12 14s-12-5-12-14z" fill="#6b4329" /><path d="M28 42q4 2.500 8 0" stroke="#e8b08a" strokeWidth="2" fill="none" strokeLinecap="round" />
  <Eyes mood={mood} at={[26, 38, 30]} r={2.700} ink="#1c120b" />
  <path d="M13 50c8 6 30 6 38 0l2 6c-9 7-33 7-42 0z" fill="#d23a26" /><path d="M44 54l7 8-6 2-5-8z" fill="#a82817" /><path d="M46 7l7 5M53 6l-6 7M49.500 5v9" stroke="#eee7da" strokeWidth="1.200" strokeLinecap="round" />
</>;

export const BOTS: Record<string, Bot> = {
  robot: { name: "Robot z redstone", draw: robot },
  capybara: { name: "Kapibara", draw: capybara },
  soul: { name: "Femme Soul", creator: true, staff: true, draw: soul },
  sans: { name: "Sans", creator: true, staff: true, draw: sans },
  creeper: {
    name: "Creeper", creator: true, staff: true, ink: "#0b0f0a",
    body: [
      [2, 1, 12, 13, "#5fbf52"], [2, 1, 12, 1, "#8fe07f"], [13, 2, 1, 12, "#3b8a33"], ...spots("#8fe07f", [[3, 3], [6, 2], [10, 3], [12, 6], [3, 9], [11, 11]]), ...spots("#46a03b", [[4, 2], [8, 4], [11, 2], [3, 12], [12, 9], [7, 3]]), ...spots("#c4f2b8", [[9, 2], [5, 12]]),
      [7, 8, 2, 2, "#0b0f0a"], [5, 9, 6, 3, "#0b0f0a"], [5, 12, 2, 1, "#0b0f0a"], [9, 12, 2, 1, "#0b0f0a"], [4, 14, 8, 2, "#46a03b"],
    ],
    eyes: [[4, 5, 3, 3], [9, 5, 3, 3]],
  },
  trapper: { name: "Traper", creator: true, draw: trapper },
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
};

export type Rank = { creator: boolean; staff: boolean };
export const botAllowed = (key: string, rank: Rank, skin: string) => {
  if (key === "mine") return rank.creator && !!skin;
  const bot = BOTS[key];
  return !!bot && ((!bot.creator && !bot.staff) || (!!bot.creator && rank.creator) || (!!bot.staff && rank.staff));
};

const pixels = (rects: Rect[]) => rects.map(([x, y, w, h, fill], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />);
function pixelEyes(eyes: [number, number, number, number][], mood: Mood, ink: string): Rect[] {
  return eyes.flatMap(([x, y, w, h]): Rect[] => {
    if (mood === "win") return [[x, y, w, 1, ink], [x, y + 1, 0.8, 1, ink], [x + w - 0.8, y + 1, 0.8, 1, ink]];
    if (mood === "lose") return [[x, y + h - 1, w, 1, ink]];
    if (mood === "think") return [[x + 0.5, y - 0.5, Math.max(1, w - 0.5), h, ink]];
    return [[x, y, w, h, ink]];
  });
}

// "mine" is the head of the creator's own skin.
export default function BotFace({ bot, mood = "idle", skin = "", className = "" }: { bot: string; mood?: Mood; skin?: string; className?: string }) {
  if (bot === "mine" && /^[A-Za-z0-9_]{3,16}$/.test(skin)) return <img src={`https://mc-heads.net/head/${skin}/128`} alt="" className={`tm-bot ${className}`} data-mood={mood} />;
  const look = BOTS[bot] ?? BOTS.robot;
  const smooth = "draw" in look;
  return (
    <svg viewBox={smooth ? "0 0 64 64" : "0 0 16 16"} className={`${smooth ? "" : "tm-pixel"} tm-bot ${className}`} data-mood={mood} data-bot={bot} aria-hidden="true">
      {smooth ? look.draw(mood) : <>{pixels(look.body)}<g className={blink(mood)}>{pixels(pixelEyes(look.eyes, mood, look.ink))}</g></>}
    </svg>
  );
}
