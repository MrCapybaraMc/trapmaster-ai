// Interface strings, keyed by the Polish text that the pages render. Text written
// by users (traps, chat, bios) is never translated. Every language is its own
// file and is downloaded only when somebody chooses it; English is the default.
import { addHelperTexts, type HelperKey } from "./helperTexts";

export const LANGUAGES = [
  ["en", "English"], ["pl", "Polski"], ["de", "Deutsch"], ["es", "Español"], ["fr", "Français"], ["uk", "Українська"],
  ["it", "Italiano"], ["pt", "Português"], ["cs", "Čeština"], ["sk", "Slovenčina"], ["nl", "Nederlands"], ["ro", "Română"], ["tr", "Türkçe"],
] as const;

type File = { text: string; helper?: Partial<Record<HelperKey, string>> };
const FILES: Record<string, () => Promise<File>> = {
  en: () => import("./lang/en"),
  de: () => import("./lang/de"),
  es: () => import("./lang/es"),
  fr: () => import("./lang/fr"),
  uk: () => import("./lang/uk"),
  it: () => import("./lang/it"),
  pt: () => import("./lang/pt"),
  cs: () => import("./lang/cs"),
  sk: () => import("./lang/sk"),
  nl: () => import("./lang/nl"),
  ro: () => import("./lang/ro"),
  tr: () => import("./lang/tr"),
};
const ready = new Map<string, Map<string, string>>();
const pairs = (file: File) => file.text.trim().split("\n").map((line) => line.split("|") as [string, string]);

export async function loadLanguage(language: string) {
  const done = ready.get(language);
  if (done) return done;
  const map = new Map<string, string>();
  if (FILES[language]) {
    // Anything a language does not have yet is shown in English.
    const [english, own] = await Promise.all([FILES.en(), FILES[language]()]);
    const translated = new Map(pairs(own));
    for (const [polish, text] of pairs(english)) {
      map.set(polish, translated.get(polish) ?? text);
      // Some pages render English themselves; translate from that as well.
      if (language !== "en" && translated.has(polish) && !map.has(text)) map.set(text, translated.get(polish)!);
    }
    if (own.helper) addHelperTexts(language, own.helper);
  }
  ready.set(language, map);
  return map;
}

// The words of a language that is already loaded.
export const dictionary = (language: string) => ready.get(language) ?? new Map<string, string>();
