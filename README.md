# Sklep Komputerowy – Lab 08

Autor: Klaudiusz Waśko K05 

## 1. Środowisko
* Node.js: `v24.19.0`
* npm: `11.6.1`
* Next.js: `16.3.8`
* React / React DOM: `19.2.8`
* TypeScript: `5.9.3`
* ESLint: `9.39.5`
* tsx: `4.23.15`
* Tailwind CSS: `4.3.5`
* @tailwindcss/postcss: `4.3.5`
* PostCSS: `8.5.33`
* Docker / Docker Compose: `29.8.2` / `v5.6.0`
* Baza danych: obraz `postgres:17` (`PostgreSQL 17.12`)
* Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-pg`): `7.10.1`
* pg / @types/pg: `8.23.1`
* dotenv: `18.0.10`

## 2. Uruchomienie i weryfikacja
```bash
npm ci
npm run generate-data
npm run lint
npm run test
npm run build
npm run start
```
**Wynik sprawdzeń:** `lint` (0 błędów), `test` - wszystkie testy zaliczone, `build` oraz `start` działają poprawnie - sprawdzono `/`, `/product-list`, `/basket`, `/order-history`, `/about` oraz `404`.

**Czym różnią się `page.tsx` i `layout.tsx`?**
`page.tsx` definiuje unikalny widok dla konkretnego adresu URL, natomiast `layout.tsx` to wspólny szablon opakowujący podstrony, który nie montuje się od nowa przy zmianie trasy.

**Czy do publicznej strony potrzeba osobnego layoutu?**
Nie, wystarcza jeden główny `RootLayout` w `app/layout.tsx`.

**Co w nawigacji przez `Link` pozostaje wspólne?**
Wspólny pozostaje `RootLayout` (nagłówek, menu, stopka) oraz stan po stronie klienta – podmieniana jest wyłącznie zawartość `<main>`.

**Gdzie wykonuje się funkcja repozytorium?**
Wyłącznie po stronie serwera w środowisku Node.js (chroniona przez `server-only`).

**Jakie dane trafiają do przeglądarki?**
Wyrenderowany HTML oraz ładunek RSC zawierający wyłącznie przefiltrowaną i posortowaną tablicę produktów dla danego widoku.

**Dlaczego import całego JSON do komponentu klienta zmienia architekturę?**
Ponieważ dołącza cały plik danych do paczki JS wysyłanej do przeglądarki, zwiększa rozmiar bundla i przenosi filtrowanie oraz sortowanie na urządzenie użytkownika.

**Czy `use client` wyklucza początkowe renderowanie HTML na serwerze?**
Nie, komponenty z `use client` również są wstępnie renderowane do HTML na serwerze (SSR), a następnie przechodzą hydratację w przeglądarce.

**Dlaczego brak funkcjonalności nie jest awarią?**
Brak gotowego koszyka czy historii zamówień to zaplanowany stan aplikacji (placeholder), a nie nieoczekiwany wyjątek wykonania (runtime error).

**Czy granica `error.tsx` przechwytuje błąd layoutu w tym samym segmencie?**
Nie, ponieważ w drzewie komponentów `layout.tsx` znajduje się wyżej niż `error.tsx` z tego samego folderu (błąd layoutu złapie dopiero `error.tsx` nadrzędnego segmentu lub `global-error.tsx`).

**Dlaczego widok „nie znaleziono” nie zawsze oznacza HTTP 404 w odpowiedzi strumieniowej?**
Przy streamingu nagłówki HTTP ze statusem `200 OK` są wysyłane przed zakończeniem renderowania komponentów, więc późniejsze wywołanie `notFound()` może już tylko wstrzyknąć widok 404 i tag `noindex` do strumienia HTML.

**Dlaczego awaria podczas prerenderowania (`build`) nie jest testem błędu obsługiwanego dopiero przy żądaniu?**
Ponieważ przerywa proces kompilacji na etapie budowania statycznych stron, zanim aplikacja zostanie uruchomiona i zacznie obsługiwać rzeczywiste żądania HTTP w runtime.

**Czym różnią się błędny format identyfikatora, brak produktu i awaria?**
Błędny format (`abc`, `0`, `-1`, `01`, poza zakresem) jest odrzucany walidacją przed odpytaniem repozytorium (`notFound()`), brak produktu oznacza poprawne ID nieobecne w danych (`null` → `notFound()`), a awaria to nieoczekiwany wyjątek serwera obsługiwany przez granicę błędu `error.tsx`, nigdy przez `notFound()`.

**Dlaczego folder `[id]` nie oznacza sam w sobie, że strona zawsze renderuje się dopiero przy żądaniu?**
Ponieważ użycie `generateStaticParams` pozwala Next.js wyrenderować wybrane ścieżki `[id]` statycznie już podczas `build`, zamiast dopiero przy żądaniu użytkownika.

**Gdzie wykonują się odczyt danych i walidacja?**
Wyłącznie po stronie serwera - w komponencie serwerowym strony, `generateMetadata` oraz module repozytorium chronionym przez `server-only`.

**Dlaczego walidujemy adres mimo kontrolek ograniczających wybór?**
Bo użytkownik może ręcznie edytować pasek adresu lub otworzyć zmodyfikowany link z dowolnymi parametrami poza kontrolkami formularza.

**Co się stanie po przesłaniu tego samego klucza dwa razy?**
Next.js przekazuje w `searchParams` tablicę wartości (`string[]`), co parser rozpoznaje jako powtórzony parametr, przywraca wartość domyślną i wyświetla krótki komunikat ostrzegawczy.

**Dlaczego filtr w `useState` nie odtwarza widoku z udostępnionego linku?**
Stan `useState` istnieje tylko lokalnie w pamięci przeglądarki i znika po odświeżeniu lub otwarciu linku na innym urządzeniu, podczas gdy URL jednoznacznie przenosi stan filtrów.

**Co zachowuje nawigacja przez `Link`, a co pełne przeładowanie strony?**
Nawigacja przez `Link` podmienia tylko zmienioną zawartość bez przeładowania dokumentu (zachowuje layout, stan klienta i historię Wstecz/Dalej), a pełne przeładowanie buduje stronę od zera (zachowuje wyłącznie stan zapisany w URL).

**Dlaczego komponent z `use client` może otrzymać początkowy HTML z serwera?**
Ponieważ Next.js wykonuje wstępne renderowanie (SSR) również dla komponentów klienckich, aby przeglądarka dostała gotowy HTML jeszcze przed hydratacją JS.

**Czy wyróżnienie sekcji wymaga pobrania całego katalogu do przeglądarki?**
Nie - komponent `MainNav` używa wyłącznie hooka `usePathname()` do odczytu bieżącej ścieżki URL i nie pobiera żadnych danych produktów.

**Jak wygląda porównanie wejścia bezpośredniego vs `Link` w Network i dlaczego brak produktu może zwracać HTTP 200?**
Wejście bezpośrednie pobiera pełny dokument HTML (`Document`), a przejście przez `Link` pobiera jedynie ładunek RSC (`?_rsc=...`). Przy streamingu z `loading.tsx` serwer wysyła nagłówki `200 OK` od razu, więc późniejsze wywołanie `notFound()` wstrzykuje widok błędu 404 i tag `noindex` do strumienia HTML zamiast zmieniać kod HTTP.