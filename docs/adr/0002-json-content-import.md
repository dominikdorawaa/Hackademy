# ADR 0002: Import materiałów z JSON

## Import ścieżek

Administrator w sekcji Ścieżki wgrywa dokument UTF-8 zawierający jedną nową ścieżkę. Import zawsze tworzy szkic ścieżki i szkice pokoi typu PATH. Ekspert i zwykły użytkownik nie mogą wywołać importu. Publikacja, bannery i pliki do pobrania są dostępne później w istniejącym edytorze.

Format i przykład są dostępne w oknie importu do skopiowania lub pobrania. Źródło przykładu: `client/src/data/path-import-example.json`.

| Obiekt | Pola wymagane | Pola opcjonalne |
| --- | --- | --- |
| Ścieżka | `title`, `description`, `chapters` | `unlockMode` (domyślnie `OPEN`) |
| Rozdział | `title`, `rooms` | brak |
| Pokój | `title`, `description`, `difficulty`, `category`, `points` (pokój CTF może je pominąć), `tasks` | `roomType` (`PATH` dla teorii albo `CTF`, domyślnie `PATH`), `requiresVpn` (domyślnie `false`), `hints` |
| Zadanie | `title`, `content` | `question`, `answer` |

`chapters`, `rooms`, `hints` i `tasks` są listami. Listy rozdziałów i pokoi nie mogą być puste. Pominięte listy podpowiedzi i zadań są puste. `hints` zawiera teksty podpowiedzi. Każdy pokój ma co najmniej jedno zadanie. W pokoju teorii pytanie wymaga odpowiedzi, a odpowiedź wymaga pytania. W pokoju CTF odpowiedź zadania jest flagą: jest wymagana, pytanie jest opcjonalne, a XP wynika z trudności. Treść zadania obsługuje wyłącznie HTML formatowania zgodny z edytorem; niedozwolony HTML jest usuwany i nie może pozostawić pustej treści.

Tryby odblokowania: `OPEN`, `CHAPTER`, `ROOM`. Trudność: `EASY`, `MEDIUM`, `HARD`, `INSANE`. Punkty pokoi PATH są podawane jako nieujemna liczba całkowita do 2147483647. Kolejność list określa kolejność rozdziałów, pokoi, podpowiedzi i zadań. Tytuły są przycinane na początku i końcu; tytuły pokoi muszą być różne w obrębie rozdziału (wielkość liter jest rozróżniana). Tytuły Tutorial VM i Tutorial VPN są zarezerwowane, niezależnie od wielkości liter. Powtórzenia tytułów w różnych rozdziałach i ścieżkach są dozwolone.

Limity: 5 MB na plik, 100 rozdziałów, 500 pokoi łącznie, 100 podpowiedzi i 100 zadań na pokój. Maksymalne długości: tytuł ścieżki i rozdziału 120, tytuł pokoju i zadania 255, opis pokoju 200, opis ścieżki i treść zadania 20000, kategoria 255, podpowiedź i pytanie 2000, odpowiedź 255 znaków.

Opis pokoju jest widoczny na karcie w ścieżce i na górze pokoju; materiał należy do treści zadań. Na czas przejścia import przyjmuje też dawny format z polem `shortDescription` (do 100 znaków) i opisem do 20000 znaków. Opisem pokoju zostaje wtedy `shortDescription`, a gdy go brak, początek opisu do 200 znaków, ucięty na końcu ostatniego mieszczącego się zdania, linii albo słowa. Pozostała część opisu trafia jako akapit na początek treści pierwszego zadania (ta sama reguła co migracja V51), więc pierwsze zadanie nie może po tym przekroczyć 20000 znaków. Dawny format, kolumnę `rooms.short_description` i alias `shortDescription` w danych pokoju na mapie ścieżki usunie osobny PR po wdrożeniu nowego frontendu.

Nieznane pola, identyfikatory istniejących materiałów, pola publikacji, bannery i pliki są odrzucane. Typy są sprawdzane bez konwersji, np. `points: "30"` i `requiresVpn: "false"` są błędne. Opcjonalne teksty mogą być null; opcjonalne listy, tryb i boolean po podaniu muszą mieć poprawny typ. Powtórzone klucze JSON i dodatkowa treść po dokumencie są błędami składni. Przy błędnej składni zwracany jest błąd pliku; przy poprawnej składni zbierane są błędy wszystkich elementów, z pozycją od 1, np. `rozdział 2, pokój 3, zadanie 1: answer`.

`POST /api/admin/content/paths/import`, multipart z częścią `file`, zwraca 201 i szczegóły nowej ścieżki zgodne z edytorem. Przy walidacji zwraca 400 z `message` i mapą `fields`. Cała struktura jest zapisywana w jednej transakcji, także błąd podczas zapisu wycofuje wszystkie nowe materiały. Import nie modyfikuje istniejących ścieżek ani pokoi. Nie wymaga migracji bazy.

## Dopisywanie pokoi do istniejącej ścieżki

Administrator w edytorze zapisanej ścieżki wybiera „Importuj pokoje z JSON”, wskazuje istniejący rozdział i wgrywa dokument `{"rooms": [...]}`. Elementy `rooms` mają identyczny format jak pokoje w imporcie nowej ścieżki. Okno pokazuje przykład tego dokumentu do skopiowania lub pobrania. Plik nie zawiera metadanych ścieżki, identyfikatorów ani numerów wersji.

Nowe pokoje są dopisywane na końcu wybranego rozdziału jako szkice; pozostają ukryte dla graczy nawet w opublikowanej ścieżce. Tytuł, opis, tryb odblokowania, status publikacji, istniejące rozdziały, kolejność obecnych pokoi i postępy pozostają bez zmian. Jedna transakcja obejmuje całą partię. Walidacja zbiera błędy wszystkich pokoi i porównuje tytuły także z istniejącymi pokojami wybranego rozdziału. Rozdział nie może po imporcie przekroczyć 500 pokoi; plik nadal ma limit 5 MB. Import nie tworzy nowych rozdziałów.

`POST /api/admin/content/paths/{id}/rooms/import` przyjmuje multipart: `file` oraz część JSON `target` z `chapterId`, `contentRevision` i `chaptersRevision`. Wersje pochodzą ze szczegółów ścieżki, a rozdział musi należeć do tej ścieżki. Backend blokuje ścieżkę na czas zapisu; nieaktualne wersje lub obcy rozdział zwracają 409 bez zapisania pokoi. Sukces zwraca 201 ze zaktualizowanymi szczegółami i zwiększa obie wersje ścieżki. Edytor odświeża listę pokoi. Import korzysta z istniejącej ochrony niezapisanych zmian: przed otwarciem okna można zapisać zmiany, kontynuować edycję lub odrzucić zmiany.

## Import CTF (wycofany)

Samodzielny import CTF (`POST /api/admin/content/ctf/import`) usunięto razem z zakładką „Pokoje CTF” (#298). Pokoje CTF żyją w ścieżkach; istniejące samodzielne pokoje przeniosła migracja V36. Pokoje CTF do rozdziału dodaje się przez import ścieżki z `"roomType": "CTF"`. Od #299 flaga nie jest polem pokoju, tylko odpowiedzią zadania (migracja V37).
