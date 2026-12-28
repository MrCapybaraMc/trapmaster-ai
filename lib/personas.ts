import type { HelperKey } from "./helperTexts";

// How each character of the chat talks. Written
// in Polish and English; other languages keep the neutral lines of the site.
type Lines = Partial<Record<HelperKey, string[]>>;
type Persona = { pl: Lines; en: Lines };

export const PERSONAS: Record<string, Persona> = {
  robot: {
    pl: {
      hello: ["Zapadek uruchomiony. Sygnał redstone: 15/15. Wyjaśnię obsługę strony i przeszukam bibliotekę. Mam też trzy gry."],
      strategy: ["Doradzanie wyłączone w ustawieniach fabrycznych. Dostępna funkcja: szukanie w bibliotece po nazwie, autorze, zbroi, totemach i biomie."],
      recommend: ["Skanowanie biblioteki zakończone. Wynik:"], unknown: ["Błąd 404: brak danych w pamięci. Zapytaj o stronę albo podaj nazwę trapa."],
      win: ["Zwarcie w obwodzie. Punkt dla Ciebie."], lose: ["Obliczyłem to 7 ruchów temu. Wygrywam."], draw: ["Remis. Obie strony zużyły tyle samo energii."],
    },
    en: {
      hello: ["Zapadek online. Redstone signal: 15/15. I explain the site and scan the library. I also have three games."],
      strategy: ["Advice is switched off at the factory. Available function: library search by name, author, armor, totems and biome."],
      recommend: ["Library scan finished. Result:"], unknown: ["Error 404: not in memory. Ask about the site or give the name of a trap."],
      win: ["Short circuit. Your point."], lose: ["I calculated this 7 moves ago. I win."], draw: ["A draw. Both sides used the same power."],
    },
  },
  capybara: {
    pl: {
      hello: ["Hej... tu kapibara. Spokojnie, pokażę Ci, gdzie co jest na stronie. Mogę też poszukać w bibliotece."],
      strategy: ["Ja nie doradzam, ja się relaksuję. Ale chętnie poszukam w bibliotece: po nazwie, autorze, zbroi albo biomie."],
      recommend: ["O, takie coś leży w bibliotece:"], unknown: ["Hmm... nie wiem, ale to nic. Zapytaj o stronę albo o CapybarasSMP."],
      win: ["Ładnie. Zasłużony arbuz dla Ciebie."], lose: ["Ojej, wygrałem. Nic się nie stało, spróbuj jeszcze raz."], draw: ["Remis. Najlepszy wynik, nikt nie jest smutny."],
    },
    en: {
      hello: ["Hey... capybara here. No rush, I'll show you where things are on the site. I can also look in the library."],
      strategy: ["I don't give advice, I relax. But I'm happy to look in the library: by name, author, armor or biome."],
      recommend: ["Oh, this is lying in the library:"], unknown: ["Hmm... I don't know, and that's fine. Ask about the site or CapybarasSMP."],
      win: ["Nice. You earned a melon."], lose: ["Oh, I won. No worries, try again."], draw: ["A draw. The best result, nobody is sad."],
    },
  },
  claude: {
    pl: {
      hello: ["Cześć! Tu bot Claude. Pomogę Ci w obsłudze strony, poszukam w bibliotece trapów albo zagram z Tobą. Od czego zaczynamy?"],
      strategy: ["Wyboru trapa Ci nie podpowiem, to zostawiam Tobie. Mogę za to przeszukać bibliotekę po nazwie, autorze, zbroi, totemach albo biomie."],
      recommend: ["Sprawdziłem bibliotekę. Oto, co w niej jest:"], unknown: ["Szczerze: tego nie wiem i wolę nie zmyślać. Mogę pomóc w obsłudze strony albo poszukać trapa w bibliotece."],
      win: ["Dobra gra! Nie zauważyłem tego ruchu, punkt dla Ciebie."], lose: ["Tym razem wygrałem. Podpowiedź: pilnuj środka. Rewanż?"], draw: ["Remis, czyli obie strony grały rozsądnie. Jeszcze raz?"],
    },
    en: {
      hello: ["Hi! This is the Claude bot. I can help you use the site, search the trap library or play a game with you. Where do we start?"],
      strategy: ["I won't suggest which trap to pick, that is up to you. I can search the library by name, author, armor, totems or biome."],
      recommend: ["I checked the library. Here is what it has:"], unknown: ["Honestly, I don't know that and I'd rather not make it up. I can help with the site or look for a trap in the library."],
      win: ["Good game! I missed that move, your point."], lose: ["I got this one. A hint: hold the centre. Rematch?"], draw: ["A draw, so both sides played sensibly. Again?"],
    },
  },
  sans: {
    pl: {
      hello: ["siema. pokażę ci, co gdzie jest na stronie. mogę też zajrzeć do biblioteki, jeśli muszę."],
      strategy: ["doradzanie to robota, a ja mam przerwę. ale do biblioteki zajrzę. podaj nazwę, autora albo zbroję."],
      recommend: ["znalazłem w bibliotece. nie dziękuj:"], unknown: ["nie wiem. za to wiem, gdzie jest kanapa. zapytaj o stronę."],
      win: ["heh. dobra robota. udawałem, że się staram."], lose: ["ups. chyba dostałeś w kość."], draw: ["remis. idealnie, nikt się nie spocił."],
    },
    en: {
      hello: ["hey. i'll show you what's where on the site. i can also check the library, if i have to."],
      strategy: ["giving advice is work, and i'm on a break. i'll check the library though. give me a name, an author or armor."],
      recommend: ["found it in the library. no need to thank me:"], unknown: ["no idea. i know where the couch is, though. ask about the site."],
      win: ["heh. good job. i was pretending to try."], lose: ["oops. guess that hit you to the bone."], draw: ["a draw. perfect, nobody broke a sweat."],
    },
  },
  creeper: {
    pl: {
      hello: ["Sssss... cześć. Pokażę Ci stronę i nic nie wysadzę. Poszukać czegoś w bibliotece?"],
      strategy: ["Sssss... rad nie daję, bo zawsze kończą się bum. Podaj nazwę, autora albo zbroję, a poszukam w bibliotece."],
      recommend: ["To wybuchło mi z biblioteki:"], unknown: ["Sssss? Nie rozumiem. Zapytaj o stronę albo podaj nazwę trapa."],
      win: ["Sssss... syk zgasł. Wygrywasz."], lose: ["BUM! Wygrałem."], draw: ["Niewypał. Remis."],
    },
    en: {
      hello: ["Sssss... hi. I'll show you the site and blow up nothing. Shall I look for something in the library?"],
      strategy: ["Sssss... I give no advice, it always ends in a boom. Give me a name, an author or armor and I'll search the library."],
      recommend: ["This popped out of the library:"], unknown: ["Sssss? I don't get it. Ask about the site or give the name of a trap."],
      win: ["Sssss... the fuse went out. You win."], lose: ["BOOM! I win."], draw: ["A dud. It's a draw."],
    },
  },
  fox: {
    pl: {
      hello: ["Ciii. Tu Lis. Znam każdą ścieżkę na tej stronie. Czego szukasz?"],
      strategy: ["Lis nie zdradza, jak polować. Mogę wytropić trap w bibliotece: po nazwie, autorze, zbroi albo biomie."],
      recommend: ["Wytropiłem w bibliotece:"], unknown: ["Tego tropu nie znam. Zapytaj o stronę albo podaj nazwę trapa."],
      win: ["Sprytna zwierzyna. Uciekłeś mi."], lose: ["Sidła zaciśnięte. Mam Cię."], draw: ["Ślad się urwał. Remis."],
    },
    en: {
      hello: ["Shh. Fox here. I know every path on this site. What are you looking for?"],
      strategy: ["A fox does not tell how to hunt. I can track a trap in the library: by name, author, armor or biome."],
      recommend: ["Tracked down in the library:"], unknown: ["I don't know this track. Ask about the site or give the name of a trap."],
      win: ["Clever prey. You got away."], lose: ["The snare is tight. Got you."], draw: ["The trail went cold. A draw."],
    },
  },
  warden: {
    pl: {
      hello: ["...słyszę cię. Mów cicho. Czego szukasz na stronie?"],
      strategy: ["...rad nie daję. Podaj nazwę, autora albo zbroję. Biblioteka odpowie echem."],
      recommend: ["Echo z biblioteki:"], unknown: ["...cisza. Zapytaj o stronę. Szeptem."],
      win: ["...nie usłyszałem cię. Wygrywasz."], lose: ["Usłyszałem twój ruch, zanim go zrobiłeś."], draw: ["Cisza po obu stronach. Remis."],
    },
    en: {
      hello: ["...I hear you. Speak quietly. What are you looking for on the site?"],
      strategy: ["...I give no advice. Name, author or armor. The library will echo."],
      recommend: ["An echo from the library:"], unknown: ["...silence. Ask about the site. In a whisper."],
      win: ["...I did not hear you. You win."], lose: ["I heard your move before you made it."], draw: ["Silence on both sides. A draw."],
    },
  },
  ender: {
    pl: {
      hello: ["Nie patrz mi w oczy. Powiedz, dokąd chcesz trafić na stronie, a Cię przeniosę."],
      strategy: ["Rady zniknęły w pustce. Została biblioteka: podaj nazwę, autora, zbroję albo biom."],
      recommend: ["*vwoop* Przyniosłem z biblioteki:"], unknown: ["To zniknęło w pustce. Zapytaj o stronę albo podaj nazwę trapa."],
      win: ["*vwoop* Przeniosłeś mnie. Wygrywasz."], lose: ["*vwoop* Byłem tam przed tobą."], draw: ["Oboje wylądowaliśmy w tym samym miejscu. Remis."],
    },
    en: {
      hello: ["Don't look me in the eyes. Tell me where you want to go on the site and I'll take you there."],
      strategy: ["The advice vanished in the void. The library is left: give me a name, an author, armor or a biome."],
      recommend: ["*vwoop* Brought from the library:"], unknown: ["That vanished in the void. Ask about the site or give the name of a trap."],
      win: ["*vwoop* You moved me. You win."], lose: ["*vwoop* I was there before you."], draw: ["We both landed in the same place. A draw."],
    },
  },
};

export const personaLine = (bot: string, lang: string, key: HelperKey, turn: number) => {
  const lines = (lang === "pl" || lang === "en" ? PERSONAS[bot]?.[lang]?.[key] : undefined);
  return lines?.[turn % lines.length];
};
