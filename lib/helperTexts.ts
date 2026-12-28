// What the helper says, in every site language.
export type Lang = string;

const T = {
  title: ["Zapadek","Zapadek","Zapadek","Zapadek","Zapadek","Zapadek"],
  hello: ["Tu Zapadek. Pomogę Ci w obsłudze strony i znajdę trap w bibliotece. Jak się nudzisz, możemy zagrać.", "Zapadek here. I help you use the site and find traps in the library. Bored? We can play a game.", "Hier ist Zapadek. Ich helfe dir auf der Seite und finde Fallen in der Bibliothek. Langweilig? Wir können spielen.", "Soy Zapadek. Te ayudo a usar la web y busco trampas en la biblioteca. ¿Te aburres? Podemos jugar.", "Ici Zapadek. Je t'aide à utiliser le site et je trouve des pièges dans la bibliothèque. Tu t'ennuies ? On peut jouer.", "Це Zapadek. Я допоможу користуватися сайтом і знайду пастку в бібліотеці. Нудно? Можемо зіграти."],
  input: ["Napisz pytanie…", "Type a question…", "Frage eingeben…", "Escribe una pregunta…", "Écris une question…", "Напишіть запитання…"],
  send: ["Wyślij", "Send", "Senden", "Enviar", "Envoyer", "Надіслати"],
  open: ["Otwórz", "Open", "Öffnen", "Abrir", "Ouvrir", "Відкрити"],
  here: ["Znajdziesz to tutaj:", "You will find it here:", "Das findest du hier:", "Lo encontrarás aquí:", "Tu le trouveras ici :", "Це тут:"],
  recommend: ["Znalazłem w bibliotece:", "Found in the library:", "In der Bibliothek gefunden:", "Encontrado en la biblioteca:", "Trouvé dans la bibliothèque :", "Знайдено в бібліотеці:"],
  none: [
    "Nie ma jeszcze opublikowanego trapa na to. Zobacz schematy w zakładce Trapy.",
    "No published trap for that yet. Check the schematics on the Traps page.",
    "Dafür gibt es noch keine Falle. Schau dir die Schematics unter Fallen an.",
    "Aún no hay trampa para eso. Mira los esquemas en Trampas.",
    "Pas encore de piège pour ça. Regarde les schémas dans Pièges.",
    "Для цього ще немає пастки. Перегляньте схеми на сторінці пасток.",
  ],
  unknown: ["Tego nie wiem. Zapytaj o obsługę strony albo wpisz nazwę trapa z biblioteki.", "I don't know that. Ask how to use the site or type the name of a trap from the library.", "Das weiß ich nicht. Frag nach der Seite oder nenne eine Falle aus der Bibliothek.", "No lo sé. Pregunta cómo usar la web o escribe el nombre de una trampa de la biblioteca.", "Je ne sais pas. Demande comment utiliser le site ou écris le nom d'un piège de la bibliothèque.", "Цього я не знаю. Запитай про сайт або напиши назву пастки з бібліотеки."],
  strategy: ["Nie doradzam, jaki trap wybrać ani jak go użyć. Mogę za to poszukać w bibliotece po nazwie, autorze, zbroi, totemach albo biomie.", "I don't advise which trap to choose or how to use it. I can search the library by name, author, armor, totems or biome.", "Ich berate nicht, welche Falle du nehmen sollst. Ich kann die Bibliothek nach Name, Autor, Rüstung, Totems oder Biom durchsuchen.", "No aconsejo qué trampa elegir. Puedo buscar en la biblioteca por nombre, autor, armadura, tótems o bioma.", "Je ne conseille pas quel piège choisir. Je peux chercher dans la bibliothèque par nom, auteur, armure, totems ou biome.", "Я не раджу, яку пастку обрати. Можу шукати в бібліотеці за назвою, автором, бронею, тотемами чи біомом."],
  capybara: [
    "CapybarasSMP to polski serwer Lifesteal (Java 1.21.x). IP: CapybarasSmp.pl. Więcej w zakładce CapybarasSMP.",
    "CapybarasSMP is a Polish Lifesteal server (Java 1.21.x). IP: CapybarasSmp.pl. More on the CapybarasSMP page.",
    "CapybarasSMP ist ein polnischer Lifesteal-Server (Java 1.21.x). IP: CapybarasSmp.pl.",
    "CapybarasSMP es un servidor Lifesteal polaco (Java 1.21.x). IP: CapybarasSmp.pl.",
    "CapybarasSMP est un serveur Lifesteal polonais (Java 1.21.x). IP : CapybarasSmp.pl.",
    "CapybarasSMP — польський Lifesteal-сервер (Java 1.21.x). IP: CapybarasSmp.pl.",
  ],
  play: ["Gramy! Ty jesteś X.", "Let's play! You are X.", "Los geht's! Du bist X.", "¡A jugar! Eres X.", "C'est parti ! Tu es X.", "Граємо! Ти — X."],
  win: ["Dałem się złapać. Punkt dla ciebie.","You caught me. Your point.","Du hast mich erwischt. Punkt für dich.","Me has pillado. Punto para ti.","Tu m'as eu. Un point pour toi.","Ти мене спіймав. Твій бал."],
  lose: ["Klapa zamknięta. Wygrywam.","Trapdoor shut. I win.","Klappe zu. Ich gewinne.","Trampilla cerrada. Gano yo.","Trappe fermée. Je gagne.","Люк зачинено. Я виграв."],
  draw: ["Remis.", "It's a draw.", "Unentschieden.", "Empate.", "Match nul.", "Нічия."],
  again: ["Jeszcze raz", "Play again", "Nochmal", "Otra vez", "Rejouer", "Ще раз"],
  chipWhere: ["Gdzie są schematy?", "Where are schematics?", "Wo sind Schematics?", "¿Dónde están los esquemas?", "Où sont les schémas ?", "Де схеми?"],
  chipTrap: ["Pokaż trapy na netherite", "Show traps for netherite", "Zeig Fallen für Netherite", "Muestra trampas para netherite", "Montre les pièges pour netherite", "Покажи пастки на незерит"],
  chipGame: ["Kółko i krzyżyk", "Tic tac toe", "Tic Tac Toe", "Tres en raya", "Morpion", "Хрестики-нулики"],
  ranked: ["Wygrane liczą się do rankingu.", "Wins count for the ranking.", "Siege zählen für die Rangliste.", "Las victorias cuentan para la clasificación.", "Les victoires comptent au classement.", "Перемоги йдуть у рейтинг."],
  guest: ["Zaloguj się, żeby wygrane liczyły się do rankingu.", "Log in to make your wins count for the ranking.", "Melde dich an, damit Siege zählen.", "Inicia sesión para que tus victorias cuenten.", "Connecte-toi pour que tes victoires comptent.", "Увійди, щоб перемоги йшли в рейтинг."],
  help: ["Pokażę Ci, gdzie co jest na stronie i jak tego użyć: konto, pobieranie, oceny, ustawienia. Znajdę też trap w bibliotece po nazwie, autorze, zbroi, totemach albo biomie. Możemy też zagrać.", "I show you where things are on the site and how to use them: account, downloads, ratings, settings. I also find traps in the library by name, author, armor, totems or biome. We can play too.", "Ich zeige dir, wo alles auf der Seite ist: Konto, Downloads, Bewertungen, Einstellungen. Ich finde auch Fallen nach Name, Autor, Rüstung, Totems oder Biom. Spielen können wir auch.", "Te enseño dónde está todo en la web: cuenta, descargas, valoraciones, ajustes. También busco trampas por nombre, autor, armadura, tótems o bioma. Y podemos jugar.", "Je te montre où tout se trouve : compte, téléchargements, notes, réglages. Je trouve aussi des pièges par nom, auteur, armure, totems ou biome. On peut aussi jouer.", "Покажу, де що є на сайті: акаунт, завантаження, оцінки, налаштування. Також знайду пастку за назвою, автором, бронею, тотемами чи біомом. Можемо й зіграти."],
  chipHelp: ["W czym pomożesz?", "What can you help with?", "Wobei hilfst du?", "¿En qué ayudas?", "Tu aides à quoi ?", "Чим допоможеш?"],
} satisfies Record<string, [string, string, string, string, string, string]>;

const ORDER = ["pl", "en", "de", "es", "fr", "uk"];
export type HelperKey = keyof typeof T;
// Languages downloaded later bring their own lines; anything missing is English.
const extra: Record<string, Partial<Record<HelperKey, string>>> = {};
export const addHelperTexts = (lang: string, lines: Partial<Record<HelperKey, string>>) => { extra[lang] = lines; };
export const say = (lang: Lang, key: HelperKey) => extra[lang]?.[key] ?? T[key][ORDER.includes(lang) ? ORDER.indexOf(lang) : 1];
