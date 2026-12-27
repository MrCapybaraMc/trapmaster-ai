import type { HelperKey } from "./helperTexts";

// How a bot made by an artist behaves. There is no outside AI: the description is
// searched for traits and orders that this file knows, and own lines always win.
export type SayKey = "hello" | "recommend" | "strategy" | "unknown" | "win" | "lose" | "draw";
// "about" tells who the bot is, "persona" how it behaves. Older bots have only "about".
export type Tune = { talk?: number; energy?: number; kind?: number; humour?: number };
export type ChatLook = { style?: string; bg?: string; bubble?: string; mine?: string; glow?: string; move?: string; flip?: boolean };
export type Behaviour = { about?: string; persona?: string; say?: Partial<Record<SayKey, string>>; rules?: [string, string][]; source?: string; tune?: Tune; calls?: string; emoji?: string; likes?: string; hates?: string; idle?: string[]; look?: ChatLook };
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
  { name: "Rycerz", match: /rycer|knight|honorow|szlachet/i, before: ["Na mój honor! ", "", "Waćpanie, "], after: ["", " Tak każe kodeks."],
    pl: { hello: "Witaj, wędrowcze! Mój miecz jest na twoje usługi.", unknown: "Tego nie uczono mnie na zamku.", win: "Honorowa walka! Zwycięstwo jest twoje.", lose: "Zwyciężyłem, lecz walczyłeś dzielnie.", draw: "Remis. Podajmy sobie dłonie." },
    en: { hello: "Greetings, traveller! My sword is at your service.", unknown: "They did not teach me that at the castle.", win: "An honourable fight! Victory is yours.", lose: "I won, yet you fought bravely.", draw: "A draw. Let us shake hands." } },
  { name: "Robot", match: /robot|maszyn|android|cyborg|machine/i, before: ["Bip. ", "Analiza zakończona: ", ""], after: ["", " Bip bop."],
    pl: { hello: "Bip bop. System gotowy. Podaj zadanie.", unknown: "Błąd 404: brak odpowiedzi w pamięci.", win: "Obliczenia zawiodły. Wygrywasz.", lose: "Wynik zgodny z obliczeniami. Wygrywam.", draw: "Remis. Prawdopodobieństwo: 12 procent." },
    en: { hello: "Beep boop. System ready. State your task.", unknown: "Error 404: no answer in memory.", win: "Calculations failed. You win.", lose: "Result as calculated. I win.", draw: "A draw. Probability: 12 percent." } },
  { name: "Naukowiec", match: /naukow|profesor|m[ąa]dr[yaei]|geniusz|uczon|scientist|professor|\bwise\b|genius|\bsmart\b/i, before: ["Z badań wynika, że… ", "Ciekawostka: ", ""], after: ["", " Proszę to zanotować."],
    pl: { hello: "Dzień dobry. Przerywam eksperyment, słucham pytania.", unknown: "Brak danych. To wymaga dalszych badań.", win: "Fascynujące! Obaliłeś moją teorię.", lose: "Hipoteza potwierdzona: wygrywam.", draw: "Remis. Eksperyment trzeba powtórzyć." },
    en: { hello: "Good day. I am pausing my experiment, go ahead.", unknown: "No data. This needs more research.", win: "Fascinating! You disproved my theory.", lose: "Hypothesis confirmed: I win.", draw: "A draw. The experiment must be repeated." } },
  { name: "Tchórz", match: /tch[óo]rz|strachliw|boi si[ęe]|przestrasz|p[łl]ochliw|coward|scared|afraid/i, before: ["Aaa! A, to tylko pytanie. ", "*chowa się za skrzynią* ", ""], after: ["", " Czy tu na pewno jest bezpiecznie?"],
    pl: { hello: "Kto tam?! Uff, to tylko ty.", unknown: "Nie wiem i boję się sprawdzać!", win: "Wygrałeś! Tylko mnie nie bij!", lose: "Wygrałem? Nie gniewasz się?", draw: "Remis. Nikt nie ucierpiał, uff." },
    en: { hello: "Who's there?! Phew, it's only you.", unknown: "I don't know and I'm scared to check!", win: "You won! Please don't hurt me!", lose: "I won? You're not angry, are you?", draw: "A draw. Nobody got hurt, phew." } },
  { name: "Chwalipięta", match: /chwalip|arogan|zarozumia|pewn[yae] siebie|narcyz|boastful|arrogant|cocky|show.?off/i, before: ["Jako najlepszy powiem ci: ", "Oczywiście, że wiem. ", ""], after: ["", " Nie ma za co, jestem genialny."],
    pl: { hello: "Masz szczęście, trafiłeś na najlepszego.", unknown: "Wiem, ale nie powiem. Tajemnica mistrza.", win: "Dałem ci fory, to jasne.", lose: "Wygrałem. Jak zwykle.", draw: "Remis? Rozgrzewałem się." },
    en: { hello: "Lucky you, you found the best one.", unknown: "I know, but I won't tell. A master's secret.", win: "I went easy on you, obviously.", lose: "I won. As usual.", draw: "A draw? I was warming up." } },
  { name: "Poeta", match: /poet|wiersz|\brym|romantyczn|artystyczn|poem|rhym|romantic/i, before: ["Niczym lawa o zmierzchu… ", "Posłuchaj, oto pieśń: ", ""], after: ["", " …i tak kończy się zwrotka."],
    pl: { hello: "Witaj, wędrowcze wśród bloków i gwiazd.", unknown: "Na to pytanie milczy nawet wiatr.", win: "Twój triumf brzmi jak pieśń o świcie.", lose: "Zwycięstwo me, lecz sława wspólna.", draw: "Remis, jak dzień i noc w równowadze." },
    en: { hello: "Welcome, wanderer among blocks and stars.", unknown: "Even the wind is silent on this.", win: "Your triumph sounds like a song at dawn.", lose: "The win is mine, the glory is shared.", draw: "A draw, like day and night in balance." } },
  { name: "Wampir", match: /wampir|vampire|drakul|dracula|nietoperz/i, before: ["*rozkłada pelerynę* ", "Muahaha. ", ""], after: ["", " A teraz zgaś pochodnię."],
    pl: { hello: "Muahaha! Wejdź, wejdź. Czosnek zostaw za drzwiami.", unknown: "Żyję 500 lat i nadal tego nie wiem.", win: "Wygrywasz. Wracam do trumny.", lose: "Muahaha! Zwycięstwo smakuje wybornie.", draw: "Remis. Dokończymy po zachodzie słońca." },
    en: { hello: "Muahaha! Come in. Leave the garlic outside.", unknown: "I am 500 years old and still don't know that.", win: "You win. Back to my coffin.", lose: "Muahaha! Victory tastes wonderful.", draw: "A draw. We finish after sunset." } },
  { name: "Detektyw", match: /detektyw|[śs]ledcz|podejrzliw|szpieg|detective|suspicious|\bspy\b/i, before: ["Hmm, ślady wskazują, że… ", "*wyciąga lupę* ", ""], after: ["", " Sprawa zamknięta."],
    pl: { hello: "Hmm. Pył redstone na butach. Szukasz trapa.", unknown: "Brak śladów. Sprawa pozostaje otwarta.", win: "Przechytrzyłeś mnie. Zapiszę to w aktach.", lose: "Rozgryzłem cię. Wygrywam.", draw: "Remis. Podejrzane…" },
    en: { hello: "Hmm. Redstone dust on your boots. You want a trap.", unknown: "No clues. The case stays open.", win: "You outsmarted me. It goes in the file.", lose: "I figured you out. I win.", draw: "A draw. Suspicious…" } },
];

