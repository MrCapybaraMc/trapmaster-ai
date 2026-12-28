import type { Metadata } from "next";

// The one address search engines should know. Vercel gives the production domain by
// itself, so it becomes trapmasters.pl as soon as that domain is connected there.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const SITE_URL = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? (host ? `https://${host}` : "https://trapmasters.pl"));

// Every public page: its title and description in search results. Also the sitemap.
export const PAGES = {
  "/": ["TrapMasters – trapy i schematy Minecraft (traps & schematics)", "Trapy Minecraft za darmo: schematy .litematic, piston trapy i railguny. Free Minecraft traps and schematics, matched to armour, totems and biome."],
  "/update-1": ["Trapy i schematy Minecraft – biblioteka", "Biblioteka trapów Minecraft z opisami, ocenami i schematami. Filtruj po zbroi, totemach, pullerze, biomie i terenie."],
  "/trapmaster-ai": ["Dobierz trap do przeciwnika – konfigurator", "Wybierz zbroję, totemy, puller, biom i teren, a TrapMasters pokaże pasujące trapy Minecraft."],
  "/update-1/creators": ["Trap Creators – twórcy trapów Minecraft", "Poznaj twórców trapów TrapMasters, ich skiny, kanały i oceny."],
  "/update-1/designers": ["Trap Designers – autorzy trapów Minecraft", "Znani autorzy trapów Minecraft, których trapy są na TrapMasters: skiny, kanały i opisy."],
  "/update-1/stats": ["Rankingi trapów i twórców Minecraft", "Najlepiej oceniane i najczęściej pobierane trapy Minecraft oraz rankingi społeczności TrapMasters."],
  "/update-1/opinions": ["Opinie o TrapMasters", "Przeczytaj opinie graczy o TrapMasters i dodaj własną."],
  "/capybarasmp": ["CapybarasSMP – polski serwer Minecraft Lifesteal SMP", "Polski serwer Minecraft Lifesteal SMP z kapibarami, zrzutami i karnetem. IP: CapybarasSmp.pl"],
  "/forum": ["Forum TrapMasters – społeczność Minecraft", "Forum graczy Minecraft: pytania o trapy, schematy i redstone."],
  "/ogloszenia": ["Ogłoszenia TrapMasters", "Najnowsze ogłoszenia społeczności TrapMasters."],
  "/regulamin": ["Regulamin i prywatność – TrapMasters", "Zasady strony TrapMasters oraz co strona zapisuje i kto to widzi."],
  "/aktualizacje": ["Aktualizacje TrapMasters", "Nowe funkcje i zmiany na stronie TrapMasters."],
} as const;

export function pageMeta(path: keyof typeof PAGES): Metadata {
  const [title, description] = PAGES[path];
  return { title, description, openGraph: { title, description, url: path, siteName: "TrapMasters", type: "website", images: "/og.jpg" } };
}
