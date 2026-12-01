# Sklep Komputerowy – Lab 09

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

**Jakie zmienne są w `.env.example` i czym różni się `migrate dev` od `migrate deploy`?**
`.env.example` zawiera `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_PORT`, `DATABASE_URL` (wymagane też przez `prisma generate`) i `DATABASE_URL_TEST` (baza testowa z sufiksem `_test`). `migrate dev` tworzy nowe migracje w lokalnym developmencie, a `migrate deploy` nakłada wyłącznie istniejące migracje bez resetu danych.

**Jak zamapowano model, sortowanie, politykę renderowania i jak wypadły testy trwałości?**
`Category` 1:N `Product` (`nameSortKey` z `COLLATE "C"`, `date` `Timestamptz(3)`, FK `RESTRICT`, SQL `CHECK`); adaptery JSON i Prisma dają 100% identyczną kolejność i dane (`test:all` 30/30, dwukrotny seed bez duplikatów). Usunięto `generateStaticParams` i dodano `await connection()` na liście, szczegółach i metadanych (`ƒ`), zmiana `amount` przez `update-stock` przetrwa restart bazy i `npm run start`, a zatrzymana baza wywołuje `error.tsx`.

**Czym różnią się kontener, wolumen i baza?**
Kontener to ulotny proces `postgres:17`, wolumen (`postgres_data`) trzyma pliki na dysku poza kontenerem, a baza (`computer_shop`) to logiczna struktura tabel wewnątrz PostgreSQL.

**Dlaczego `localhost` ma inne znaczenie na hoście i wewnątrz kontenera?**
Na hoście `localhost` wskazuje lokalny komputer ze zmapowanym portem `5432`, a wewnątrz kontenera wyłącznie ten sam kontener.

**Co potwierdza test gotowości (`healthcheck`), a czego jeszcze nie sprawdza?**
`pg_isready` potwierdza, że PostgreSQL przyjmuje połączenia, ale nie sprawdza, czy nałożono migracje i wgrano dane seeda.

**Co robi konfiguracja CLI, generator i adapter uruchomieniowy?**
`prisma.config.ts` konfiguruje CLI (ścieżki, seed, `DATABASE_URL`), generator tworzy kod klienta w `lib/generated/prisma`, a adapter (`@prisma/adapter-pg` + `pg`) wykonuje zapytania SQL w runtime.

**Dlaczego typy klienta nie potwierdzają poprawności danych od użytkownika?**
Typy TypeScript działają tylko podczas kompilacji, więc dane z URL, JSON i CLI trzeba walidować jawnie w runtime.

**Jak sprawdzisz, że moduł bazy nie trafia do przeglądarki?**
`lib/prisma.ts` ma `server-only` (błąd builda w `'use client'`), `DATABASE_URL` nie ma `NEXT_PUBLIC_`, a w bundlach `.next/static` nie ma `pg` ani `prisma`.

**Czym różnią się migracja, generowanie klienta i seed?**
Migracja zmienia schemat bazy (SQL), `prisma generate` buduje lokalny kod klienta TS, a seed ładuje początkowe dane.

**Co oznacza powtarzalność seeda?**
Wielokrotne uruchomienie `prisma db seed` daje ten sam stan bazy (4 kategorie, 100 produktów, 1 użytkownik/koszyk, 4 zamówienia) bez duplikatów.

**Dlaczego transakcja importu nie zastępuje walidacji całego pliku?**
Transakcja zapewnia atomowość zapisu, ale dopiero walidacja przed nią odrzuca od razu błędny plik (np. duplikat ID, złą datę czy `U+0000`).

**Co po zmianie adaptera pozostaje częścią kontraktu repozytorium?**
Interfejs `ProductRepository`, obiekt domenowy `Product` (bez `nameSortKey`), daty ISO z milisekundami, obsługa stanu `0`, zwrot `null` dla brakującego/błędnego ID i wyjątek przy awarii bazy.

**Które ograniczenia działają także przy zapisie poza aplikacją?**
Wszystkie ograniczenia SQL z migracji: PK, `UNIQUE`, FK (`RESTRICT`/`CASCADE`/`SET NULL`), `NOT NULL` i `CHECK`.

**Dlaczego poprawny zapis nie gwarantuje, że buforowana strona od razu go pokaże?**
Bo statyczna lub cache'owana strona zwraca stary snapshot zamiast pytać bazę — dlatego widoki katalogu i szczegółów używają `await connection()`.

**Rozszerzenie 1 – Model koszyka:**
Dodano `User` (pola zgodne z Better Auth bez hasła), `Cart` (`userId @unique`, `Cascade`) i `CartItem` (`@@unique([cartId, productId])`, `Cascade` po koszyku, `Restrict` po produkcie, SQL `CHECK (quantity BETWEEN 1 AND 99)`).

**Rozszerzenie 2 – Historia zamówień:**
Dodano `Order`, `OrderItem`, enum `OrderStatus`, 4 deterministyczne zamówienia (`ORD-2026-0001..0004`), kwoty w groszach (`BigInt` na sumach), SQL `CHECK` oraz `productId Int?` (`SetNull`) z pełnym snapshotem produktu — zmiana ceny ani usunięcie produktu nie zmienia historii.

