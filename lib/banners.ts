// The ready banners of an account; an own picture lies on top of them.
export const BANNERS: Record<string, string> = {
  dripstone: "linear-gradient(135deg,#3b0a0a,#7f1d1d 45%,#140809)",
  lava: "linear-gradient(135deg,#7c2d12,#dc2626 50%,#450a0a)",
  obsidian: "linear-gradient(135deg,#000,#1c0b12 60%,#3b0764)",
};
export const bannerStyle = (key: string | null | undefined, url: string | null | undefined): React.CSSProperties =>
  url && /^https:\/\/[a-z0-9]+\.supabase\.co\//.test(url) ? { background: `url("${url}") center/cover`, imageRendering: "pixelated" } : { background: BANNERS[key ?? ""] ?? BANNERS.dripstone };
