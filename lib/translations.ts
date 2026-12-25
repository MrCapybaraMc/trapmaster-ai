// Interface strings, keyed by the Polish text that the pages render.
// Text written by users (traps, chat, bios) is never translated.
import { MORE } from "./translationsMore";

export const LANGUAGES = [
  ["pl", "Polski"], ["en", "English"], ["de", "Deutsch"], ["es", "Español"], ["fr", "Français"], ["uk", "Українська"],
] as const;

type Row = [pl: string, en: string, de: string, es: string, fr: string, uk: string];

const ROWS: Row[] = [
  ["Trapy", "Traps", "Fallen", "Trampas", "Pièges", "Пастки"],
  ["Dobierz trap", "Pick a trap", "Falle wählen", "Elegir trampa", "Choisir un piège", "Підібрати пастку"],
  ["Społeczność", "Community", "Community", "Comunidad", "Communauté", "Спільнота"],
  ["Konto", "Account", "Konto", "Cuenta", "Compte", "Акаунт"],
  ["Moje konto", "My account", "Mein Konto", "Mi cuenta", "Mon compte", "Мій акаунт"],
  ["Czat twórców", "Creator chat", "Creator-Chat", "Chat de creadores", "Chat des créateurs", "Чат авторів"],
  ["Czat Trap Creators", "Trap Creators chat", "Trap-Creators-Chat", "Chat de Trap Creators", "Chat des Trap Creators", "Чат Trap Creators"],
  ["Zaloguj się", "Log in", "Anmelden", "Iniciar sesión", "Se connecter", "Увійти"],
  ["Zaloguj się / Załóż konto", "Log in / Sign up", "Anmelden / Registrieren", "Entrar / Registrarse", "Connexion / Inscription", "Увійти / Зареєструватися"],
  ["Trapy i schematy", "Traps and schematics", "Fallen und Schematics", "Trampas y esquemas", "Pièges et schémas", "Пастки та схеми"],
  ["Wszystko za darmo. Do pobierania potrzebne jest tylko konto.", "Everything is free. You only need an account to download.", "Alles kostenlos. Zum Herunterladen brauchst du nur ein Konto.", "Todo gratis. Solo necesitas una cuenta para descargar.", "Tout est gratuit. Un compte suffit pour télécharger.", "Усе безкоштовно. Акаунт потрібен лише для завантаження."],
  ["Przeglądasz jako gość", "You are browsing as a guest", "Du surfst als Gast", "Navegas como invitado", "Vous naviguez en invité", "Ви переглядаєте як гість"],
  ["Do pobierania plików i schematów załóż darmowe konto.", "Create a free account to download files and schematics.", "Erstelle ein kostenloses Konto, um Dateien herunterzuladen.", "Crea una cuenta gratis para descargar archivos.", "Créez un compte gratuit pour télécharger les fichiers.", "Створіть безкоштовний акаунт, щоб завантажувати файли."],
  ["+ Dodaj trap", "+ Add trap", "+ Falle hinzufügen", "+ Añadir trampa", "+ Ajouter un piège", "+ Додати пастку"],
  ["Biblioteka", "Library", "Bibliothek", "Biblioteca", "Bibliothèque", "Бібліотека"],
  ["Backupy", "Backups", "Backups", "Copias", "Sauvegardes", "Резервні"],
  ["Szukaj…", "Search…", "Suchen…", "Buscar…", "Rechercher…", "Пошук…"],
  ["Każda zbroja", "Any armor", "Jede Rüstung", "Cualquier armadura", "Toute armure", "Будь-яка броня"],
  ["Każdy serwer", "Any server", "Jeder Server", "Cualquier servidor", "Tout serveur", "Будь-який сервер"],
  ["Każdy typ", "Any type", "Jeder Typ", "Cualquier tipo", "Tout type", "Будь-який тип"],
  ["Brak trapów dla tych filtrów.", "No traps match these filters.", "Keine Fallen für diese Filter.", "No hay trampas con estos filtros.", "Aucun piège pour ces filtres.", "Немає пасток за цими фільтрами."],
  ["Schematy TrapMasters", "TrapMasters schematics", "TrapMasters-Schematics", "Esquemas TrapMasters", "Schémas TrapMasters", "Схеми TrapMasters"],
  ["⬇ Pobierz schemat", "⬇ Download schematic", "⬇ Schematic laden", "⬇ Descargar esquema", "⬇ Télécharger le schéma", "⬇ Завантажити схему"],
  ["☆ Ulubione", "☆ Favorite", "☆ Favorit", "☆ Favorito", "☆ Favori", "☆ Обране"],
  ["Oceń", "Rate", "Bewerten", "Valorar", "Noter", "Оцінити"],
  ["Opinie", "Reviews", "Bewertungen", "Opiniones", "Avis", "Відгуки"],
  ["Zgłoś błąd", "Report a bug", "Fehler melden", "Reportar error", "Signaler un bug", "Повідомити про помилку"],
  ["Edytuj", "Edit", "Bearbeiten", "Editar", "Modifier", "Редагувати"],
  ["Usuń", "Delete", "Löschen", "Eliminar", "Supprimer", "Видалити"],
  ["Wyślij", "Send", "Senden", "Enviar", "Envoyer", "Надіслати"],
  ["Zapisz", "Save", "Speichern", "Guardar", "Enregistrer", "Зберегти"],
  ["Anuluj", "Cancel", "Abbrechen", "Cancelar", "Annuler", "Скасувати"],
  ["Ludzie, którzy budują trapy, które potem łapią wszystkich innych.", "The people who build the traps that catch everyone else.", "Die Leute, deren Fallen alle anderen erwischen.", "Quienes construyen las trampas que atrapan a todos.", "Ceux qui construisent les pièges où tombent les autres.", "Люди, чиї пастки ловлять усіх інших."],
  ["⬇ Pobierz skina", "⬇ Download skin", "⬇ Skin laden", "⬇ Descargar skin", "⬇ Télécharger le skin", "⬇ Завантажити скін"],
  ["Jeszcze nikogo tu nie ma.", "Nobody here yet.", "Noch niemand hier.", "Aún no hay nadie.", "Personne pour l'instant.", "Тут ще нікого немає."],
  ["Personalizacja", "Personalisation", "Anpassung", "Personalización", "Personnalisation", "Персоналізація"],
  ["Zapisz profil", "Save profile", "Profil speichern", "Guardar perfil", "Enregistrer le profil", "Зберегти профіль"],
  ["Wyloguj się", "Log out", "Abmelden", "Cerrar sesión", "Se déconnecter", "Вийти"],
  ["Ustawienia", "Settings", "Einstellungen", "Ajustes", "Paramètres", "Налаштування"],
  ["Muzyka", "Music", "Musik", "Música", "Musique", "Музика"],
  ["Włączona", "On", "An", "Activada", "Activée", "Увімкнена"],
  ["Wyłączona", "Off", "Aus", "Desactivada", "Désactivée", "Вимкнена"],
  ["Kolor nagłówków", "Heading colour", "Überschriftenfarbe", "Color de títulos", "Couleur des titres", "Колір заголовків"],
  ["Czcionka", "Font", "Schriftart", "Fuente", "Police", "Шрифт"],
  ["Rozmiar tekstu", "Text size", "Textgröße", "Tamaño del texto", "Taille du texte", "Розмір тексту"],
  ["Personalizuj konto", "Customise account", "Konto anpassen", "Personalizar cuenta", "Personnaliser le compte", "Налаштувати акаунт"],
  ["100% ZA DARMO", "100% FREE", "100% KOSTENLOS", "100% GRATIS", "100% GRATUIT", "100% БЕЗКОШТОВНО"],
  ["Wszystko jest darmowe", "Everything is free", "Alles ist kostenlos", "Todo es gratis", "Tout est gratuit", "Усе безкоштовно"],
  ["Przeglądaj trapy", "Browse traps", "Fallen ansehen", "Ver trampas", "Voir les pièges", "Переглянути пастки"],
  ["Forum", "Forum", "Forum", "Foro", "Forum", "Форум"],
  ["Aktualizacje", "Updates", "Updates", "Novedades", "Mises à jour", "Оновлення"],
  ["Ogłoszenia", "Announcements", "Ankündigungen", "Anuncios", "Annonces", "Оголошення"],
  ["Informacje", "Information", "Infos", "Información", "Informations", "Інформація"],
];

const INDEX = { en: 1, de: 2, es: 3, fr: 4, uk: 5 } as const;

export function dictionary(language: string): Map<string, string> {
  const column = INDEX[language as keyof typeof INDEX];
  if (!column) return new Map();
  const all = [...MORE, ...ROWS];
  const map = new Map(all.map((row) => [row[0], row[column]]));
  // Pages that already switch to English themselves render these instead of Polish.
  if (language !== "en") all.forEach((row) => { if (!map.has(row[1])) map.set(row[1], row[column]); });
  return map;
}