**Rozszerzenie 3 – Indeksy i zapytania (`benchmark:index`):**
Dla `WHERE categoryId = 2 AND amount = 0 ORDER BY date DESC, id ASC` na 50 000 rekordach indeks `("categoryId", "amount", "date" DESC, "id" ASC)` przyspieszył zapytanie z `4.586 ms` (`1113` buforów) do `1.321 ms` (`631` buforów); indeks zajmuje `2008 kB` (tabela `8816 kB`) i zwiększa koszt zapisów, a przy 100 rekordach PostgreSQL i tak wybiera `Seq Scan` (`0.051 ms`, 3 strony), więc nie dodano go na stałe.

**Rozszerzenie 4 – Zapis współbieżny (`test:concurrency`):**
Atomowy warunkowy `UPDATE` (`updateMany` z `amount >= qty` i `decrement`) pod `READ COMMITTED` — w 5/5 rund wyścigu 2 klientów o ostatnią sztukę wygrała dokładnie 1 próba (stan końcowy `0`); przy ewentualnym `SERIALIZABLE` w checkoutcie wymagana jest obsługa konfliktu `40001`/`P2034` z ponawianiem i ponowny test transakcji.

**Jaka jest konfiguracja OAuth, migracje i miejsce ustalania właściciela z sesji (Lab 09)?**
GitHub OAuth App (`http://localhost:3000`, callback `http://localhost:3000/api/auth/callback/github`, zakres `read:user` i `user:email`, zmienne w `.env.example` bez `NEXT_PUBLIC_`). Migracje: `auth_models` (`Session`, `Account`, `Verification` powiązane z `User` z Lab 08) oraz `order_idempotency` (`Order.idempotencyKey` z `UNIQUE (userId, idempotencyKey)` i SQL `CHECK`). Właściciela z sesji serwera ustalają `lib/session.ts` (`getCurrentSession` przez `auth.api.getSession({ headers: await headers() })`) oraz `lib/cart-protected.ts` (`resolveAuthenticatedUserId`) i `lib/orders-protected.ts`.

**Jaki jest kontrakt koszyka, polityka ilości, wynik testów A/B i ograniczenia?**
Operacje: `getMyCart`, atomowe `addProduct` (`INSERT ... ON CONFLICT DO UPDATE`), `setQuantity` (`FOR UPDATE`) i `removeItem` (`deleteMany` z `userId`); koszyk tworzony jest przy pierwszym zapisie, nie rezerwuje stanu, przyjmuje ilość `1..99` i `<= Product.amount` (`0` jest błędem), a ceny/sumy liczy na serwerze w dokładnych groszach (`BigInt`). Testy na `computer_shop_test` potwierdziły izolację A/B (podmiana `itemId` B daje `NOT_FOUND` i nie zmienia koszyka B), odmowę bez sesji / z fałszywym cookie / po unieważnieniu sesji, równoległe `addProduct` i `CHECK 0/100`. Ograniczenia: lokalny HTTP `localhost:3000` (HTTPS w Lab 10), brak płatności i operacji administratora.

**Co potwierdza dostawca OAuth, a co musi sprawdzić sklep?**
GitHub potwierdza wyłącznie tożsamość użytkownika (uwierzytelnianie), natomiast sklep sam tworzy sesję w bazie i przy każdej operacji sprawdza uprawnienia oraz własność zasobów (autoryzację).

**Czym różnią się identyfikator konta GitHub, ID użytkownika w bazie i token sesji?**
ID GitHub (`Account.accountId`) to zewnętrzny numer konta u dostawcy, ID użytkownika (`User.id`) to wewnętrzny klucz właściciela w bazie sklepu, a token sesji (`Session.token`) to tymczasowy sekret z ciasteczka potwierdzający aktywne logowanie.

**Dlaczego poprawny callback nie wystarcza do autoryzowania koszyka?**
Bo callback potwierdza tylko moment logowania, a przy późniejszych żądaniach do koszyka serwer musi osobno zweryfikować ważność sesji w bazie i sprawdzić, czy modyfikowany zasób należy do `session.user.id`.

**Dlaczego limit ilości w koszyku nie zapewnia dostępności podczas zakupu?**
Bo koszyk nie rezerwuje towaru ani nie zmniejsza `Product.amount`, więc stan magazynowy może spaść między dodaniem do koszyka a finalizacją zakupu.

**Co wymusza unikalna para kluczy i dlaczego nie zastępuje kontroli właściciela?**
`@@unique([cartId, productId])` zapobiega duplikatom tego samego produktu w jednym koszyku, ale nie sprawdza, czy dany `cartId` należy do aktualnie zalogowanego użytkownika.

**Dlaczego cena przesłana przez przeglądarkę nie jest wiarygodna?**
Bo użytkownik może dowolnie zmodyfikować żądanie HTTP lub pola formularza, dlatego ceny i sumy zawsze muszą być odczytywane i liczone na serwerze z bazy danych.

**Dlaczego `use server` nie oznacza automatycznie autoryzacji?**
Bo `'use server'` wystawia publicznie wywoływalny endpoint HTTP dla akcji — bez jawnego sprawdzenia sesji i właściciela w środku funkcji może go wywołać każdy.

**Jak użytkownik może wywołać akcję mimo ukrytego przycisku?**
Może wysłać bezpośrednie żądanie `POST` z DevTools, `fetch` lub `curl` z identyfikatorem akcji i zmodyfikowanym ciałem żądania, całkowicie omijając interfejs UI.

**Co się stanie przy podmianie `itemId` na pozycję innej osoby?**
Zapytanie w bazie jest ograniczone jednocześnie do `id = itemId` i `cart.userId = session.user.id`, więc serwer nie modyfikuje cudzego koszyka i zwraca identyczną bezpieczną odmowę (`NOT_FOUND`) jak dla nieistniejącego ID.
