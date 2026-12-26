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
  const glow = mood === "win" ? "#ffd057" : mood === "lose" ? "#9c3021" : "#ff5236";
  const open = mood === "win" ? 3 : 0;
  const tooth = (x: number, y: number, tall: number) => `M${x} ${y}l2.2 ${tall} 2.2 ${-tall}z`;
  return <>
    <defs>
      <linearGradient id="bot-shell" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".45" stopColor="#d3d7e2" /><stop offset="1" stopColor="#868c9f" /></linearGradient>
      <linearGradient id="bot-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a6072" /><stop offset="1" stopColor="#262935" /></linearGradient>
      <linearGradient id="bot-visor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b1418" /><stop offset="1" stopColor="#0a0507" /></linearGradient>
      <linearGradient id="bot-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff7a5e" /><stop offset="1" stopColor="#a81a10" /></linearGradient>
      <radialGradient id={`bot-glow-${mood}`}><stop offset="0" stopColor={glow} stopOpacity=".75" /><stop offset="1" stopColor={glow} stopOpacity="0" /></radialGradient>
    </defs>
    <path d="M12 64c0-7 5-10 11-10h18c6 0 11 3 11 10z" fill="url(#bot-dark)" stroke="#14161d" strokeWidth="1.2" /><circle cx="32" cy="60" r="7" fill={`url(#bot-glow-${mood})`} /><path d="M32 56.500l3.500 3.500-3.500 3.500-3.500-3.500z" fill={glow} stroke="#ffe7dc" strokeWidth=".7" />
    <path d="M30 14h4V7h-4z" fill="#9b6d3d" /><path d="M32.500 14H34V7h-1.500z" fill="#6e4a25" /><circle cx="32" cy="5.500" r="9" fill={`url(#bot-glow-${mood})`} /><rect x="29" y="2.500" width="6" height="6" rx="1.600" fill={glow} /><rect x="30" y="3.500" width="2.400" height="2.400" rx=".8" fill="#fff" opacity=".85" />
    <path d="M8.500 24H6c-2.500 0-4 2-4 4.500v7C2 38 3.500 40 6 40h2.500zM55.500 24H58c2.500 0 4 2 4 4.500v7c0 2.500-1.500 4.500-4 4.500h-2.500z" fill="url(#bot-red)" stroke="#3d0c07" strokeWidth="1.200" /><path d="M4.500 29v5M59.500 29v5" stroke="#ffc9ba" strokeWidth="1.200" strokeLinecap="round" />
    <path d="M22 12.500h20c9 0 14 5 14 14V37c0 4-2 6.500-5 8H13c-3-1.500-5-4-5-8V26.500c0-9 5-14 14-14z" fill="url(#bot-shell)" stroke="#2a2d38" strokeWidth="1.400" />
    <path d="M13.500 22.500c1.200-4 4-6 8.500-6h9" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M39 12.700h5.500l2 6h-5.500z" fill="url(#bot-red)" /><path d="M47 13.400l1.800 5.300" stroke="#a81a10" strokeWidth="1.400" />
    <path d="M20 21.500h24c4.500 0 7 2.500 7 7v3c0 4.500-2.500 7-7 7H20c-4.500 0-7-2.500-7-7v-3c0-4.500 2.500-7 7-7z" fill="url(#bot-visor)" stroke="#383c4a" strokeWidth="1.600" /><path d="M17 24.500h13l-5 11.500h-7.500c-1.800-1-2.500-2.500-2.500-4.500v-3c0-1.800.7-3.200 2-4z" fill="#fff" opacity=".07" />
    <circle cx="23.500" cy="30" r="8" fill={`url(#bot-glow-${mood})`} /><circle cx="40.500" cy="30" r="8" fill={`url(#bot-glow-${mood})`} />
    {mood === "win" || mood === "lose" ? <Eyes mood={mood} at={[23.500, 40.500, 30]} r={3.800} ink={glow} />
      : <g className={blink(mood)} transform={mood === "think" ? "translate(2 -1.500)" : undefined}>{[21, 38].map((x) => <g key={x}><rect x={x} y="25.500" width="5" height="9" rx="2.500" fill={glow} /><rect x={x + 1.200} y="26.800" width="1.800" height="2.800" rx=".9" fill="#fff" opacity=".9" /></g>)}</g>}
    <g transform={`translate(0 ${open})`}><path d="M12 47h40c0 6-4 9-10 9H22c-6 0-10-3-10-9z" fill="url(#bot-dark)" stroke="#14161d" strokeWidth="1.300" strokeLinejoin="round" /><path d={[17.500, 23, 28.500, 34, 39.500].map((x) => tooth(x + 0.6, 50.800, -4.600)).join("")} fill="#f4f6fb" stroke="#4b5060" strokeWidth=".6" strokeLinejoin="round" /></g>
    <path d="M12 43.500h40v3H12z" fill="#4a5062" /><path d={[14.700, 20.200, 25.700, 31.200, 36.700, 42.200].map((x) => tooth(x + 0.6, 46.400, 4.400)).join("")} fill="#fff" stroke="#4b5060" strokeWidth=".6" strokeLinejoin="round" />
    {[[14, 45], [50, 45]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="2.400" fill="#8a90a3" stroke="#22252f" /><path d={`M${x - 1.200} ${y}h2.400`} stroke="#22252f" strokeWidth=".9" /></g>)}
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

// Femme Soule, the demon barkeeper of "Drunken Goddess Reflux", in our own small
// drawing: two different horns, one eye with a cross, a bell, and a stray soul.
const soul: Smooth = (mood) => <>
  <defs>
    <linearGradient id="fs-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9647f" /><stop offset=".5" stopColor="#e27c93" /><stop offset=".78" stopColor="#f9bccb" /><stop offset="1" stopColor="#fff0f3" /></linearGradient>
    <linearGradient id="fs-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffa3b6" /><stop offset="1" stopColor="#e2738d" /></linearGradient>
    <linearGradient id="fs-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f3a99c" /><stop offset=".45" stopColor="#ffd2c4" /><stop offset="1" stopColor="#ffc4b5" /></linearGradient>
    <linearGradient id="fs-dress" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b353d" /><stop offset="1" stopColor="#1a161c" /></linearGradient>
  </defs>
  <path className="tm-soul-hair" d="M32 5C15 5 10 16 10 28c0 9-3 13-7 17 3 0 5-.5 6.500-1.500C9 50 5 53 1.500 55c4 1 7 .5 9.500-1-.5 4-3 7-5 9 9 1.500 17-1 20-6h12c3 5 11 7.500 20 6-2-2-4.500-5-5-9 2.500 1.500 5.500 2 9.500 1-3.500-2-7.500-5-8-11.500 1.500 1 3.500 1.500 6.500 1.500-4-4-7-8-7-17C54 16 49 5 32 5z" fill="url(#fs-back)" stroke="#5a1f31" strokeWidth="1.300" strokeLinejoin="round" />
  <path d="M15.500 64c.5-7 4.500-11.500 11-13h11c6.500 1.500 10.500 6 11 13z" fill="url(#fs-dress)" stroke="#0d0a0e" strokeWidth="1.200" />
  <path d="M26.500 45h11v7.500h-11z" fill="#e99c8f" /><path d="M25.500 49.500h13v3.500h-13z" fill="#1a161c" /><path d="M20 53.500l12-2 12 2-3.500 6L32 56l-8.500 3.500z" fill="#2a252c" stroke="#8d8792" strokeWidth=".8" strokeLinejoin="round" />
  <path d="M32 55.500l-7.500-3.500v7.500zM32 55.500l7.500-3.500v7.500z" fill="#0f0c10" stroke="#5e5763" strokeWidth=".6" strokeLinejoin="round" /><g className="tm-bell"><path d="M29.300 61c.6-1 .7-2.500.9-3.700.3-1.600 3.300-1.600 3.600 0 .2 1.200.3 2.700.9 3.700z" fill="#d5d3dc" stroke="#3d3942" strokeWidth=".7" /><circle cx="32" cy="61.700" r="1" fill="#8b8794" /></g>
  <path d="M12.500 27C6 27.500 1.500 31 .8 36.500c5 1.500 10-.5 13-4.500zM51.500 27c6.500.5 11 4 11.700 9.500-5 1.500-10-.5-13-4.500z" fill="#ee92a6" stroke="#5a1f31" strokeWidth="1.200" strokeLinejoin="round" /><path d="M11.500 30C7.500 30.500 4.500 32.500 3 35c3.500.3 7-1 9.200-3.300zM52.500 30c4 .5 7 2.500 8.500 5-3.500.3-7-1-9.200-3.300z" fill="#ffdfe4" />
  <path d="M32 15c10.500 0 15 7 15 17 0 9-6.500 15.500-15 18.500-8.500-3-15-9.500-15-18.500 0-10 4.500-17 15-17z" fill="url(#fs-skin)" stroke="#7b3140" strokeWidth="1" />
  <ellipse cx="21.500" cy="41" rx="3.300" ry="1.700" fill="#ff6f86" opacity=".5" /><ellipse cx="42.500" cy="41" rx="3.300" ry="1.700" fill="#ff6f86" opacity=".5" />
  {mood === "win" || mood === "lose" ? <Eyes mood={mood} at={[24.500, 39.500, 35.500]} r={3.900} ink="#3a1420" />
    : <g className={blink(mood)}>
      <ellipse cx="24.500" cy="35" rx="4.300" ry="5" fill="#fff" /><ellipse cx="39.500" cy="35" rx="4.300" ry="5" fill="#fff" />
      <g transform={mood === "think" ? "translate(.8 -1.200)" : undefined}><ellipse cx="24.700" cy="35.200" rx="3.600" ry="4.500" fill="#17121a" /><path d="M24.700 32v6.200M22.700 34.300h4" stroke="#fff" strokeWidth="1.100" strokeLinecap="round" /><ellipse cx="39.300" cy="35.200" rx="3.600" ry="4.500" fill="#f0355f" /><ellipse cx="39.300" cy="36.800" rx="2.500" ry="2.500" fill="#ff8fa6" /><ellipse cx="39.300" cy="35" rx="1.300" ry="1.900" fill="#6d0f2a" /><circle cx="40.700" cy="33" r="1.100" fill="#fff" /></g>
      <path d="M19.300 33.500c1-3 3-4.300 5.500-4.300s4 1 4.800 2.800M44.700 33.500c-1-3-3-4.300-5.500-4.300s-4 1-4.800 2.800M19.500 33l-1.800-.8M44.500 33l1.800-.8" stroke="#3a1420" strokeWidth="1.500" fill="none" strokeLinecap="round" />
    </g>}
  {mood === "win" ? <path d="M28.500 42.500h7c0 3-1.500 4.500-3.500 4.500s-3.500-1.500-3.500-4.500z" fill="#a82443" stroke="#3a1420" strokeWidth=".9" strokeLinejoin="round" /> : <path d={mood === "lose" ? "M29 45q3-2.500 6 0" : "M28.500 43q3.500 2.800 7 0"} stroke="#7b2136" strokeWidth="1.300" fill="none" strokeLinecap="round" />}
  {mood !== "lose" && <path d="M33.600 43.700l.9 1.700.7-2.100z" fill="#fff" stroke="#7b2136" strokeWidth=".3" />}
  <path d="M32 6.500c12.500 0 19 7.500 18.500 20 0 5-1 9-3 12.500-1.200-3-1.700-6-1.700-9.500-2.300-1-4-3-4.800-6-.8 3-2 5-4 6.700.2-2.700-.3-5-1.500-7.200-1.200 3.500-3.500 6-7 7.500.8-2 1-4 .5-6-1.800 3-4.500 5-8 6 0 3.500-.6 6-1.800 8.500-2-3.500-3-7.500-3-12.500C15.700 14 19.500 6.500 32 6.500z" fill="url(#fs-hair)" stroke="#5a1f31" strokeWidth="1.200" strokeLinejoin="round" />
  <path d="M33 7.500c2.800 4 4 9 2.900 14.500-1-1.500-2.300-2.500-3.900-3 .8-4 .8-7.500 1-11.500z" fill="#fff6f7" /><path d="M20.500 15.500c1.500-2.700 3.800-4.300 6.500-5" stroke="#ffdbe2" strokeWidth="1.700" fill="none" strokeLinecap="round" />
  <path d="M17.500 17.500C10 18.500 5 14.500 5.200 8.700 5.400 4.500 8.500 2 12 2.700c-2.300 1.300-2.800 4-1.200 6 2 2.400 6.500 2.600 10.700 1.300z" fill="#2b262e" stroke="#0d0a0e" strokeWidth="1.200" strokeLinejoin="round" /><path d="M7 11.500l4-1.800M10.500 15.300l2.700-3.900M15 16.300l1-4.700" stroke="#6b6470" strokeWidth="1" strokeLinecap="round" />
  <path d="M46.500 17.500C54 18.500 59 14.500 58.800 8.700 58.600 4.500 55.500 2 52 2.700c2.300 1.300 2.800 4 1.200 6-2 2.400-6.500 2.600-10.700 1.300z" fill="#a39da9" stroke="#3d3942" strokeWidth="1.200" strokeLinejoin="round" /><path d="M57 11.500l-4-1.800M53.500 15.300l-2.700-3.900M49 16.300l-1-4.700" stroke="#e2dfe7" strokeWidth="1" strokeLinecap="round" />
  <g className="tm-soul-heart"><circle cx="54" cy="51" r="8" fill="#7df3ff" opacity=".22" /><path d="M54 43.500c3.800 0 6 2.700 6 6.200V58l-2.200-1.600L56 58.200l-2-1.800-2 1.800-1.800-1.800L48 58v-8.300c0-3.500 2.200-6.200 6-6.200z" fill="#eafdff" stroke="#3bb7cb" strokeWidth="1.100" strokeLinejoin="round" /><circle cx="52" cy="49.800" r="1" fill="#17505e" /><circle cx="56" cy="49.800" r="1" fill="#17505e" /><path d="M53 52q1 .9 2 0" stroke="#17505e" strokeWidth=".8" fill="none" strokeLinecap="round" /></g>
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
  soul: { name: "Femme Soule", creator: true, staff: true, draw: soul },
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