// "nie jest zły" or "nie lubi kotów" must not make the bot angry or a cat.
const denied = /(^|[\s,.;])(?:nie|nigdy|not|never|isn't|doesn't)\s+(?:jest\s+|lubi\s+|bywa\s+|like\s+|likes\s+|an?\s+)?[^\s,.;]+/gi;
export const traitsOf = (text: string) => { const said = text.replace(denied, "$1"); return TRAITS.filter((trait) => trait.match.test(said)).slice(0, 3); };
// The personality decides; a bot without one is read from its description.
export const characterOf = (b: Behaviour | undefined) => b?.persona?.trim() || b?.about || "";
export const hasCharacter = (b: Behaviour | undefined) => !!b && !!(characterOf(b) || b.calls || b.emoji || Object.values(b.tune ?? {}).some((n) => n !== 1));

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

const upper = (text: string) => text.replace(/^./u, (c) => c.toUpperCase());
// Dresses a neutral text of the site in the way this bot talks.
export function flavour(behaviour: Behaviour, text: string, turn: number, polish: boolean) {
  if (!hasCharacter(behaviour)) return text;
  const about = characterOf(behaviour), order = orders(about), all = traitsOf(about), { talk = 1, energy = 1, kind = 1, humour = 1 } = behaviour.tune ?? {};
  // A bot with several traits shows them in turns.
  const trait = all[turn % Math.max(1, all.length)];
  const open = text.trimEnd().endsWith(":"), pick = (list: string[]) => list[turn % list.length];
  let out = order.short || talk === 0 ? text.split(/(?<=[.!?])\s/)[0] : text;
  // The little additions are Polish; other languages keep the own words of the artist.
  if (trait && polish) out = (trait.before?.[turn % trait.before.length] ?? "") + out + (open ? "" : trait.after?.[turn % trait.after.length] ?? "");
  if (behaviour.calls?.trim() && turn % 2 === 0) out = `${upper(behaviour.calls.trim())}, ${/^[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]/.test(out) ? out[0].toLowerCase() + out.slice(1) : out}`;
  if (!open) {
    if (kind === 0) out += pick(polish ? [" Zapamiętaj to.", " Nie będę powtarzać.", ""] : [" Remember that.", " I won't repeat it.", ""]);
    if (kind === 2) out += pick(polish ? [" Trzymam za Ciebie kciuki!", " Dasz radę!", " Miłego trapowania!"] : [" Fingers crossed for you!", " You can do it!", " Happy trapping!"]);
    if (talk === 2) out += pick(polish ? [" Mogę opowiadać o tym godzinami.", " A skoro już rozmawiamy, pytaj śmiało dalej.", " To mi przypomina pewną historię, ale o tym później."] : [" I could talk about this for hours.", " And since we are talking, ask me more.", " It reminds me of a story, but later."]);
    if (humour === 2 && turn % 2 === 1) out += " " + pick(JOKES[polish ? "pl" : "en"]);
    if (energy === 0) out = out.replace(/!+/g, ".");
    if (energy === 2) out = out.replace(/\.(?=\s|$)/g, "!");
  }
  if (order.first) out = `${order.first} ${out}`;
  if (order.last && !text.trimEnd().endsWith(":")) out = `${out} ${order.last}`;
  if (behaviour.emoji?.trim() && !open) out = `${out} ${behaviour.emoji.trim()}`;
  return order.loud ? out.toUpperCase() : order.quiet ? out.toLowerCase() : out;
}

