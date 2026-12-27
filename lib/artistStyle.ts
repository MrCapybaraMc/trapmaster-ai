import { createClient } from "./supabase/client";

// A site style drawn by an artist: two colours, a drawing for every kind of button
// and own additions. Everything is checked again here, so a style can never carry
// anything except pictures, numbers and colours.
export type Extra = { img: string; x: number; y: number; size: number; move: string };
export type StyleSpec = { h: number; s: number; h2: number; pattern: string; text: string; extras: Extra[] } & Partial<Record<SlotKey, string>>;
export type SlotKey = "btn" | "ghost" | "chip" | "input" | "panel" | "nav" | "bot" | "wall";
// [key, name, width, height, what it paints]
export const SLOTS: [SlotKey, string, number, number, string][] = [
  ["btn", "Główny przycisk", 48, 16, ".tm-btn"], ["ghost", "Zwykły przycisk", 48, 16, ".tm-ghost"], ["chip", "Mały przycisk", 40, 14, ".tm-chip"], ["input", "Pole do pisania", 48, 16, ".tm-input"],
  ["panel", "Okienko", 48, 48, ".tm-panel"], ["nav", "Górny pasek", 96, 16, "header.tm-panel"], ["bot", "Przycisk bota", 24, 24, ".tm-bot-button"], ["wall", "Tło strony", 32, 32, "body"],
];
export const MOVES = [["none", "Stoi"], ["float", "Unosi się"], ["spin", "Kręci się"], ["swing", "Kołysze się"]] as const;
export const PATTERN_NAMES = [["none", "Bez wzoru"], ["grid", "Kratka"], ["planks", "Deski"], ["stripes", "Paski"], ["pixels", "Piksele"], ["waves", "Fale"], ["lava", "Lawa"], ["rings", "Kręgi"], ["stars", "Gwiazdy"], ["dusk", "Zmierzch"]] as const;
export const EMPTY_STYLE: StyleSpec = { h: 200, s: 70, h2: 280, pattern: "stars", text: "#ffffff", extras: [] };

export const drawing = (value: unknown) => (typeof value === "string" && /^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(value) ? value : "");
const number = (value: unknown, low: number, high: number, other: number) => (typeof value === "number" && Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : other);

export function cleanStyle(raw: unknown): StyleSpec {
  const spec = (raw && typeof raw === "object" ? raw : {}) as Partial<StyleSpec>;
  const out: StyleSpec = {
    h: number(spec.h, 0, 360, 200), s: number(spec.s, 0, 100, 70), h2: number(spec.h2, 0, 360, 280),
    pattern: PATTERN_NAMES.find(([key]) => key === spec.pattern)?.[0] ?? "none", text: /^#[0-9a-f]{6}$/i.test(spec.text ?? "") ? spec.text! : "#ffffff",
    extras: (Array.isArray(spec.extras) ? spec.extras : []).slice(0, 6).filter((extra) => drawing(extra?.img)).map((extra) => ({ img: extra.img, x: number(extra.x, 0, 100, 50), y: number(extra.y, 0, 100, 50), size: number(extra.size, 24, 320, 96), move: MOVES.find(([key]) => key === extra.move)?.[0] ?? "none" })),
  };
  SLOTS.forEach(([key]) => { if (drawing(spec[key])) out[key] = spec[key]; });
  return out;
}

export const styleTheme = (spec: StyleSpec) => ({ base: { h: spec.h, s: spec.s }, second: spec.h2, pattern: spec.pattern as "none" });

// "scope" is the whole page, or only the preview in the studio.
export function artistCss(spec: StyleSpec, scope = 'html:not([data-perf="low"])') {
  return SLOTS.flatMap(([key, , , , selector]) => {
    const image = drawing(spec[key]);
    if (!image) return [];
    if (key === "wall") return [`${scope === ".tm-style-preview" ? scope : `${scope} body`}{background:url("${image}") 0 0/160px!important;image-rendering:pixelated}`];
    // Windows and fields keep their corners; buttons stretch the whole drawing.
    if (key === "panel" || key === "input") return [`${scope} ${selector}{background:none!important;border-style:solid!important;border-color:transparent!important;border-image:url("${image}") ${key === "panel" ? 14 : 5} fill/${key === "panel" ? 20 : 10}px stretch!important;image-rendering:pixelated;box-shadow:none!important}`];
    return [`${scope} ${selector}{background:url("${image}") center/100% 100% no-repeat!important;border-image:none!important;image-rendering:pixelated;border-color:transparent!important;box-shadow:none!important;text-shadow:0 1px 2px #000${key === "nav" || key === "bot" ? "" : `;color:${spec.text}!important`}}`,
      ...(key === "chip" ? [`${scope} .tm-chip[aria-pressed="true"]{outline:2px solid ${spec.text};outline-offset:1px}`] : [])];
  }).join("\n");
}

const known = new Map<string, StyleSpec | null>();
export async function loadArtistStyle(id: string) {
  if (known.has(id)) return known.get(id)!;
  const { data, error } = await createClient().rpc("tm_style", { p_id: id });
  if (error) throw new Error(error.message);
  const spec = data ? cleanStyle(data) : null;
  if (spec) known.set(id, spec);
  return spec;
}
export const forgetArtistStyle = (id: string) => known.delete(id);
