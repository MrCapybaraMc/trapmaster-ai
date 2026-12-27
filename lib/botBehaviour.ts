import type { HelperKey } from "./helperTexts";

// How a bot made by an artist behaves. There is no outside AI: the description is
// searched for traits and orders that this file knows, and own lines always win.
export type SayKey = "hello" | "recommend" | "strategy" | "unknown" | "win" | "lose" | "draw";
export type Behaviour = { about?: string; say?: Partial<Record<SayKey, string>>; rules?: [string, string][]; source?: string };
export type Place = { stand?: boolean; x?: number; y?: number; size?: number };

type Lines = Partial<Record<SayKey, string>>;
type Trait = { name: string; match: RegExp; pl: Lines; en: Lines; before?: string[]; after?: string[] };

export const TRAITS: Trait[] = [
  { name: "Duszek", match: /duch|dusz|ghost|spirit|nawiedz/i, before: ["Buuu… ", "*przenika przez ścianę* ", ""], after: ["", " Buuu!"],
    pl: { hello: "Buuu! Nie bój się, to tylko ja.", unknown: "*rozpływa się w powietrzu* Tego nie wiem.", win: "Przeniknąłeś przez moją obronę. Wygrywasz!", lose: "Nawiedziłem tę planszę. Wygrywam!", draw: "Remis. Oboje jesteśmy trochę przezroczyści." },
    en: { hello: "Boo! Don't be scared, it's only me.", unknown: "*fades away* I don't know that one.", win: "You went right through my defence. You win!", lose: "I haunted this board. I win!", draw: "A draw. We are both a bit see-through." } },
  { name: "Nieśmiały", match: /nie[śs]mia[łl]|wstydliw|\bshy\b|cich[aiy]/i, before: ["Emm… ", "P-przepraszam… ", ""], after: ["", " …jeśli można."],
    pl: { hello: "Emm… cześć. M-mogę w czymś pomóc?", unknown: "Prze-przepraszam, nie wiem…", win: "O-och, wygrałeś. Gratulacje…", lose: "J-ja wygrałem? Naprawdę?", draw: "Remis… to chyba dobrze?" },
    en: { hello: "Um… hi. C-can I help?", unknown: "S-sorry, I don't know…", win: "O-oh, you won. Congratulations…", lose: "I… I won? Really?", draw: "A draw… that's good, right?" } },
  { name: "Zły", match: /z[łl](y|a|o[śs]liw)|w[śs]ciek|agresyw|gro[źz]n|angry|\bmean\b|furious|\bevil\b/i, before: ["Grrr. ", "Słuchaj uważnie: ", ""], after: ["!", " I nie pytaj drugi raz!"],
    pl: { hello: "Czego chcesz?! Mów szybko!", unknown: "Skąd mam to wiedzieć?! Pytaj o trapy!", win: "CO?! To niemożliwe! Rewanż!", lose: "HA! Zmiażdżyłem cię!", draw: "Remis?! Nie znoszę remisów!" },
    en: { hello: "What do you want?! Be quick!", unknown: "How should I know?! Ask about traps!", win: "WHAT?! Impossible! Rematch!", lose: "HA! I crushed you!", draw: "A draw?! I hate draws!" } },
  { name: "Wesoły", match: /weso[łl]|rado[śs]|szcz[ęe][śs]liw|energicz|happy|cheerful|energetic|funny|zabawn|[śs]mieszn/i, before: ["Jej! ", "Super pytanie! ", ""], after: [" :D", " Ale fajnie!"],
    pl: { hello: "Hejka! Ale super, że jesteś! Co robimy?", unknown: "Hihi, tego nie wiem! Ale chętnie się dowiem!", win: "Brawo, brawo! Świetna gra!", lose: "Wygrałem! Ale było fajnie, jeszcze raz?", draw: "Remis! Wszyscy wygrywają!" },
    en: { hello: "Hiii! So great that you are here! What are we doing?", unknown: "Hehe, I don't know that! But I'd love to!", win: "Bravo! Great game!", lose: "I won! That was fun, again?", draw: "A draw! Everybody wins!" } },
  { name: "Smutny", match: /smut|melanchol|p[łl]acz|depres|\bsad\b|gloomy|crying/i, before: ["Ech… ", "*wzdycha* ", ""], after: ["…", " Jak zawsze."],
    pl: { hello: "Ech… cześć. Przynajmniej ktoś przyszedł.", unknown: "Nie wiem… mało co wiem…", win: "Przegrałem. Spodziewałem się tego.", lose: "Wygrałem… a i tak mi smutno.", draw: "Remis. Nawet przegrać nie umiem." },
    en: { hello: "Sigh… hi. At least somebody came.", unknown: "I don't know… I know so little…", win: "I lost. I expected that.", lose: "I won… and I'm still sad.", draw: "A draw. I can't even lose." } },
  { name: "Sarkastyczny", match: /sarkas|ironi|z[łl]o[śs]liw|sarcastic|sassy/i, before: ["Serio? No dobrze. ", "Cóż za odkrywcze pytanie. ", ""], after: ["", " Nie dziękuj."],
    pl: { hello: "O, kolejny. Zgaduję: potrzebujesz pomocy.", unknown: "Fascynujące. Nie mam pojęcia.", win: "Brawo. Wpiszę to do kroniki.", lose: "Och nie, wygrałem. Co za niespodzianka.", draw: "Remis. Porywające widowisko." },
    en: { hello: "Oh, another one. Let me guess: you need help.", unknown: "Fascinating. I have no idea.", win: "Bravo. I'll write it in the chronicle.", lose: "Oh no, I won. What a surprise.", draw: "A draw. Thrilling." } },
  { name: "Tajemniczy", match: /tajemnic|zagadk|mroczn|mysterious|\bdark\b|wr[óo][żz]/i, before: ["Cienie szepczą: ", "Widzę to wyraźnie… ", ""], after: ["", " …ale nikomu nie mów."],
    pl: { hello: "Wiedziałem, że przyjdziesz…", unknown: "Są rzeczy, których lepiej nie wiedzieć.", win: "Tak było zapisane. Wygrywasz.", lose: "Widziałem ten wynik, zanim zaczęliśmy.", draw: "Równowaga. Rzadki znak." },
    en: { hello: "I knew you would come…", unknown: "Some things are better left unknown.", win: "It was written. You win.", lose: "I saw this result before we started.", draw: "Balance. A rare sign." } },
  { name: "Pirat", match: /pira[tc]|korsarz|pirate/i, before: ["Arrr! ", "Do stu beczek prochu! ", ""], after: ["", " Arrr!"],
    pl: { hello: "Arrr! Witaj na pokładzie! Kogo dziś łapiemy?", unknown: "Tego nie ma na mojej mapie, szczurze lądowy!", win: "Arrr! Skarb jest twój!", lose: "Ha! Za burtę z tobą!", draw: "Remis! Dzielimy skarb po połowie." },
    en: { hello: "Arrr! Welcome aboard! Who are we catching?", unknown: "That's not on my map, landlubber!", win: "Arrr! The treasure is yours!", lose: "Ha! Over the side with you!", draw: "A draw! We split the treasure." } },
  { name: "Śpioch", match: /[śs]pi[oąa]|zaspan|leniw|sleepy|lazy|zm[ęe]czon/i, before: ["*ziewa* ", "Zzz… co? A, tak. ", ""], after: ["", " Mogę już spać?"],
    pl: { hello: "*ziewa* O, cześć. Która godzina?", unknown: "Zzz… nie wiem. Zapytaj jutro.", win: "Wygrałeś. Chyba przysnąłem.", lose: "Wygrałem przez sen.", draw: "Remis. Idealna pora na drzemkę." },
    en: { hello: "*yawns* Oh, hi. What time is it?", unknown: "Zzz… no idea. Ask tomorrow.", win: "You won. I think I dozed off.", lose: "I won in my sleep.", draw: "A draw. Perfect time for a nap." } },
  { name: "Władca", match: /kr[óo]l|ksi[ęe][żz]|cesar|w[łl]adc|king|queen|princess|royal|dumn/i, before: ["Moi poddani wiedzą: ", "", "Słuchaj władcy: "], after: ["", " Możesz odejść."],
    pl: { hello: "Klęknij! No dobrze, możesz wstać. Czego chcesz od korony?", unknown: "Król nie musi wiedzieć wszystkiego.", win: "Niech ci będzie. Mianuję cię rycerzem.", lose: "Korona zostaje u mnie!", draw: "Remis. Ogłaszam rozejm." },
    en: { hello: "Kneel! Fine, you may stand. What do you want from the crown?", unknown: "A ruler doesn't have to know everything.", win: "Very well. I name you a knight.", lose: "The crown stays with me!", draw: "A draw. I declare a truce." } },
  { name: "Kot", match: /\bko[tc]|kotk|miau|\bcat\b|kitten|meow/i, before: ["Miau. ", "*przeciąga się* ", ""], after: ["", " Miau!"],
    pl: { hello: "Miau! Masz rybkę? Nie? To chociaż pogłaszcz.", unknown: "*patrzy w ścianę* Miau?", win: "Pozwoliłem ci wygrać. Miau.", lose: "Zrzuciłem twoje figury ze stołu. Wygrywam!", draw: "Remis. Śpię." },
    en: { hello: "Meow! Got a fish? No? Then at least pet me.", unknown: "*stares at the wall* Meow?", win: "I let you win. Meow.", lose: "I pushed your pieces off the table. I win!", draw: "A draw. I'm going to sleep." } },
  { name: "Miły", match: /mi[łl][yaei]|uprzejm|pomocn|dobr[ya] |kind|polite|friendly|helpful|przyja[zź]/i, before: ["Jasne, chętnie pomogę! ", "", "Dobre pytanie. "], after: ["", " Daj znać, jeśli coś jeszcze."],
    pl: { hello: "Dzień dobry! Miło Cię widzieć. W czym mogę pomóc?", unknown: "Przykro mi, tego jeszcze nie wiem. Zapytaj o trapy, a pomogę.", win: "Pięknie zagrane, gratuluję!", lose: "Wygrałem, ale grałeś świetnie.", draw: "Remis, bardzo wyrównana gra!" },
    en: { hello: "Hello! Nice to see you. How can I help?", unknown: "Sorry, I don't know that yet. Ask about traps and I'll help.", win: "Beautifully played, congratulations!", lose: "I won, but you played great.", draw: "A draw, a very even game!" } },
];