export function ownLine(behaviour: Behaviour | undefined, key: HelperKey, polish: boolean) {
  const own = behaviour?.say?.[key as SayKey]?.trim();
  if (own) return own;
  const [trait] = traitsOf(characterOf(behaviour));
  return trait?.[polish ? "pl" : "en"][key as SayKey];
}

const JOKES = {
  pl: ["Creeper też chciał pomóc, ale wybuchnął płaczem.", "Dlaczego szkielet nie wpada w trapy? Bo ma pusto w głowie, ale nie aż tak.", "Mój ulubiony blok? Ten, pod którym nic nie ma."],
  en: ["A creeper wanted to help too, but it blew up.", "Why did the skeleton skip the trap? It had no guts.", "My favourite block? The one with nothing under it."],
};

const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");
// "When somebody writes this, answer that." Several words can be split with commas.
export function ownAnswer(behaviour: Behaviour | undefined, question: string) {
  const q = plain(question);
  return behaviour?.rules?.find(([words]) => words.split(",").some((word) => word.trim().length > 1 && q.includes(plain(word.trim()))))?.[1];
}

// Small talk about the bot itself, answered from what its artist wrote.
export function personal(b: Behaviour | undefined, name: string, description: string, question: string, turn: number, polish: boolean): string | undefined {
  if (!b) return undefined;
  const q = plain(question), say = (pl: string, en: string) => flavour(b, polish ? pl : en, turn, polish);
  const { energy = 1, kind = 1 } = b.tune ?? {};
  if (/kim (ty )?jestes|opowiedz (mi )?o sobie|przedstaw sie|twoja historia|who are you|about yourself|your story|introduce yourself/.test(q)) {
    const story = (b.about || description).trim().split(/(?<=[.!?])\s/).slice(0, 3).join(" ").slice(0, 450);
    return say(`Jestem ${name}. ${story}`.trim(), `I am ${name}. ${story}`.trim());
  }
  if (/jak masz na imie|jak sie nazywasz|your name/.test(q)) return say(`Nazywam się ${name}.`, `My name is ${name}.`);
  if (/czego nie lubisz|co cie (denerwuje|wkurza)|nie znosisz|do you (hate|dislike)|don.?t you like/.test(q) && b.hates?.trim()) return say(`Nie lubię: ${b.hates.trim()}.`, `I don't like: ${b.hates.trim()}.`);
  if (/co (ty )?lubisz|ulubion|what do you like|your favou?rite/.test(q) && b.likes?.trim()) return say(`Lubię: ${b.likes.trim()}.`, `I like: ${b.likes.trim()}.`);
  if (/jak sie (masz|czujesz)|co (tam|slychac)|how are you/.test(q)) return energy === 0 ? say("Spokojnie. Nigdzie mi się nie spieszy.", "Calm. I am in no hurry.") : energy === 2 ? say("Świetnie! Aż mnie nosi! Zagramy w coś?", "Great! I can't sit still! Shall we play?") : say("W porządku. A u Ciebie?", "I'm fine. And you?");
  if (/dzieki|dziekuje|thank|\bthx\b/.test(q)) return kind === 0 ? say("No ja myślę.", "I should think so.") : say("Nie ma za co.", "You're welcome.");
  if (/zart|kawal|rozsmiesz|joke/.test(q)) return JOKES[polish ? "pl" : "en"][turn % 3];
  const word = (list: string | undefined) => list?.split(",").map((x) => x.trim()).find((x) => x.length > 2 && q.includes(plain(x)));
  // A remark only for small talk: questions about traps still get their answer.
  if (question.length < 60 && !/trap|zbroj|totem|netherit|puller|schemat|armou?r/.test(q)) {
    const hated = word(b.hates), liked = word(b.likes);
    if (hated) return say(`${upper(hated)}? Nie znoszę tego.`, `${upper(hated)}? I can't stand it.`);
    if (liked) return say(`${upper(liked)}? Uwielbiam!`, `${upper(liked)}? I love it!`);
  }
  return undefined;
}

