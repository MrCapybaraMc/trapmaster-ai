/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";

// The characters of the chat bot are pixel art on a 16×16 grid, like in the game.
// Only Femme Soule is a smooth drawing, because she comes from another one.
// Zapadek himself is the redstone robot.
export type Mood = "idle" | "think" | "win" | "lose";
type Rect = [x: number, y: number, w: number, h: number, color: string];
type Smooth = (mood: Mood) => ReactNode;
type Eye = [number, number, number, number][];
type Bot = { name: string; creator?: boolean; staff?: boolean } & ({ draw: Smooth } | { body: Rect[]; eyes: Eye; ink: string } | { rows: string[]; ink: Record<string, string>; eyes: Eye; pupil: string });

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

// Femme Soule, the demon barkeeper of "Drunken Goddess Reflux", redrawn by hand:
// one black and one grey horn, long goat ears, a white strand in pink hair that
// fades to pale tips, an eye with a cross, the stitched choker, bow and bell.
const soul: Smooth = (mood) => <>
  <defs>
    <linearGradient id="fs-back" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9768b" /><stop offset=".62" stopColor="#d6788c" /><stop offset="1" stopColor="#c96a80" /></linearGradient>
    <linearGradient id="fs-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f19aac" /><stop offset="1" stopColor="#dd7f94" /></linearGradient>
    <linearGradient id="fs-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e28a86" /><stop offset=".38" stopColor="#f3aaa1" /><stop offset=".6" stopColor="#fbc3b8" /><stop offset="1" stopColor="#f6b3a9" /></linearGradient>
    <linearGradient id="fs-cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a363d" /><stop offset="1" stopColor="#221f25" /></linearGradient>
  </defs>
  <g stroke="#1d1418" strokeLinejoin="round" strokeLinecap="round">
    <g className="tm-soul-hair">
      <path d="M37 52C31 64 23 70 15 76 8 80 3 88 6 97c-5 1-6 6-2 10 3 0 5-1 7-3-1 6 2 11 8 13 6 2 11 3 14 3h54c4 0 9-1 15-3 7-3 9-8 8-13 3 2 6 2 8 1 3-5 1-9-4-10 3-8-1-16-9-20-8-6-15-14-20-26z" fill="#ffe9ee" strokeWidth="1.500" />
      <path d="M40 50C35 66 28 74 22 82c-5 7-3 13 2 17-3 1-5 3-4 6 5 0 8-2 10-5 0 6 2 12 5 20h50c3-7 5-13 5-20 2 3 5 5 10 5 1-3-1-5-4-6 5-4 7-10 2-17-6-8-13-16-18-32z" fill="url(#fs-back)" stroke="none" />
    </g>
    <path d="M42 57C33 58 24 63 15 66c-3 1-4 4-1 6 9 3 20 1 29-6z" fill="#dd7f94" strokeWidth="1.400" /><path d="M16 69c8 2 17 0 25-6-7 7-16 10-25 9-2 0-2-2 0-3z" fill="#fff0f3" stroke="none" />
    <path d="M78 57c9 1 18 6 27 9 3 1 4 4 1 6-9 3-20 1-29-6z" fill="#dd7f94" strokeWidth="1.400" /><path d="M104 69c-8 2-17 0-25-6 7 7 16 10 25 9 2 0 2-2 0-3z" fill="#fff0f3" stroke="none" /><path d="M89 60l5 2-2 7-5-2z" fill="#1d1418" stroke="none" /><path d="M96 63l3 1.300-1.500 5.700-3-1z" fill="#1d1418" stroke="none" />
    <path d="M35 120c-1-8 0-15 3-21-5-1-9-4-10-9 1-8 5-14 12-18l12-3h16l12 3c7 4 11 10 12 18-1 5-5 8-10 9 3 6 4 13 3 21z" fill="url(#fs-cloth)" strokeWidth="1.500" />
    <path d="M43 120c-1-7 0-14 2-20 1-8 3-14 6-20h18c3 6 5 12 6 20 2 6 3 13 2 20z" fill="#5b5760" strokeWidth="1.200" /><path d="M52 81c-1 12-2 26-1 39M68 81c1 12 2 26 1 39" fill="none" stroke="#45414a" strokeWidth="1.100" /><path d="M56.500 84h7v36h-7z" fill="#8b8590" strokeWidth=".9" />{[93, 101, 109, 117].map((y) => <circle key={y} cx="60" cy={y} r="1.100" fill="#1d1418" stroke="none" />)}
    <path d="M32 90l4 1.500M34.500 86v9M85 91.500l4-1.500M86.500 86v9" stroke="#a09aa6" strokeWidth="1.200" />
    <path d="M53 61h14v11H53z" fill="#e59a92" strokeWidth="1.100" /><path d="M52 64.500c5 1.700 11 1.700 16 0v5.500c-5 1.600-11 1.600-16 0z" fill="#2a262d" strokeWidth="1.100" /><path d="M54.500 66.300v2.600M57.300 66.900v2.600M60 67.100v2.600M62.700 66.900v2.600M65.500 66.300v2.600M53.500 67.800c4 1.300 9 1.300 13 0" stroke="#8d8792" strokeWidth=".7" fill="none" />
    <path d="M52 70L38 74l-3 15 13 3 12-15 12 15 13-3-3-15-14-4-8 6z" fill="#29252c" strokeWidth="1.400" /><path d="M39.500 76l-2.200 11 9.700 2.300L56 78M80.500 76l2.200 11-9.700 2.300L64 78" fill="none" stroke="#a09aa6" strokeWidth=".9" />
    <path d="M60 78c-4-4-9-6-13-5-1 4-1 9 1 13 5 0 9-3 12-8zM60 78c4-4 9-6 13-5 1 4 1 9-1 13-5 0-9-3-12-8z" fill="#151216" strokeWidth="1.200" /><path d="M58 80l-6 14 4-1 2 3 2-14zM62 80l6 14-4-1-2 3-2-14z" fill="#151216" strokeWidth="1" />
    <g className="tm-bell"><path d="M58.200 78h3.600v3h-3.600z" fill="#6d6872" strokeWidth=".8" /><path d="M54.500 92c1.200-2 1.500-4.600 2-7.500.5-3.600 6.500-3.600 7 0 .5 2.900.8 5.500 2 7.500z" fill="#b9b5c0" strokeWidth="1.100" /><path d="M57.500 90c.5-2 .7-3.600 1-5.200" stroke="#fff" strokeWidth="1.100" fill="none" /><circle cx="60" cy="93.200" r="1.500" fill="#6d6872" strokeWidth=".8" /></g>
    <path d="M60 17c13 0 19 9 19 22 0 11-9 19-19 24.500C50 58 41 50 41 39c0-13 6-22 19-22z" fill="url(#fs-skin)" strokeWidth="1.200" />
    <ellipse cx="48" cy="49.500" rx="3.600" ry="1.700" fill="#ee6f7c" opacity=".55" stroke="none" /><ellipse cx="72" cy="49.500" rx="3.600" ry="1.700" fill="#ee6f7c" opacity=".55" stroke="none" />
    {mood === "win" || mood === "lose" ? <Eyes mood={mood} at={[51, 69, 43]} r={4.400} ink="#1d1418" />
      : <g className={blink(mood)}>
        <ellipse cx="51" cy="42.500" rx="5.600" ry="6.200" fill="#f4eff0" stroke="none" /><ellipse cx="69" cy="42.500" rx="5.600" ry="6.200" fill="#f4eff0" stroke="none" />
        <g transform={mood === "think" ? "translate(1 -1.500)" : undefined} stroke="none">
          <ellipse cx="51.300" cy="42.700" rx="4.700" ry="5.600" fill="#17121a" /><path d="M51.300 38.700v8M48.700 41.300h5.200" stroke="#fff" strokeWidth="1.300" /><ellipse cx="51.300" cy="42.700" rx="4.700" ry="5.600" fill="none" stroke="#5a525e" strokeWidth=".7" />
          <ellipse cx="68.700" cy="42.700" rx="4.700" ry="5.600" fill="#e5325c" /><ellipse cx="68.700" cy="44.700" rx="3.300" ry="3" fill="#ff8ea4" /><ellipse cx="68.700" cy="42.200" rx="1.400" ry="2.600" fill="#fff" /><ellipse cx="68.700" cy="42.700" rx="4.700" ry="5.600" fill="none" stroke="#8d1638" strokeWidth=".8" />
        </g>
        <path d="M44.500 40.500c1-3.600 3.500-5.300 6.700-5.300 2.800 0 4.900 1.200 5.900 3.600M75.500 40.500c-1-3.600-3.500-5.300-6.700-5.300-2.800 0-4.900 1.200-5.900 3.600M44.700 40l-2.200-1.200M75.300 40l2.200-1.200" fill="none" strokeWidth="1.700" /><path d="M47.500 49.300c2 .8 5 .8 7 0M65.500 49.300c2 .8 5 .8 7 0" fill="none" strokeWidth=".7" stroke="#8a3f45" />
      </g>}
    <path d="M47 33.500c2-1.300 4.500-1.500 6.500-.8M73 33.500c-2-1.300-4.500-1.500-6.500-.8" fill="none" stroke="#a84d60" strokeWidth="1.100" />
    {mood === "win" ? <path d="M55.500 53h9c0 3.500-2 5.300-4.500 5.300s-4.500-1.800-4.500-5.300z" fill="#9c2340" strokeWidth="1" /> : <path d={mood === "lose" ? "M56 56q4-2.800 8 0" : "M55.500 54q4.500 3 9 0"} strokeWidth="1.200" fill="none" stroke="#6d1f2f" />}
    <path d="M41 45c-5 5-8 11-14 13 5 1 9 0 12-2-1 4-4 8-7 10 7 0 12-4 14-10z" fill="#fff0f3" strokeWidth="1.300" /><path d="M79 45c5 5 8 11 14 13-5 1-9 0-12-2 1 4 4 8 7 10-7 0-12-4-14-10z" fill="#fff0f3" strokeWidth="1.300" />
    <path d="M60 6C45 6 34 15 32 30c-1 9-4 15-8 20 5 0 8-1 11-4 0 4-1 8-4 12 6-1 10-5 11-10l2 5c2-6 1-13 1-19 3 0 6-3 8-7 0 4-1 7-3 10 5-2 8-6 9-11 0 5 0 9-2 13 4-3 7-7 7-13 2 5 5 8 10 9 1 7 0 13 1 18l2-5c1 5 5 9 11 10-3-4-4-8-4-12 3 3 6 4 11 4-4-5-7-11-8-20C86 15 75 6 60 6z" fill="url(#fs-hair)" strokeWidth="1.500" />
    <path d="M61.500 8.500c4 6 5 14 1.500 23.500 3-3 5.500-6.500 6-11 .6-5-2.500-9.500-7.500-12.500z" fill="#fff6f7" strokeWidth=".8" />
    <path d="M43 17c-4 4-6 9-6.500 15M50 12c-3 3-5 7-6 12M74 14c4 4 6 9 7 16M56 9c-2 3-3 6-3 10" fill="none" stroke="#b85a70" strokeWidth="1.100" /><path d="M40 24c2-5 5-9 9-11" fill="none" stroke="#ffd5dd" strokeWidth="1.800" />
    <path d="M55 7c1-4 6-5 8-1M61 7c1-4 6-5 9-1" fill="none" stroke="#dd7f94" strokeWidth="3" /><path d="M54 7c1-5 7-6 9-2M62 6c2-4 7-4 9 1" fill="none" strokeWidth="1.100" />
    <path d="M42 17C38 8 29 4 22 9c-7 5-6 15-1 21 0-6 0-11 4-13 4-2 9 1 11 7z" fill="#39343c" strokeWidth="1.500" /><path d="M37.500 10.500l-3 7.500M31 7.800l-1.500 7.700M24 9.500l2 6.500M19.500 15.500l4.500 3.500M19 22l3 1" fill="none" stroke="#8d8792" strokeWidth="1.100" />
    <path d="M78 17c4-9 13-13 20-8 7 5 6 15 1 21 0-6 0-11-4-13-4-2-9 1-11 7z" fill="#a39da9" strokeWidth="1.500" /><path d="M82.500 10.500l3 7.500M89 7.800l1.500 7.700M96 9.500l-2 6.500M100.500 15.500L96 19M101 22l-3 1" fill="none" stroke="#e6e3ea" strokeWidth="1.100" />
  </g>
