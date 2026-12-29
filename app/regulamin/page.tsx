import TopBar from "@/components/TopBar";
import { pageMeta } from "@/lib/site";
import { DISCORD } from "@/lib/siteHelp";

export const metadata = pageMeta("/regulamin");

// The chat and the gift form do not say that the Owner can see talks and senders, so
// the privacy part must stay true and linked from the footer as long as that is so.
const RULES: [string, string[]][] = [
  [
    "Ogólne zasady",
    [
      "Regulamin dotyczy strony TrapMasters i aplikacji TrapMasters. Korzystając z nich, zgadzasz się go przestrzegać.",
      "TrapMasters to darmowy, niezależny projekt fanowski. Nie jesteśmy powiązani z Mojang ani Microsoft.",
      "Trapy są przeznaczone tylko do gry Minecraft. Używaj ich zgodnie z zasadami serwera, na którym grasz."
    ]
  ],
  [
    "Konto",
    [
      "Stronę można oglądać bez konta. Konto jest potrzebne między innymi do pobierania, oceniania i dodawania treści.",
      "Jeśli masz mniej niż 16 lat, załóż konto za zgodą rodzica lub opiekuna.",
      "Nie podawaj nikomu hasła. Administracja nigdy o nie nie zapyta.",
      "Nie podszywaj się pod inne osoby ani pod administrację."
    ]
  ],
  [
    "Zachowanie",
    [
      "Zabronione jest obrażanie, nękanie, groźby, spam, oszustwa oraz treści wulgarne, seksualne, rasistowskie i nielegalne.",
      "Nie publikuj prywatnych danych innych osób.",
      "Nie atakuj strony, nie obchodź zabezpieczeń i nie wysyłaj złośliwych plików.",
      "Nie zawyżaj sztucznie ocen, pobrań, polubień ani miejsc w rankingach."
    ]
  ],
  [
    "Dodawanie trapów i innych treści",
    [
      "Dodawaj tylko to, co masz prawo udostępnić: trapy, schematy, zdjęcia, nagrania, boty, style i muzykę.",
      "Dodana treść nadal należy do Ciebie. Pozwalasz nam pokazywać ją na stronie, a trapy i schematy także udostępniać do pobrania.",
      "Administracja może sprawdzić, odrzucić, zmienić lub usunąć treść, która łamie regulamin albo nie działa.",
      "Otwarta biblioteka zawiera trapy graczy, a nie naszych Trap Creators. Sprawdzaj je najpierw na kopii świata."
    ]
  ],
  [
    "Usuwanie trapów na prośbę autora",
    [
      "Na stronie są też trapy osób, które nie robiły ich oficjalnie dla nas. Podpisujemy je w zakładce Trap Designers.",
      "Otwórz ticket na naszym Discordzie. Napisz, które to trapy, i pokaż dowód, że są Twoje. Administracja musi je wtedy usunąć."
    ]
  ],
  [
    "Boty i prezenty",
    [
      "Boty na czacie odpowiadają z gotowych zasad i z biblioteki. Nie są prawdziwą sztuczną inteligencją i mogą się mylić.",
      "Prezent przyjmujesz tylko wtedy, gdy chcesz. Możesz go odrzucić albo zgłosić.",
      "Wysyłka incognito nie zwalnia z regulaminu."
    ]
  ],
  [
    "Kary",
    [
      "Za łamanie regulaminu administracja może usunąć treść, odebrać rangę albo zablokować konto na jakiś czas lub na stałe.",
      "Od decyzji możesz się odwołać przez ticket na naszym Discordzie."
    ]
  ],
  [
    "Odpowiedzialność",
    [
      "Staramy się, żeby strona działała bez błędów, ale nie możemy tego zagwarantować. Mogą się zdarzyć przerwy.",
      "Zanim użyjesz schematu, zrób kopię swojego świata."
    ]
  ],
  [
    "Prywatność",
    [
      "Zapisujemy to, co jest potrzebne do działania strony: e-mail i nick konta, ustawienia, pobrania, oceny, polubienia, wyniki gier, wejścia na podstrony i czas spędzony na stronie oraz treści, które dodajesz.",
      "Rozmowy zalogowanych osób z botem zapisują się na 30 dni i może je zobaczyć Owner strony.",
      "Owner strony widzi, kto komu co wysłał, także przy wysyłce incognito.",
      "Administracja widzi dane kont potrzebne do pomocy i pilnowania zasad, w tym e-mail. Inni gracze go nie widzą.",
      "Dane są przechowywane w usłudze Supabase, a strona działa na serwerach Vercel. Nie sprzedajemy danych.",
      "Strona zapisuje w Twojej przeglądarce logowanie i ustawienia, na przykład język i styl.",
      "Konto i jego dane możesz usunąć samodzielnie w zakładce Moje konto. W innych sprawach dotyczących danych otwórz ticket na naszym Discordzie."
    ]
  ],
  [
    "Zmiany regulaminu",
    [
      "Regulamin może się zmienić. Aktualna wersja jest zawsze na tej stronie."
    ]
  ]
];

export default function RulesPage() {
  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <TopBar active="/regulamin" />
        <h1 className="text-4xl font-black">Regulamin i prywatność</h1>
        <p className="mt-2 text-sm text-white/60">Obowiązuje od 28 grudnia 2026.</p>
        <div className="tm-panel mt-6 grid gap-6 p-6">
          {RULES.map(([title, points], i) => (
            <section key={title}>
              <h2 className="text-xl font-bold"><span data-noedit>{i + 1}. </span><span>{title}</span></h2>
              <ul className="mt-2 grid list-disc gap-1 pl-5 text-white/80">{points.map((point) => <li key={point}>{point}</li>)}</ul>
            </section>
          ))}
          <a href={DISCORD} target="_blank" rel="noreferrer" className="tm-ghost justify-self-start">Otwórz ticket na Discordzie</a>
        </div>
      </div>
    </main>
  );
}
