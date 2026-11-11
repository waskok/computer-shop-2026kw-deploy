# Sklep Komputerowy – Lab 06

Autor: Klaudiusz Waśko K05 

## 1. Środowisko
* Node.js: `v24.19.0` 
* npm: `11.6.1`
* Next.js: `16.3.8`
* React / React DOM: `19.2.8`
* TypeScript: `5.9.3`
* ESLint: `9.39.5`
* tsx: `4.23.15`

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