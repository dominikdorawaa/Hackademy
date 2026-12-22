# 🎓 Hackademy

Polska platforma edukacyjna umożliwiająca naukę cyberbezpieczeństwa poprzez interaktywne ćwiczenia typu CTF (Capture The Flag).

## 🎯 O projekcie

Hackademy wypełnia lukę na polskim rynku edukacji w zakresie cyberbezpieczeństwa, oferując:
- Polskojęzyczne ścieżki edukacyjne
- Praktyczne zadania w bezpiecznym, izolowanym środowisku
- Interaktywną metodę nauczania przez praktykę

## 🌍 Wersja Live

Platforma jest dostępna online Możesz ją przetestować pod adresem:
👉 **[https://hackademy.app](https://hackademy.app)**

---

## ✨ Funkcjonalności

### 👤 Dla użytkowników

- **✅ Rejestracja i uwierzytelnianie**  
  Logowanie przez email oraz SSO (Google)

- **📊 Dashboard użytkownika**  
  Śledzenie postępów i rekomendacje ścieżek edukacyjnych

- **🎮 Interaktywne laboratoria**  
  Izolowane środowiska (kontenery/VM) do wykonywania zadań

- **💡 System podpowiedzi**  
  Hinty ułatwiające naukę bez ujawniania pełnego rozwiązania

- **📚 Samouczek**  
  Interaktywny tutorial wprowadzający nowych użytkowników

- **🏆 System rankingowy**  
  Punkty XP, odznaki, statystyki i porównywanie wyników

- **⚔️ Tryb rywalizacji**  
  Wspólna gra w czasie rzeczywistym

### 🎓 Dla ekspertów

- **📝 Edytor zadań**  
  Tworzenie i edycja scenariuszy CTF

- **🗂️ Zarządzanie kursami**  
  Tworzenie modułów i ścieżek edukacyjnych

- **🎯 Metadane zadań**  
  Definiowanie poziomu trudności i czasu rozwiązania

- **📋 Szablony zadań**  
  Gotowe wzorce do szybkiego tworzenia treści

### 🔐 Dla administratorów

- **🔧 Panel administracyjny**  
  Pełna kontrola nad platformą

- **👥 Zarządzanie użytkownikami**  
  Tworzenie, usuwanie i zmiana ról

- **🔒 Audyt bezpieczeństwa**  
  Logi i monitoring aktywności

---

## 🛠️ Technologie

### Frontend
- React 18+
- TailwindCSS
- JavaScript

### Backend
- Java
- Spring Boot
- REST API
- JWT/OAuth2

### Baza danych
- PostgreSQL

---

## Uruchomienie lokalne przez run.sh

Na Linuksie uruchom `./run.sh` z katalogu projektu. Skrypt uruchamia PostgreSQL i backend przez Docker Compose oraz frontend przez `npm run dev`, z automatycznym odświeżaniem po zmianach w kodzie. Możesz wywołać go również z innego katalogu, podając pełną ścieżkę do pliku.

Wymagane są działający Docker Engine z Docker Compose, Node.js z npm, curl oraz polecenia flock i setsid (pakiet util-linux). Bez istniejącego `.env` potrzebny jest również openssl; skrypt tworzy wtedy lokalny `.env` z losowymi wartościami `DB_PASSWORD`, dostępnym tylko dla właściciela. Istniejącego `.env` nie nadpisuje. Przy każdym uruchomieniu wykonuje `npm ci` i buduje backend, więc pierwszy start może potrwać kilka minut.

Frontend działa pod `http://localhost:5173`, a backend pod `http://localhost:8080`. Porty 5173, 8080 i 15432 muszą być dostępne. Skrypt korzysta z lokalnej bazy Compose; adres `DB_URL` z istniejącego `.env` nie jest używany. Nie uruchamiaj równocześnie frontendowego kontenera Compose, ponieważ korzysta z tego samego portu co Vite.

Jeśli `.env` zaginie, a wolumen lokalnej bazy nadal istnieje, skrypt zatrzyma się przed wygenerowaniem nowych haseł. Przywróć poprzedni `.env` albo utwórz go z dotychczasowym hasłem bazy w `DB_PASSWORD` oraz `CLERK_ISSUER`. Nowe losowe hasło nie zmienia hasła w istniejącej bazie. Skrypt nie usuwa wolumenu ani jego danych.

Przed oczekiwaniem na API skrypt sprawdza logowanie do bazy. Jeśli backend zakończy pracę lub zacznie się restartować, od razu wypisze błąd i ostatnie logi, zamiast czekać na pełny limit startu.

Zatrzymaj aplikację przez Ctrl+C. Skrypt kończy frontend i zatrzymuje tylko te usługi backendu i bazy, które przed jego uruchomieniem nie były aktywne. Wolumen bazy zostaje zachowany. Usługi uruchomione wcześniej pozostają aktywne. Ponowne uruchomienie drugiej instancji `run.sh` dla tego samego katalogu jest blokowane.

## Uruchomienie lokalne przez Docker Compose

1. Skopiuj `.env.example` do `.env` w katalogu głównym i ustaw własne `DB_PASSWORD` oraz `CLERK_ISSUER`. Jeżeli masz już `.env`, nie nadpisuj go; sprawdź tylko te dwie zmienne. Ustaw klucz publiczny w `client/.env.local` jako `VITE_CLERK_PUBLISHABLE_KEY` oraz adres Frontend API Clerka w głównym `.env` jako `CLERK_ISSUER`. Szczegóły przełączenia i importu kont opisuje [procedura Clerka](docs/clerk-migration.md).
2. Uruchom `docker compose up --build -d` z katalogu głównego projektu.
3. Otwórz `http://localhost:5173`. Backend odpowiada pod `http://localhost:8080/health`.

Płatności testowe w Sklepie i przy zakupie Premium są lokalnie włączone. Wyłączysz je przez `SHOP_TEST_PAYMENTS=false` w głównym `.env`. Poza Compose, także na produkcji, domyślnie są wyłączone.

Compose uruchamia własny PostgreSQL w trwałym wolumenie. Nie używa adresu zewnętrznej bazy z istniejącego `.env`, więc lokalne uruchomienie nie zmieni danych produkcyjnych. Flyway przygotowuje schemat bazy przy starcie backendu z migracji w `db/schema`, a Hibernate sprawdza jego zgodność. Nowa baza zawiera tylko definicje odznak; pierwsze konto administratora nadaj ręcznie po rejestracji poleceniem `UPDATE users SET role = 'ADMIN' WHERE username = '...'`. Zatrzymaj usługi przez `docker compose down`; wolumen bazy zostaje zachowany.

Backend łączy się z bazą przez `DB_URL`, `DB_USERNAME` i `DB_PASSWORD`. Jeśli ustawiony jest niepusty `DATABASE_URL` w formacie `postgres://` lub `postgresql://`, jak na Heroku, ma pierwszeństwo przed `DB_*` i `application.yml`. Połączenie z niego zawsze wymaga SSL: brakujący lub słabszy `sslmode` zmienia się na `require`, a `verify-ca` i `verify-full` pozostają bez zmian.

## Wdrożenie produkcyjne

Frontend działa na Cloudflare Pages, a backend i baza na Heroku. Architekturę, wdrażanie, konfigurację, kopie zapasowe i procedurę powrotu opisuje [docs/deployment.md](docs/deployment.md).

## CORS

Jedną listę originów dla REST API, SockJS i handshake WebSocket ustawia `CORS_ALLOWED_ORIGINS`, oddzielając wpisy przecinkami, np. `https://hackademy.app,http://localhost:5173`. Bez tej zmiennej backend używa `FRONTEND_URL`, a bez obu `http://localhost:5173`. Każdy wpis to dokładny origin `scheme://host[:port]` z `http` lub `https`, bez ścieżki i bez `*`; błędny wpis zatrzymuje start aplikacji. Inne originy, w tym `www.hackademy.app` i podglądy Cloudflare Pages, trzeba dopisać jawnie.

Przeglądarka może wysyłać metody `GET`, `POST`, `PUT`, `PATCH` i `DELETE` oraz nagłówki `Authorization` i `Content-Type`. Credentials są włączone, bo transporty XHR klienta SockJS wysyłają żądania z `withCredentials`; API nie korzysta z ciasteczek i token przekazuje w nagłówku. Kontrolery nie mają własnych adnotacji `@CrossOrigin`.

## Uwierzytelnianie WebSocket

Endpoint `/ws` korzysta z SockJS i STOMP. Transport HTTP jest dostępny bez tokena, ponieważ przeglądarka przesyła JWT w nagłówku `Authorization: Bearer <token>` ramki STOMP `CONNECT`, a nie w handshake HTTP. Brak ważnego tokena kończy próbę połączenia błędem STOMP; nieuwierzytelniony klient nie może wysyłać wiadomości ani subskrybować kanałów. Nie przekazuj tokena w adresie URL.

Dozwolone originy są te same co dla REST API (sekcja „CORS”). Po zalogowaniu Spring wiąże sesję STOMP z użytkownikiem tokena. Klient może subskrybować wyłącznie własny `/user/queue/realtime`; wysyłanie ramek `SEND` i subskrypcje innych kanałów są odrzucane.

Navbar, Arena, lista znajomych i status rozgrywki korzystają ze wspólnego `RealtimeProvider`. Backend wysyła `STATE` z aktualnym stanem odbiorcy po zmianie; zmiany znajomości są dostarczane dopiero po commitcie. Osobny executor zwalnia połączenie transakcji przed odczytem stanu. Powiadomienia nie uruchamiają dodatkowych żądań HTTP.

Po potwierdzeniu subskrypcji przez `READY` frontend pobiera `/api/realtime/state`. Powtarza synchronizację po reconnect i powrocie do widocznej karty. Numer rewizji i identyfikator uruchomienia serwera chronią przed duplikatami i spóźnionymi odpowiedziami. Akcje nadal używają HTTP, a wylogowanie zamyka połączenie i czyści stan konta. Nie ma okresowego pollingu zaproszeń, wyzwań ani statusu meczu. Reakcje Quick Chat docierają do obu graczy w tym samym stanie meczu, a stary czat tekstowy razem z jego pollingiem został usunięty.

Po dołączeniu do kolejki backend próbuje od razu znaleźć mecz. Istniejący harmonogram pozostaje zabezpieczeniem dla pozostałych oczekujących graczy. Broker i stan Areny nadal działają w pamięci jednej instancji; skalowanie na wiele instancji wymaga współdzielonego brokera i stanu rozgrywek.

Znalezienie meczu lub przyjęcie wyzwania automatycznie przenosi obu graczy na ekran walki awatarów (`/arena/battle/:id`), także gdy czekają na stronie znajomych. Serwer prowadzi walkę: losuje pytania, przyjmuje odpowiedzi, liczy obrażenia i kończy mecz, a stan rundy trafia do obu graczy przez `STATE`. Arena pokazuje dołączanie do kolejki, szukanie przeciwnika i możliwość anulowania. Przy braku połączenia przyciski rozpoczęcia oczekiwania są zablokowane z widocznym komunikatem.

Lokalny frontend i backend uruchamiaj z tej samej wersji repozytorium. Po zmianach backendu zrestartuj uruchomienie w IntelliJ albo przebuduj kontener. Starszy backend bez `/api/realtime/state` i obsługi `/user/queue/realtime` nie obsłuży aktualnego frontendu; działający endpoint `/ws/info` powinien odpowiadać 200.

Warunki, wyniki i instrukcja powtórzenia testu 1000 użytkowników są w [raporcie realtime](docs/performance/realtime-1000-users.md).

## Szkice i publikacja materiałów

Panel treści pozwala zapisywać szkice ścieżek i pokoi, publikować je, ukrywać bez usuwania postępów oraz oglądać podgląd w widoku gracza. Zapis obejmuje cały edytor i sprawdza równoczesne zmiany. Wymagania walidacji, limity, API i testy opisuje [decyzja o publikacji materiałów](docs/adr/content-publication.md).

Administrator może w sekcji Ścieżki wybrać „Importuj JSON”, obejrzeć, skopiować lub pobrać przykład i wgrać całą nową ścieżkę. Import zapisuje ścieżkę, rozdziały, pokoje, podpowiedzi i zadania jako szkice w jednej transakcji. Błędny plik nie zapisuje żadnego elementu; lista błędów wskazuje pozycje w strukturze. Bannery, pliki pokoi i publikację dodaje się później w edytorze. Format i limity opisuje [ADR 0002](docs/adr/0002-json-content-import.md).

W edytorze istniejącej ścieżki „Importuj pokoje z JSON” dopisuje nowe pokoje jako szkice do wybranego rozdziału, bez zmiany obecnych materiałów, postępów i statusu publikacji ścieżki. Przed importem edytor chroni niezapisane zmiany; backend sprawdza wersję ścieżki i tytuły pokoi w rozdziale.

Nie ma osobnej sekcji pokoi CTF. Pokoje typu Teoria i CTF są w zakładce „Pokoje” i należą do ścieżek. Oba typy rozwiązuje się przez zadania; w pokoju CTF odpowiedzią zadania jest flaga. Migracja V37 zamieniła dawne flagi pokoi na zadania z flagą i oznaczyła je jako ukończone dla graczy, którzy rozwiązali pokój. Migracja V36 przeniosła dawne samodzielne pokoje CTF do ścieżki „Zadania CTF”, a samouczki VM i VPN do ścieżki „Pierwsze kroki”, bez zmiany rozwiązań, XP i punktów.

## Testy backendu

Uruchom Docker Engine, a następnie wykonaj `mvn -B -ntp verify` w katalogu `server`. Testcontainers sam uruchamia PostgreSQL, a Flyway przygotowuje schemat testowej bazy; nie trzeba ustawiać `DB_URL` ani używać bazy z `.env`. Ten sam zestaw testów wykonuje workflow `Backend` dla każdego pull requestu. Wynik i logi są dostępne w zakładce Actions oraz w Checks danego PR.

## Testy frontendu

W katalogu `client` wykonaj `npm ci`, a następnie `npm test`. Sam zestaw testów logowania i chronionych tras uruchomisz przez `npm run test:integration`. Workflow `Frontend` wykonuje lint, build z kontrolą typów i pełny zestaw testów na każdym pull requeście.

Teksty interfejsu przechodzą przez `t('Polski tekst')` z `client/src/i18n`. Kluczem jest polski tekst, a angielskie tłumaczenia są w `client/src/i18n/en`; brak tłumaczenia albo parametru zgłasza `npm run typecheck`. Komunikaty z API tłumaczy `serverText` na podstawie `en/server.ts`. Język jest stały do przeładowania strony, bo wiele modułów tworzy teksty przy imporcie: `startLanguage` musi zadziałać przed importem modułów z `t`, a przełącznik otwiera drugi adres zamiast zmieniać stan. Adresy wersji językowych i strony publiczne opisuje [docs/deployment.md](docs/deployment.md#języki-i-strony-publiczne).

Testy korzystają z Vitest, React Testing Library, `user-event` i matcherów `jest-dom`. Helper `src/test/renderWithAuth.tsx` renderuje trasy z `MemoryRouter` i prawdziwym `AuthProvider`. Sesję Clerka przygotowuje `setClerkSession()` z `src/test/clerk.tsx`. Mock SDK jest ograniczony do testów. Produkcyjny kod nie przechowuje tokenów w localStorage.

MSW przechwytuje API bez uruchamiania backendu. Handlery w `src/test/mocks/handlers.ts` używają typów z `src/types/api.ts` i adresu z `apiConfig.ts`. Nadpisuj odpowiedzi dla danego scenariusza przez `server.use(...)`; konfiguracja automatycznie resetuje handlery, czyści DOM i storage po każdym teście. Żądanie bez handlera jest błędem.

## Tailwind i shadcn/ui

Tailwind 4 działa przez plugin Vite i import w `client/src/index.css`, razem z Preflightem. Nie wymaga konfiguracji v3 ani PostCSS. Style bazowe są w warstwie `base`, a własne style komponentów w `components`, dzięki czemu klasy użytkowe Tailwinda mogą je nadpisywać. Istniejący kontener strony używa klasy `hackademy-container`; `container` jest klasą Tailwinda.

W katalogu `client` dodawaj komponenty poleceniem `npx shadcn@latest add <nazwa>`. Konfiguracja `components.json` generuje TSX w `src/components/ui`, ze stylem `new-york` i aliasem `@/`. Gotowe są Button, Input, Card i Label. Helper `cn` jest dostępny przez `@/lib/utils` i korzysta z pakietu `cn` używanego przez aktualny generator shadcn.

Tokeny shadcn są w `src/styles/theme.css` i odwołują się do istniejącej palety Hackademy: niebieski jest kolorem głównym, czerwony oznacza akcje destrukcyjne, a tła, teksty i obramowania korzystają z obecnych zmiennych. `ThemeProvider` nadal steruje atrybutem `data-theme` i zapisem `app-theme`; ten sam atrybut obsługuje wariant `dark:`. Domyślny motyw jest ciemny.

Style zgodności starych formularzy nie obejmują elementów z `data-slot`, używanych przez shadcn. Przy generowaniu kolejnych komponentów zachowuj ten atrybut oraz zasady repozytorium, w tym brak komentarzy w nowym kodzie. `npm test` sprawdza także kompilację CSS produkcyjnego i działanie podstawowych komponentów shadcn.

## Profile użytkowników

Profil to wizytówka z bio, zainteresowaniami, własnym awatarem Hackademy i gablotą maksymalnie trzech zdobytych odznak. Formularz „Edytuj profil” zapisuje opis do 500 znaków, do pięciu zainteresowań i uporządkowany wybór odznak przez `PATCH /api/user/me/profile`. Bez własnego wyboru gablota prezentuje trzy ostatnie odznaki. Nowe konto przechodzi onboarding z pingwinem Bitem: powitanie, obowiązkowe utworzenie i zatwierdzenie awatara, a potem krótki przewodnik, który można pominąć (opis w `docs/design/onboarding.md`).

Kolekcja obejmuje zdobyte i niezdobyte osiągnięcia. Paski postępu są widoczne tylko w pełnym katalogu, który otwiera się w oknie z wyszukiwaniem, filtrami, popularnością globalną i paginacją po sześć wpisów. Obok kalendarza są statystyki nauki: rekord jednego dnia, najdłuższa seria, data najaktywniejszego dnia i średnia liczba rozwiązań w aktywnym dniu. Wszystkie dotyczą ostatnich dwunastu tygodni. Profil nie ma przycisku udostępniania; jego adres nadal wymaga zalogowania. Ostatnio ukończone pokoje, XP, poziom, awans i Elo pozostają w dashboardzie.

Decyzje projektowe i zasady widoczności opisuje [ADR profili](docs/adr/user-profiles.md). Znaczenie XP, rang i aktywności wyjaśnia [słownik](docs/glossary.md).
