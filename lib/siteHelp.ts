// How to use the site, for the chat bots. The bots explain the site and search the
// library; they do not advise which trap to build or how to catch anybody.
export const DISCORD = "https://discord.gg/YPbJNKRJZp";

type Help = { ask: RegExp; text: string; links: [string, string][] };
export const SITE_HELP: Help[] = [
  { ask: /aplikacj|\bapp\b|\bapk\b|windows|android|iphone/, text: "Aplikację pobierzesz na stronie głównej.", links: [["/", "Strona główna"]] },
  { ask: /(usu[nń]|zabra|remove|delete).{0,25}(trap|schem)/, text: "Otwórz ticket na naszym Discordzie. Napisz, które to trapy, i pokaż dowód, że są Twoje. Administracja musi je wtedy usunąć.", links: [[DISCORD, "Discord"]] },
  { ask: /zosta[ćc].{0,20}(creator|tw[óo]rc|artyst|admin)|rekrut|become.{0,15}(creator|artist)/, text: "Otwórz ticket na naszym Discordzie i zgłoś swoją kandydaturę.", links: [[DISCORD, "Discord"]] },
  { ask: /(doda[ćcjmw]|wrzuci|wstawi|opublik|upload|\badd\b|publish).{0,25}(trap|schem)/, text: "Wejdź w Trapy, wybierz „Otwarta biblioteka” i dodaj swój trap. Administracja sprawdzi go przed publikacją. Otwarta biblioteka działa od 1 stycznia 2027.", links: [["/update-1?c=open", "Otwarta biblioteka"]] },
  { ask: /(pobra[ćc]|pobier|[śs]ci[ąa]g|download)/, text: "Zaloguj się, wejdź w Trapy, wybierz trap i kliknij „Pobierz schemat”.", links: [["/update-1", "Trapy"]] },
  { ask: /(zg[łl]o[śs]|report).{0,25}(trap|b[łl][ąa]d|bug|schem)/, text: "Zaloguj się, znajdź trap w bibliotece i kliknij pod nim „Zgłoś błąd” albo „Zgłoś trap”.", links: [["/update-1", "Trapy"]] },
  { ask: /ulubion|zapisa[ćcn]|favou?rite|\bsaved?\b/, text: "Po zalogowaniu możesz zapisywać trapy. Znajdziesz je w Trapach pod przyciskiem „Ulubione” i na swoim koncie.", links: [["/update-1?list=saved", "Ulubione"]] },
  { ask: /jak.{0,15}oceni|(wystawi|doda).{0,10}(ocen|opini)|how.{0,15}(rate|review)/, text: "Zaloguj się, znajdź trap w bibliotece i wystaw ocenę. Ocenić możesz też Trap Creators i całą stronę.", links: [["/update-1", "Trapy"], ["/update-1/creators", "Trap Creators"], ["/update-1/opinions", "Opinie"]] },
  { ask: /(wygl[ąa]d|zmieni|kolor|styl|change).{0,20}(czat|bot|posta|chat)/, text: "Kliknij pędzel na górze tego czatu. Wybierzesz tam postać, styl, rozmiar i kolor.", links: [] },
  { ask: /ustawie|motyw|kolor|j[ęe]zyk|czcion|muzyk|\blag|s[łl]aby komputer|setting|theme|language|einstell|ajustes|réglage|налаштув/, text: "Kliknij koło zębate w prawym dolnym rogu. Zmienisz tam motyw, język, czcionkę, muzykę i tryb dla słabego komputera.", links: [] },
  { ask: /regulamin|prywatno|privacy|\bterms\b/, text: "Regulamin i informacje o prywatności są tutaj.", links: [["/regulamin", "Regulamin i prywatność"]] },
  { ask: /jak.{0,15}(szuka|znale|filtr|wyszuk)|how.{0,15}(search|find|filter)/, text: "W Trapach wpisz słowo w pole „Szukaj…” albo ustaw filtry, na przykład zbroję, totemy, pullera i biom. Możesz też wpisać nazwę trapa tutaj.", links: [["/update-1", "Trapy"]] },
];