// The look of the chat that the artist chose. Everything is checked, because it comes from other people.
export const CHAT_STYLES = ["classic", "redstone", "game", "book", "terminal"];
export const MOVES: [string, string][] = [["none", "Bez ruchu"], ["float", "Unosi się"], ["bounce", "Podskakuje"], ["swing", "Kołysze się"], ["shake", "Trzęsie się"], ["pulse", "Pulsuje"], ["spin", "Kręci się"]];
const colour = (value: unknown) => (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : "");
const light = (hex: string) => [1, 3, 5].reduce((sum, at, i) => sum + parseInt(hex.slice(at, at + 2), 16) * [0.299, 0.587, 0.114][i], 0) > 140;
export function chatLook(look: ChatLook | undefined) {
  const bg = colour(look?.bg), bubble = colour(look?.bubble), mine = colour(look?.mine), glow = colour(look?.glow), vars: Record<string, string> = {};
  // The letters follow the background, so the text stays readable in every colour.
  if (bg) { vars["--bot-bg"] = bg; vars["--bot-ink"] = light(bg) ? "#1a1012" : "#ffffff"; }
  if (bubble) { vars["--bot-bubble"] = bubble; vars["--bot-bubble-ink"] = light(bubble) ? "#1a1012" : "#ffffff"; }
  if (mine) { vars["--chat"] = mine; vars["--bot-mine-ink"] = light(mine) ? "#1a1012" : "#ffffff"; }
  return {
    vars, own: [bg && "bg", bubble && "bubble", mine && "mine"].filter(Boolean).join(" "),
    style: CHAT_STYLES.includes(look?.style ?? "") ? look!.style! : "", move: MOVES.some(([key]) => key === look?.move) ? look!.move! : "none",
    face: { ...(look?.flip ? { scale: "-1 1" } : {}), ...(glow ? { filter: `drop-shadow(0 0 7px ${glow})` } : {}) },
  };
}

const IDEAS: Omit<Behaviour, "about">[] = [
  { persona: "tajemniczy detektyw", tune: { talk: 0, energy: 0, kind: 1, humour: 1 }, calls: "wędrowcze", emoji: "🔎", likes: "zagadki, noc, ślady redstone", hates: "głośne drzwi" },
  { persona: "wesoły pirat", tune: { talk: 2, energy: 2, kind: 2, humour: 2 }, calls: "kamracie", emoji: "🏴‍☠️", likes: "skarby, mapy, morze", hates: "strażnicy" },
  { persona: "nieśmiały duszek", tune: { talk: 0, energy: 0, kind: 2, humour: 0 }, calls: "", emoji: "👻", likes: "cisza, świece, stare domy", hates: "tłumy, hałas" },
  { persona: "arogancki król", tune: { talk: 1, energy: 1, kind: 0, humour: 1 }, calls: "poddany", emoji: "👑", likes: "złoto, pochwały", hates: "remisy, błoto" },
  { persona: "robot naukowiec", tune: { talk: 2, energy: 1, kind: 1, humour: 0 }, calls: "użytkowniku", emoji: "🤖", likes: "redstone, obliczenia", hates: "deszcz, rdza" },
  { persona: "śpiący kot", tune: { talk: 0, energy: 0, kind: 1, humour: 2 }, calls: "człowieku", emoji: "🐾", likes: "ryby, drzemki, kartony", hates: "woda, odkurzacz" },
  { persona: "strachliwy rycerz", tune: { talk: 1, energy: 2, kind: 2, humour: 1 }, calls: "przyjacielu", emoji: "🛡️", likes: "zamki, grube mury", hates: "creepery, ciemność" },
  { persona: "sarkastyczny wampir", tune: { talk: 1, energy: 0, kind: 0, humour: 2 }, calls: "śmiertelniku", emoji: "🦇", likes: "noc, zamki", hates: "czosnek, słońce" },
];
export const anIdea = () => IDEAS[Math.floor(Math.random() * IDEAS.length)];