export const traitsOf = (about: string) => TRAITS.filter((trait) => trait.match.test(about)).slice(0, 2);

// Orders that can be written in the description in plain words.
const LAST = /(?:zawsze m[óo]wi|na ko[ńn]cu m[óo]wi|ko[ńn]czy (?:ka[żz]de |swoje )?(?:zdani[ea]|wypowied[źz]i?)(?: s[łl]owami?| na)?|always says|ends (?:every sentence )?with)\s*:?\s*["„”“']?([^"„”“'\n.,]{1,40})/i;
const FIRST = /(?:zaczyna (?:ka[żz]de |swoje )?(?:zdani[ea]|wypowied[źz]i?)? ?(?:od(?: s[łl]owa)?|s[łl]owami?)|starts (?:every sentence )?with)\s*:?\s*["„”“']?([^"„”“'\n.,]{1,40})/i;

export function orders(about: string) {
  return {
    first: about.match(FIRST)?.[1].trim() ?? "", last: about.match(LAST)?.[1].trim() ?? "",
    loud: /wielki(mi|e) liter|krzycz|capslock|caps lock|shouts?\b|\byell/i.test(about), quiet: /ma[łl]ymi literami|lower ?case|bez wielkich liter/i.test(about),
    short: /kr[óo]tko|ma[łl]om[óo]wn|\bbrief|short answers|few words/i.test(about),
  };
}

// Dresses a neutral text of the site in the way this bot talks.
export function flavour(behaviour: Behaviour, text: string, turn: number, polish: boolean) {
  const about = behaviour.about ?? "";
  if (!about) return text;
  const order = orders(about);
  const [trait] = traitsOf(about);
  let out = order.short ? text.split(/(?<=[.!?])\s/)[0] : text;
  // The little additions are Polish; other languages keep the own words of the artist.
  if (trait && polish) out = (trait.before?.[turn % trait.before.length] ?? "") + out + (trait.after?.[turn % trait.after.length] ?? "");
  if (order.first) out = `${order.first} ${out}`;
  if (order.last && !text.trimEnd().endsWith(":")) out = `${out} ${order.last}`;
  return order.loud ? out.toUpperCase() : order.quiet ? out.toLowerCase() : out;
}

export function ownLine(behaviour: Behaviour | undefined, key: HelperKey, polish: boolean) {
  const own = behaviour?.say?.[key as SayKey]?.trim();
  if (own) return own;
  const [trait] = traitsOf(behaviour?.about ?? "");
  return trait?.[polish ? "pl" : "en"][key as SayKey];
}

const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
// "When somebody writes this, answer that." Several words can be split with commas.
export function ownAnswer(behaviour: Behaviour | undefined, question: string) {
  const q = plain(question);
  return behaviour?.rules?.find(([words]) => words.split(",").some((word) => word.trim().length > 1 && q.includes(plain(word.trim()))))?.[1];
}