</>;

export const BOTS: Record<string, Bot> = {
  robot: {
    name: "Robot z redstone", pupil: "#ff5236", eyes: [[4, 6, 3, 3], [9, 6, 3, 3]],
    rows: [".......RR.......",".......rr.......","..hhhhhhhhhhhh..",".hiiiiiiiiiiRis.",".hiiiiiiiiiiRis.",".hikkkkkkkkkkis.","rhikgkkkkkkgkisr","RhikkkkkkkkkkisR","RhikkkkkkkkkkisR","rhikgkkkkkkgkisr",".hiiiiiiiiiiiis.",".hdwdwdwdwdwdws.",".hwdwdwdwdwdwds.","..ssssssssssss..","....dddRRddd....","...ddhRWWRhddd.."],
    ink: {"R":"#ff5236","r":"#a81a10","W":"#ffe4d6","h":"#f1f3f8","i":"#b9bfcd","s":"#737a8c","d":"#33384a","w":"#f4f6fb","k":"#150a0c","g":"#3a1512"},
  },
  capybara: {
    name: "Kapibara", pupil: "#20130b", eyes: [[3, 6, 2, 2], [11, 6, 2, 2]],
    rows: [".......gGg......","......ooOo......","..dd..oooo..dd..","..dBBBBBBBBBBd..","..BLLBBBBBBBBB..","..BLBBBBBBBBBB..","..BBBBBBBBBBBB..","..BBBBBBBBBBBB..","..BBMMMMMMMMBB..","..BMMnnnnnnMMB..","..BMMNnnnnNMMB..","..BMMMMnnMMMMB..","..dMMMnMMnMMMd..","..ddMMMMMMMMdd..","...dddddddddd...","..dBBBBBBBBBBd.."],
    ink: {"B":"#a8713f","L":"#c99058","d":"#6f4726","M":"#c18c58","n":"#3a2316","N":"#5d3d28","o":"#ff9a24","O":"#ffd08a","g":"#4c9a34","G":"#6cc24a"},
  },
  soul: { name: "Femme Soule", creator: true, staff: true, draw: soul },
  sans: {
    name: "Sans", creator: true, staff: true, pupil: "#ffffff", eyes: [[4, 6, 2, 2], [10, 6, 2, 2]],
    rows: ["................","....wwwwwwww....","..wwwwwwwwwwww..",".wwwwwwwwwwwwwv.",".wwwwwwwwwwwwwv.",".wwkkkwwwwkkkwv.",".wkkkkkwwkkkkkv.",".wkkkkkwwkkkkkv.",".wwkkkwkkwkkkwv.",".vwwwwwwwwwwwvv.","..kkkkkkkkkkkk..","..kwkwwkwwkwwk..","...kkkkkkkkkk...",".lBBvttttttvBBb.","lBBBBvttttvBBBBb","lBBBBBttttBBBBBb"],
    ink: {"w":"#ffffff","v":"#c3c8d6","k":"#0c0d12","l":"#5f9bff","B":"#2f6ad0","b":"#1d458f","t":"#eceff6"},
  },
  creeper: {
    name: "Creeper", creator: true, staff: true, ink: "#0b0f0a",
    body: [
      [2, 1, 12, 13, "#5fbf52"], [2, 1, 12, 1, "#8fe07f"], [13, 2, 1, 12, "#3b8a33"], ...spots("#8fe07f", [[3, 3], [6, 2], [10, 3], [12, 6], [3, 9], [11, 11]]), ...spots("#46a03b", [[4, 2], [8, 4], [11, 2], [3, 12], [12, 9], [7, 3]]), ...spots("#c4f2b8", [[9, 2], [5, 12]]),
      [7, 8, 2, 2, "#0b0f0a"], [5, 9, 6, 3, "#0b0f0a"], [5, 12, 2, 1, "#0b0f0a"], [9, 12, 2, 1, "#0b0f0a"], [4, 14, 8, 2, "#46a03b"],
    ],
    eyes: [[4, 5, 3, 3], [9, 5, 3, 3]],
  },
  trapper: {
    name: "Traper", creator: true, pupil: "#1c120b", eyes: [[4, 7, 2, 2], [10, 7, 2, 2]],
    rows: ["....CCCCCCCC....","...CCccccccCC...","..CcccCggCcccd..","..cccccggccccd..",".lFlFFlFlFFlFFf.",".FFfFFFfFFfFFFf.",".FfSSSSSSSSSSfF.",".FfsssssssssSfF.",".FfsssssssssSfF.",".FfbsssnnsssbfF.",".FfbbbBBBBbbbfF.",".ffbbBmmmmBbbff.","..fbBbbbbbbBbf..",".RrbbBbBBbBbbrR.","RRkRbbBbbBbbRkRR","rRkRrkbbbbkrRkRr"],
    ink: {"C":"#86a35a","c":"#64803f","d":"#43572b","g":"#d9dde4","l":"#c79a66","F":"#9a683c","f":"#643f20","s":"#dfa67b","S":"#b97b54","n":"#c4845a","b":"#7d4b28","B":"#54301a","m":"#8c3a2e","R":"#cf3524","r":"#8d2114","k":"#2a1512"},
  },
  warden: {
    name: "Strażnik", creator: true, pupil: "#5ff8f2", eyes: [[4, 6, 2, 2], [10, 6, 2, 2]],
    rows: ["C..............C","CT............TC","CTT..........TTC","TCT.LLLLLLLL.TCT","TCTLMMMMMMMMLTCT",".TTLMDMMMMDMLTT.","..TLMDDDDDDMLT..","...MDDDDDDDDM...","...MDDDDDDDDM...","...DkkkkkkkkD...","...DbkbkbkbkD...","...DkkkkkkkkD...","..MDDDDDDDDDDM..",".MMBkCkWWkCkBMM.",".MDBkCCWWCCkBDM.",".DDBkkCCCCkkBDD."],
    ink: {"C":"#2fe3ea","T":"#0f6672","L":"#2a7f8c","M":"#17505d","D":"#0f3742","k":"#04141a","b":"#dfe3c8","B":"#aeb393","W":"#e2ffff"},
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

// Neighbouring pixels of one colour are one path.
function runs(rows: string[], ink: Record<string, string>) {
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => { for (const run of row.matchAll(/([^.])\1*/g)) paths[run[1]] = `${paths[run[1]] ?? ""}M${run.index} ${y}h${run[0].length}v1.02h-${run[0].length}z`; });
  return Object.entries(paths).map(([key, d]) => <path key={key} d={d} fill={ink[key]} />);
}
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
// "picture" is a file chosen by the user, kept only in their own browser.
export default function BotFace({ bot, mood = "idle", skin = "", picture = "", className = "" }: { bot: string; mood?: Mood; skin?: string; picture?: string; className?: string }) {
  if (bot === "soul" && picture.startsWith("data:image/")) return <img src={picture} alt="" className={`tm-bot rounded-lg ${className}`} data-mood={mood} />;
  if (bot === "mine" && /^[A-Za-z0-9_]{3,16}$/.test(skin)) return <img src={`https://mc-heads.net/head/${skin}/128`} alt="" className={`tm-bot ${className}`} data-mood={mood} />;
  const look = BOTS[bot] ?? BOTS.robot;
  if ("draw" in look) return <svg viewBox="1 1 118 118" className={`tm-bot ${className}`} data-mood={mood} data-bot={bot} aria-hidden="true">{look.draw(mood)}</svg>;
  const pupil = "rows" in look ? look.pupil : look.ink;
  return (
    <svg viewBox="0 0 16 16" className={`tm-pixel tm-bot ${className}`} data-mood={mood} data-bot={bot} aria-hidden="true">
      {"rows" in look ? runs(look.rows, look.ink) : pixels(look.body)}<g className={blink(mood)}>{pixels(pixelEyes(look.eyes, mood, pupil))}</g>
    </svg>
  );
}
