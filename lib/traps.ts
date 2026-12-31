export const ARMORS = ["Diax zbroja 4/3", "Diax bez enchantów", "Netherite 4/3"] as const;
export const SERVERS = ["Hoplite"] as const;
export const TRAP_TYPES = [
  ["standard", "Standardowy"],
  ["piston", "Piston trap"],
  ["railgun", "Railgun"],
] as const;

// Where the trap stands. The keys are also the block sets of the 3D preview.
export const BIOMES = [
  ["plains", "Równiny"], ["forest", "Las"], ["taiga", "Tajga"], ["snow", "Śnieg"], ["desert", "Pustynia"], ["savanna", "Sawanna"], ["jungle", "Dżungla"],
  ["swamp", "Bagno"], ["badlands", "Badlands"], ["cherry", "Wiśniowy gaj"], ["ocean", "Ocean"], ["caves", "Jaskinie"], ["nether", "Nether"], ["end", "End"],
] as const;
export const TERRAINS = [["flat", "Płaski"], ["hills", "Pagórki"], ["slope", "Strome zbocze"], ["underground", "Pod ziemią"], ["water", "Na wodzie"], ["sky", "W powietrzu"]] as const;
export const PLACES = [["structure", "W strukturze"], ["build", "Autorska budowla"], ["fakebase", "Fake baza"], ["open", "Otwarty teren"]] as const;
// [selection key, column on the trap, label, "any" label, options]
export const WHERE = [
  ["biome", "biomes", "Biom", "Każdy biom", BIOMES],
  ["terrain", "terrains", "Teren", "Każdy teren", TERRAINS],
  ["place", "places", "Miejsce", "Każde miejsce", PLACES],
] as const;

export type Fit = "any" | "yes" | "no";
export const FIT_KEYS = [
  ["puller", "Puller"],
  ["totems", "Totemy"],
  ["feather", "Feather Falling"],
] as const;
export type FitKey = (typeof FIT_KEYS)[number][0];

export type Selection = { armor: string; puller: Fit; totems: Fit; feather: Fit; biome: string; terrain: string; place: string };
export const ANY_SELECTION: Selection = { armor: "", puller: "any", totems: "any", feather: "any", biome: "", terrain: "", place: "" };

// Extra text that is shown only for matching items.
export type Variant = { armor: string[]; puller: Fit; totems: Fit; feather: Fit; text: string };

export type Attachment = { path: string; name: string; size: number };
export const MAX_FILES = 10;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export type Trap = {
  attachments?: Attachment[];
  // Set only for visitors without an account, who never receive file paths.
  has_files?: boolean;
  id: string;
  title: string;
  description: string;
  summary: string;
  instructions: string;
  video_url: string | null;
  extra_video_url: string | null;
  schematic_url: string | null;
  schematic_path: string | null;
  armor_types: string[];
  puller_fit: Fit;
  totems_fit: Fit;
  feather_fit: Fit;
  servers: string[];
  biomes?: string[];
  terrains?: string[];
  places?: string[];
  trap_type: string;
  collection: "traps" | "library" | "backup" | "open";
  // The picture of a trap from the open library.
  image_url?: string | null;
  author_name: string;
  author_user_id: string | null;
  designer_id?: string | null;
  // The nick of the account that added the trap, when that person wants it shown.
  show_uploader?: boolean;
  uploader_name?: string | null;
  dynamic_description: boolean;
  variants: Variant[];
  created_by: string;
  created_at: string;
};

const fitOk = (wanted: Fit, chosen: Fit) => wanted === "any" || chosen === "any" || wanted === chosen;

export function trapMatches(trap: Trap, chosen: Selection) {
  return (
    (!chosen.armor || !trap.armor_types?.length || trap.armor_types.includes(chosen.armor)) &&
    fitOk(trap.puller_fit, chosen.puller) &&
    fitOk(trap.totems_fit, chosen.totems) &&
    fitOk(trap.feather_fit, chosen.feather) &&
    WHERE.every(([key, column]) => !chosen[key] || !trap[column]?.length || trap[column].includes(chosen[key]))
  );
}

// A variant applies only when every condition it sets is actually selected.
export function variantTexts(trap: Trap, chosen: Selection) {
  if (!trap.dynamic_description) return [];
  return (trap.variants ?? [])
    .filter(
      (variant) =>
        (!variant.armor?.length || variant.armor.includes(chosen.armor)) &&
        FIT_KEYS.every(([key]) => variant[key] === "any" || variant[key] === chosen[key]),
    )
    .map((variant) => variant.text);
}

export const safeUrl = (value: string | null | undefined) =>
  value && /^https?:\/\//i.test(value) ? value : null;
