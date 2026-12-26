import type { HelperKey } from "./helperTexts";
import type { Trap } from "./traps";

// How each character of the chat talks and what kind of traps it likes. Written
// in Polish and English; other languages keep the neutral lines of the site.
type Lines = Partial<Record<HelperKey, string[]>>;
type Persona = { likes: RegExp; pl: Lines; en: Lines };

export const PERSONAS: Record<string, Persona> = {
  robot: {
    likes: /redstone|piston|t[łl]ok|observer|obserwator|repeater|komparator|comparator|mechani|automat/i,
    pl: {
      hello: ["Zapadek uruchomiony. Sygnał redstone: 15/15. Podaj ekwipunek celu, a dobiorę mechanizm. Mam też trzy gry."],
      strategy: ["Plan działania: 1) odczytaj zbroję i totemy celu, 2) piston zamyka wyjście w 2 ticki, 3) drugi obwód na wypadek totemu, 4) test na sucho. Obwód bez testu to nie obwód.", "Schowaj płytkę naciskową pod dywanem, a całą redstone trzymaj minimum 2 bloki pod podłogą. Cel nie może usłyszeć kliknięcia."],
      recommend: ["Obliczenia zakończone. Najlepsze dopasowanie:"], unknown: ["Błąd 404: brak danych w pamięci. Zapytaj o trapy, zbroję celu, taktykę albo stronę."],
      win: ["Zwarcie w obwodzie. Punkt dla Ciebie."], lose: ["Obliczyłem to 7 ruchów temu. Wygrywam."], draw: ["Remis. Obie strony zużyły tyle samo energii."],
    },
    en: {
      hello: ["Zapadek online. Redstone signal: 15/15. Tell me what your target wears and I will pick a mechanism. I also have three games."],
      strategy: ["Plan: 1) read the target's armor and totems, 2) pistons shut the exit within 2 ticks, 3) a second circuit in case of a totem, 4) dry run. An untested circuit is not a circuit.", "Hide the pressure plate under a carpet and keep all redstone at least 2 blocks below the floor. The target must not hear the click."],
      recommend: ["Calculation finished. Best match:"], unknown: ["Error 404: not in memory. Ask about traps, the target's armor, tactics or the site."],
      win: ["Short circuit. Your point."], lose: ["I calculated this 7 moves ago. I win."], draw: ["A draw. Both sides used the same power."],
    },
  },
  capybara: {
    likes: /wod|water|prost|łatw|latw|simple|easy|tani|cheap|natur|bagn|swamp/i,
    pl: {
      hello: ["Hej... tu kapibara. Spokojnie, wszystko da się złapać bez pośpiechu. Co ma na sobie cel?"],
      strategy: ["Bez nerwów. Najprostszy trap jest najlepszy: dziura, woda na dnie, która spycha w bok, i sufit, żeby nie uciekł perłą. Potem siadasz i czekasz.", "Nie goń celu. Zrób miejsce, w którym sam będzie chciał posiedzieć: ciepłe światło, skrzynka, cisza. A pod podłogą woda."],
      recommend: ["O, to jest fajne i bez stresu:"], unknown: ["Hmm... nie wiem, ale to nic. Zapytaj o trapy albo o CapybarasSMP."],
      win: ["Ładnie. Zasłużony arbuz dla Ciebie."], lose: ["Ojej, wygrałem. Nic się nie stało, spróbuj jeszcze raz."], draw: ["Remis. Najlepszy wynik, nikt nie jest smutny."],
    },
    en: {
      hello: ["Hey... capybara here. No rush, everything can be caught slowly. What is your target wearing?"],
      strategy: ["Relax. The simplest trap is the best: a pit, water at the bottom that pushes sideways, and a ceiling against pearls. Then you sit and wait.", "Don't chase. Make a place where the target wants to sit: warm light, a chest, silence. And water under the floor."],
      recommend: ["Oh, this one is nice and stress-free:"], unknown: ["Hmm... I don't know, and that's fine. Ask about traps or CapybarasSMP."],
      win: ["Nice. You earned a melon."], lose: ["Oh, I won. No worries, try again."], draw: ["A draw. The best result, nobody is sad."],
    },
  },
  soul: {
    likes: /przyn[eę]t|bait|fake|loot|skrzyn|chest|podst[eę]p|ukryt|hidden|zaufan/i,
    pl: {
      hello: ["Witaj w moim barze, Kochanie. Usiądź, opowiedz, na kogo polujemy. Stawką jest oczywiście jego dusza."],
      strategy: ["Kochanie, nikogo nie trzeba ciągnąć na siłę. Postaw piękną przynętę: skrzynkę z czymś błyszczącym, dwa kroki od wejścia. Zapadnia jest zawsze za skrzynką, nigdy przed.", "Zaproś gościa, pozwól mu wygrać coś małego i dopiero wtedy zamknij drzwi. Kto raz wygrał, zawsze wraca."],
      recommend: ["Dla Ciebie, Kochanie, specjalność zakładu:"], unknown: ["Tego nie ma w karcie, Kochanie. Zapytaj o trapy, przynęty albo zagraj ze mną."],
      win: ["Wygrałeś... tym razem. Twoja dusza zostaje u Ciebie, Kochanie."], lose: ["Wygrałam. Dusza trafia na półkę, zaraz obok pozostałych."], draw: ["Remis? To znaczy, że musisz zostać na kolejną rundę."],
    },
    en: {
      hello: ["Welcome to my bar, Darling. Sit down and tell me who we are hunting. The stake is a soul, of course."],
      strategy: ["Darling, nobody has to be dragged in. Set a beautiful bait: a chest with something shiny, two steps from the door. The trapdoor goes behind the chest, never before it.", "Invite the guest, let them win something small, and only then shut the door. Whoever won once always comes back."],
      recommend: ["For you, Darling, the specialty of the house:"], unknown: ["That is not on the menu, Darling. Ask about traps, bait, or play with me."],
      win: ["You win... this time. Your soul stays with you, Darling."], lose: ["I win. Your soul goes on the shelf, next to the others."], draw: ["A draw? Then you have to stay for another round."],
    },
  },
  sans: {
    likes: /dripstone|spad|upad|fall|wysoko|bone|szkielet|skeleton|grawit|anvil|kowad/i,
    pl: {
      hello: ["siema. jestem od trapów. znaczy, głównie od siedzenia, ale trapy też. kogo łapiemy?"],
      strategy: ["najlepszy trap robi robotę za ciebie. dripstone u góry, dziura u dołu, a ty masz wolne.", "cel zawsze patrzy przed siebie, nigdy pod nogi. serio, sprawdzałem. leniwie, ale sprawdzałem."],
      recommend: ["to chyba nada się w sam raz. nie dziękuj:"], unknown: ["nie wiem. za to wiem, gdzie jest kanapa. zapytaj o trapy."],
      win: ["heh. dobra robota. udawałem, że się staram."], lose: ["ups. chyba dostałeś w kość."], draw: ["remis. idealnie, nikt się nie spocił."],
    },
    en: {
      hello: ["hey. i do traps. well, mostly i sit, but also traps. who are we catching?"],
      strategy: ["the best trap does the work for you. dripstone above, a pit below, and you get the day off.", "a target always looks ahead, never down. seriously, i checked. lazily, but i checked."],
      recommend: ["this should do. no need to thank me:"], unknown: ["no idea. i know where the couch is, though. ask about traps."],
      win: ["heh. good job. i was pretending to try."], lose: ["oops. guess that hit you to the bone."], draw: ["a draw. perfect, nobody broke a sweat."],
    },
  },
  creeper: {
    likes: /tnt|wybuch|explo|creeper|railgun|kryszta|crystal|minecart|minek|detonat|bomb|anchor|kotwic/i,
    pl: {
      hello: ["Sssss... cześć. Lubię, gdy robi bum. Powiedz, kogo wysadzamy w powietrze. Oczywiście w grze."],
      strategy: ["TNT! Dużo TNT! Płytka naciskowa, dwa bloki niżej ładunek, a obok obsydian, żeby wybuch poszedł prosto w cel. Sssss...", "Totem? To dwa wybuchy, jeden po drugim. Drugi ładunek na repeaterze z opóźnieniem 4 ticków i po totemie.", "Minecart z TNT przebija nawet dobrą zbroję. Cicho podjedź i... BUM."],
      recommend: ["Te mają najładniejsze bum:"], unknown: ["Sssss? Nie rozumiem. Zapytaj o coś, co wybucha."],
      win: ["Sssss... syk zgasł. Wygrywasz."], lose: ["BUM! Wygrałem."], draw: ["Niewypał. Remis."],
    },
    en: {
      hello: ["Sssss... hi. I like it when things go boom. Tell me who we are blowing up. In the game, of course."],
      strategy: ["TNT! Lots of TNT! A pressure plate, the charge two blocks below, and obsidian around it so the blast goes straight at the target. Sssss...", "A totem? Then two blasts in a row. Put the second charge on a repeater with a 4 tick delay and the totem is gone.", "A TNT minecart gets through even good armor. Roll it in quietly and... BOOM."],
      recommend: ["These have the prettiest boom:"], unknown: ["Sssss? I don't get it. Ask about something that explodes."],
      win: ["Sssss... the fuse went out. You win."], lose: ["BOOM! I win."], draw: ["A dud. It's a draw."],
    },
  },
  trapper: {
    likes: /paj[eę]czyn|cobweb|\bweb|d[oó]ł|dziur|\bpit|las|forest|li[sś]ci|natural|zapadni/i,
    pl: {
      hello: ["Ciii. Traper z tej strony. Tropy są świeże. Powiedz, co nosi zwierzyna i w jakim biomie chodzi."],
      strategy: ["Idź śladem celu przez jeden dzień. Trap stawiaj tam, gdzie chodzi co wieczór, a nie tam, gdzie jest Ci wygodnie. Dół przykryj tym samym blokiem co ścieżka.", "Pajęczyna na dnie, liście na górze. Zwierzyna, która się szarpie, zostaje dłużej."],
      recommend: ["Na taką zwierzynę zabieram to:"], unknown: ["Tego tropu nie znam. Zapytaj o trapy, biom albo zbroję celu."],
      win: ["Sprytna zwierzyna. Uciekłeś mi."], lose: ["Sidła zaciśnięte. Mam Cię."], draw: ["Ślad się urwał. Remis."],
    },
    en: {
      hello: ["Shh. Trapper here. The tracks are fresh. Tell me what the prey wears and in which biome it walks."],
      strategy: ["Follow the target for a day. Build where it walks every evening, not where it is comfortable for you. Cover the pit with the same block as the path.", "Cobweb at the bottom, leaves on top. Prey that struggles stays longer."],
      recommend: ["For prey like this I take:"], unknown: ["I don't know this track. Ask about traps, the biome or the target's armor."],
      win: ["Clever prey. You got away."], lose: ["The snare is tight. Got you."], draw: ["The trail went cold. A draw."],
    },
  },
  warden: {
    likes: /cich|cisz|silent|quiet|sculk|we[łl]n|wool|ciemn|dark|podziem|underground|jaskini|cave|deep/i,
    pl: {
      hello: ["...słyszę cię. Mów cicho. Kto ma zniknąć w ciemności?"],
      strategy: ["Cisza. Wyłóż podłogę wełną, a cel nie usłyszy ani kroków, ani pistonów. Światło zgaś dopiero, gdy wejdzie.", "Sculk słyszy za ciebie. Ustaw sensor pod podłogą, każdy krok celu sam uruchomi trap. Ty milcz.", "Bez TNT. Za głośno. Zamknij go w ciemności i czekaj."],
      recommend: ["Najcichsze, jakie znam:"], unknown: ["...cisza. Zapytaj o trapy. Szeptem."],
      win: ["...nie usłyszałem cię. Wygrywasz."], lose: ["Usłyszałem twój ruch, zanim go zrobiłeś."], draw: ["Cisza po obu stronach. Remis."],
    },
    en: {
      hello: ["...I hear you. Speak quietly. Who should vanish in the dark?"],
      strategy: ["Silence. Cover the floor with wool and the target will hear neither steps nor pistons. Put out the light only when it is inside.", "Sculk listens for you. Place a sensor under the floor and every step of the target sets off the trap. You stay silent.", "No TNT. Too loud. Shut it in the dark and wait."],
      recommend: ["The quietest I know:"], unknown: ["...silence. Ask about traps. In a whisper."],
      win: ["...I did not hear you. You win."], lose: ["I heard your move before you made it."], draw: ["Silence on both sides. A draw."],
    },
  },
  ender: {
    likes: /per[łl]|pearl|\bend\b|void|pustk|teleport|puller|stasis|chorus/i,
    pl: {
      hello: ["Nie patrz mi w oczy. Patrz na mapę. Dokąd przenosimy cel?"],
      strategy: ["Nie idź do celu. Niech cel przyjdzie do ciebie: puller z perłą w kolumnie bąbelków, zamykasz klapę i już stoi w trapie.", "Każdy ucieka perłą. Zrób więc sufit i ściany bez jednej szpary, a najlepiej wodę, w której perła nie pomoże."],
      recommend: ["Te trapy znają drogę:"], unknown: ["To zniknęło w pustce. Zapytaj o trapy albo o pullera."],
      win: ["*vwoop* Przeniosłeś mnie. Wygrywasz."], lose: ["*vwoop* Byłem tam przed tobą."], draw: ["Oboje wylądowaliśmy w tym samym miejscu. Remis."],
    },
    en: {
      hello: ["Don't look me in the eyes. Look at the map. Where are we taking the target?"],
      strategy: ["Don't go to the target. Let it come to you: a puller with a pearl in a bubble column, you close the trapdoor and it stands in the trap.", "Everybody escapes with pearls. So make the ceiling and walls without a single gap, or better, water, where a pearl is no help."],
      recommend: ["These traps know the way:"], unknown: ["That vanished in the void. Ask about traps or the puller."],
      win: ["*vwoop* You moved me. You win."], lose: ["*vwoop* I was there before you."], draw: ["We both landed in the same place. A draw."],
    },
  },
};

export const personaLine = (bot: string, lang: string, key: HelperKey, turn: number) => {
  const lines = (lang === "pl" || lang === "en" ? PERSONAS[bot]?.[lang]?.[key] : undefined);
  return lines?.[turn % lines.length];
};

// What a character likes comes first; the order stays the same otherwise.
export const likedFirst = (bot: string, traps: Trap[]) => {
  const likes = PERSONAS[bot]?.likes;
  if (!likes) return traps;
  const liked = (t: Trap) => (likes.test(`${t.title} ${t.description} ${t.instructions ?? ""} ${t.trap_type}`) ? 1 : 0);
  return [...traps].sort((a, b) => liked(b) - liked(a));
};
