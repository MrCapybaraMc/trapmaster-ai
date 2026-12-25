// Links are only rendered when they are https and point at the right service.
export const SOCIALS = [
  { key: "youtube", label: "YouTube", icon: "▶", hosts: ["youtube.com", "youtu.be"] },
  { key: "tiktok", label: "TikTok", icon: "♪", hosts: ["tiktok.com"] },
  { key: "twitch", label: "Twitch", icon: "🎮", hosts: ["twitch.tv"] },
  { key: "instagram", label: "Instagram", icon: "📸", hosts: ["instagram.com"] },
  { key: "x", label: "X", icon: "✕", hosts: ["x.com", "twitter.com"] },
  { key: "kick", label: "Kick", icon: "⚡", hosts: ["kick.com"] },
  { key: "github", label: "GitHub", icon: "⌨", hosts: ["github.com"] },
  { key: "website", label: "Strona WWW", icon: "🌐", hosts: [] as string[] },
] as const;

export function socialUrl(value: string | undefined, hosts: readonly string[]) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.replace(/^www\./, "");
    return !hosts.length || hosts.some((h) => host === h || host.endsWith(`.${h}`)) ? url.href : null;
  } catch {
    return null;
  }
}

const NICK = /^[A-Za-z0-9_]{3,16}$/;
// mc-heads.net looks the skin up by Minecraft nick, so nothing has to be uploaded.
export const skinHead = (nick: string | null | undefined, size = 96) => (nick && NICK.test(nick) ? `https://mc-heads.net/head/${nick}/${size}` : null);
export const skinBody = (nick: string | null | undefined) => (nick && NICK.test(nick) ? `https://mc-heads.net/body/${nick}/220` : null);
export const skinFile = (nick: string | null | undefined) => (nick && NICK.test(nick) ? `https://mc-heads.net/download/${nick}` : null);
