// What the helper says, in every site language.
export type Lang = "pl" | "en" | "de" | "es" | "fr" | "uk";

const T = {
  title: ["Pomocnik TrapMasters", "TrapMasters Helper", "TrapMasters-Helfer", "Ayudante TrapMasters", "Assistant TrapMasters", "Помічник TrapMasters"],
  hello: [
    "Cześć! Spytaj, gdzie coś jest, jaki trap zbudować albo napisz „kółko i krzyżyk”.",
    "Hi! Ask where something is, which trap to build, or type “tic tac toe”.",
    "Hi! Frag, wo etwas ist, welche Falle du bauen sollst, oder schreib „tic tac toe“.",
    "¡Hola! Pregunta dónde está algo, qué trampa construir o escribe «tres en raya».",
    "Salut ! Demande où trouver quelque chose, quel piège construire, ou écris « morpion ».",
    "Привіт! Спитай, де що знаходиться, яку пастку збудувати, або напиши «хрестики-нулики».",
  ],
  input: ["Napisz pytanie…", "Type a question…", "Frage eingeben…", "Escribe una pregunta…", "Écris une question…", "Напишіть запитання…"],
  send: ["Wyślij", "Send", "Senden", "Enviar", "Envoyer", "Надіслати"],
  open: ["Otwórz", "Open", "Öffnen", "Abrir", "Ouvrir", "Відкрити"],
  here: ["Znajdziesz to tutaj:", "You will find it here:", "Das findest du hier:", "Lo encontrarás aquí:", "Tu le trouveras ici :", "Це тут:"],
  recommend: ["Na te itemy pasują:", "These traps fit:", "Diese Fallen passen:", "Estas trampas encajan:", "Ces pièges conviennent :", "Підходять ці пастки:"],
  none: [
    "Nie ma jeszcze opublikowanego trapa na to. Zobacz schematy w zakładce Trapy.",
    "No published trap for that yet. Check the schematics on the Traps page.",
    "Dafür gibt es noch keine Falle. Schau dir die Schematics unter Fallen an.",
    "Aún no hay trampa para eso. Mira los esquemas en Trampas.",
    "Pas encore de piège pour ça. Regarde les schémas dans Pièges.",
    "Для цього ще немає пастки. Перегляньте схеми на сторінці пасток.",
  ],
  unknown: [
    "Tego nie wiem. Spytaj o trapy, strategię, stronę albo CapybarasSMP.",
    "I don't know that one. Ask about traps, strategy, the site or CapybarasSMP.",
    "Das weiß ich nicht. Frag nach Fallen, Strategie, der Seite oder CapybarasSMP.",
    "Eso no lo sé. Pregunta por trampas, estrategia, la web o CapybarasSMP.",
    "Je ne sais pas. Demande à propos des pièges, de la stratégie, du site ou de CapybarasSMP.",
    "Цього я не знаю. Спитайте про пастки, стратегію, сайт або CapybarasSMP.",
  ],
  totems: [
    "Cel z totemami: potrzebujesz dwóch uderzeń pod rząd. Po wybiciu totemu od razu dołóż drugie źródło obrażeń (np. piston + spadający dripstone).",
    "Target with totems: you need two hits in a row. Right after the pop, add a second damage source (e.g. pistons + falling dripstone).",
    "Ziel mit Totems: du brauchst zwei Treffer hintereinander. Nach dem Totem sofort eine zweite Schadensquelle (z. B. Kolben + Tropfstein).",
    "Objetivo con tótems: necesitas dos golpes seguidos. Tras romper el tótem, añade otra fuente de daño (pistones + estalactita).",
    "Cible avec totems : il faut deux coups d'affilée. Juste après le totem, ajoute une autre source de dégâts (pistons + stalactite).",
    "Ціль із тотемами: потрібні два удари поспіль. Одразу після тотема додайте друге джерело шкоди.",
  ],
  netherite: [
    "Netherite ogranicza odrzut, więc nie licz na wypychanie. Lepiej zamknąć cel pistonami i pajęczynami.",
    "Netherite reduces knockback, so don't rely on pushing. Box the target in with pistons and cobwebs instead.",
    "Netherit verringert Rückstoß. Schließ das Ziel lieber mit Kolben und Spinnweben ein.",
    "La netherita reduce el empuje. Mejor encierra al objetivo con pistones y telarañas.",
    "La netherite réduit le recul. Enferme plutôt la cible avec pistons et toiles.",
    "Незерит зменшує відкидання. Краще замкніть ціль поршнями та павутиною.",
  ],
  feather: [
    "Feather Falling mocno zmniejsza obrażenia od upadku, więc trap oparty tylko na dziurze to za mało.",
    "Feather Falling cuts fall damage a lot, so a plain pit is not enough.",
    "Federfall senkt den Fallschaden stark, eine einfache Grube reicht nicht.",
    "Caída de pluma reduce mucho el daño, un simple foso no basta.",
    "Chute amortie réduit beaucoup les dégâts, un simple trou ne suffit pas.",
    "Feather Falling сильно зменшує шкоду від падіння, простої ями замало.",
  ],
  strategy: [
    "Strategia: 1) sprawdź zbroję i totemy celu, 2) odetnij ucieczkę perłą (sufit i ściany), 3) spowolnij pajęczyną, 4) miej przynętę, która wygląda naturalnie, 5) przetestuj trap przed akcją.",
    "Strategy: 1) check the target's armor and totems, 2) block ender pearl escapes (ceiling and walls), 3) slow with cobwebs, 4) use natural-looking bait, 5) test the trap first.",
    "Strategie: 1) Rüstung und Totems prüfen, 2) Enderperlen-Flucht blockieren, 3) mit Spinnweben bremsen, 4) natürlicher Köder, 5) Falle vorher testen.",
    "Estrategia: 1) mira armadura y tótems, 2) bloquea la huida con perlas, 3) frena con telarañas, 4) usa un cebo natural, 5) prueba antes.",
    "Stratégie : 1) vérifie armure et totems, 2) bloque la fuite par perle, 3) ralentis avec des toiles, 4) appât naturel, 5) teste avant.",
    "Стратегія: 1) перевірте броню й тотеми, 2) перекрийте втечу перлиною, 3) сповільніть павутиною, 4) природна приманка, 5) спершу перевірте.",
  ],
  capybara: [
    "CapybarasSMP to polski serwer Lifesteal (Java 1.21.x). IP: CapybarasSmp.pl. Więcej w zakładce CapybarasSMP.",
    "CapybarasSMP is a Polish Lifesteal server (Java 1.21.x). IP: CapybarasSmp.pl. More on the CapybarasSMP page.",
    "CapybarasSMP ist ein polnischer Lifesteal-Server (Java 1.21.x). IP: CapybarasSmp.pl.",
    "CapybarasSMP es un servidor Lifesteal polaco (Java 1.21.x). IP: CapybarasSmp.pl.",
    "CapybarasSMP est un serveur Lifesteal polonais (Java 1.21.x). IP : CapybarasSmp.pl.",
    "CapybarasSMP — польський Lifesteal-сервер (Java 1.21.x). IP: CapybarasSmp.pl.",
  ],
  play: ["Gramy! Ty jesteś X.", "Let's play! You are X.", "Los geht's! Du bist X.", "¡A jugar! Eres X.", "C'est parti ! Tu es X.", "Граємо! Ти — X."],
  win: ["Wygrywasz! 🎉", "You win! 🎉", "Du gewinnst! 🎉", "¡Ganas! 🎉", "Tu gagnes ! 🎉", "Ти переміг! 🎉"],
  lose: ["Wygrywam! 🦫", "I win! 🦫", "Ich gewinne! 🦫", "¡Gano yo! 🦫", "J'ai gagné ! 🦫", "Я переміг! 🦫"],
  draw: ["Remis.", "It's a draw.", "Unentschieden.", "Empate.", "Match nul.", "Нічия."],
  again: ["Jeszcze raz", "Play again", "Nochmal", "Otra vez", "Rejouer", "Ще раз"],
  chipWhere: ["Gdzie są schematy?", "Where are schematics?", "Wo sind Schematics?", "¿Dónde están los esquemas?", "Où sont les schémas ?", "Де схеми?"],
  chipTrap: ["Jaki trap na netherite z totemami?", "Which trap vs netherite with totems?", "Falle gegen Netherit mit Totems?", "¿Trampa contra netherita con tótems?", "Piège contre netherite avec totems ?", "Пастка проти незериту з тотемами?"],
  chipStrategy: ["Strategia", "Strategy", "Strategie", "Estrategia", "Stratégie", "Стратегія"],
  chipGame: ["Kółko i krzyżyk", "Tic tac toe", "Tic Tac Toe", "Tres en raya", "Morpion", "Хрестики-нулики"],
} satisfies Record<string, [string, string, string, string, string, string]>;

const ORDER: Lang[] = ["pl", "en", "de", "es", "fr", "uk"];
export type HelperKey = keyof typeof T;
export const say = (lang: Lang, key: HelperKey) => T[key][Math.max(0, ORDER.indexOf(lang))];
