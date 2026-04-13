# Design: Spotify for Artists Auto Import (CSV 1-klik)

Data: 2026-04-13
Projekt: `spotify-pit-app`
Temat: automatyczny import danych streamow/sluchaczy z CSV Spotify for Artists

## Cel

Dodac szybki przeplyw "Spotify for Artists (Auto)", ktory po wgraniu CSV automatycznie wykrywa format i importuje miesieczne dane streamow/sluchaczy bez recznego mapowania kolumn.

## Kontekst i decyzje

- Uzytkownik chce opcje "polautomatycznie" przez CSV, bez scrapingu/API.
- Dostarczony naglowek CSV:
  - `date,listeners,monthly listeners,monthly active listeners,super listeners,streams,playlist adds,saves,followers`
- Wybrane podejscie: dedykowany tryb **Spotify for Artists (Auto)**.

## Zakres

W zakresie:

- Wykrywanie pliku Spotify for Artists po naglowkach.
- Tryb UI "Spotify for Artists (Auto)" na stronie importu.
- Automatyczne mapowanie i agregacja danych:
  - `date` -> miesiac,
  - `streams` -> suma miesieczna,
  - `listeners` -> ostatnia wartosc z miesiaca.
- Import do istniejacego modelu miesiecy bez recznego mapowania.

Poza zakresem:

- Integracje API zewnetrznego.
- Scraping panelu Spotify for Artists.
- Rozszerzanie modelu danych o dodatkowe metryki (`playlist adds`, `saves`, `followers` i podobne).

## Podejscia i wybor

Rozwazane:

1. Dedykowany tryb S4A Auto (wybrane)
2. Rozszerzone auto-mapowanie w aktualnym trybie
3. Osobny parser i osobny ekran importu

Powod wyboru 1:

- Najprostsze UX (realnie 1-klik).
- Najmniej ryzyka pomylek mapowania.
- Nadal korzysta z aktualnego pipeline zapisu miesiecy.

## Projekt funkcjonalny

### Wejscie CSV

Wymagane kolumny:

- `date`
- `streams`
- `listeners`

Kolumny dodatkowe (ignorowane w MVP):

- `monthly listeners`
- `monthly active listeners`
- `super listeners`
- `playlist adds`
- `saves`
- `followers`

### Wykrywanie formatu

Plik jest uznawany za Spotify for Artists, gdy naglowki zawieraja (po normalizacji):

- `date`
- `streams`
- `listeners`

W razie braku ktorejkolwiek kolumny tryb auto nie uruchamia importu i pokazuje czytelny blad.

### Agregacja danych

1. Parsowanie kazdego wiersza (`date`, `streams`, `listeners`).
2. Grupowanie po miesiacu (na podstawie `date`).
3. Dla miesiaca:
   - `streams`: suma wszystkich wierszy,
   - `listeners`: wartosc z najpozniejszej daty miesiaca.
4. Tworzenie payloadu miesiecznego do istniejacego zapisu.

Walidacja:

- niepoprawna/missing data -> wiersz bledny,
- ujemne wartosci -> wiersz bledny,
- bledne wiersze nie blokuja calego importu (import czesciowy).

### Mapowanie do modelu aplikacji

Dla kazdego miesiaca tworzymy rekord:

- `month`: `01`-`12`
- `gross`: `0` (MVP fallback pod aktualny model i walidacje)
- `net`: `null`
- `streams`: suma miesieczna
- `listeners`: miesieczny snapshot
- `currency`: `PLN` lub domyslna waluta roku (jesli ustawiona)
- `source`: `csv`
- `notes`: `Spotify for Artists import`

## UX i UI

### Ekran importu

- Dodany przełącznik trybu:
  - `Standard CSV`
  - `Spotify for Artists (Auto)`
- Gdy wykryty S4A:
  - ukrywamy reczne mapowanie,
  - pokazujemy informacje "Wykryto format Spotify for Artists".

### Podglad

Tabela preview dla trybu auto:

- `Miesiac`
- `Streamy (suma)`
- `Sluchacze (ostatnia wartosc)`
- `Status`

### Komunikaty

- Po imporcie:
  - liczba zapisanych miesiecy,
  - liczba pominietych blednych wierszy.
- Blad formatu:
  - brak wymaganych kolumn,
  - niepoprawne dane dat/liczb.

## Architektura zmian w kodzie

Pliki logiczne:

- `src/features/csv/csvImport.ts`
  - dodanie wykrywania formatu S4A,
  - dodanie parsera/agregatora S4A do miesiecy.

Plik UI:

- `src/features/csv/CsvImportPage.tsx`
  - dodanie przelacznika trybu,
  - warunkowy rendering mapowania,
  - integracja nowego pipeline importu auto.

Testy:

- `src/features/csv/csvImport.test.ts`
  - test wykrywania naglowkow S4A,
  - test agregacji miesiecznej,
  - test "partial import" przy blednych wierszach.

## Obsluga bledow

- Bledy walidacji wierszy raportowane z numerem wiersza.
- Brak wymaganych kolumn -> komunikat blokujacy import.
- Import czesciowy z jasna informacja ile danych zapisano i ile pominieto.

## Weryfikacja

Automatyczna:

- `npm run test`
- `npm run build`

Manualna:

- Upload pliku S4A z podanym naglowkiem.
- Potwierdzenie auto-detekcji trybu.
- Potwierdzenie podgladu miesiecznych agregatow.
- Import i sprawdzenie zapisow w Firestore dla odpowiednich miesiecy.

Kryteria akceptacji:

- Uzytkownik importuje S4A CSV bez recznego mapowania.
- Streamy/sluchacze zapisane per miesiac poprawnie.
- Bledne wiersze nie blokuja poprawnych.
- Status importu jest czytelny i kompletny.

## Ryzyka

- Rozne warianty eksportu S4A moga miec drobne roznice nazw kolumn.
- Ustawienie `gross: 0` to kompromis MVP - potencjalnie warto dodac pozniej opcje "nie nadpisuj brutto".

## Decyzja koncowa

Wdrozenie dedykowanego trybu **Spotify for Artists (Auto)**
z automatyczna detekcja, agregacja miesieczna i importem 1-klik
pod dostarczony format naglowkow CSV.
