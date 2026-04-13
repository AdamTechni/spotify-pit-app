# Design: Fintech Premium UI Redesign (cala aplikacja)

Data: 2026-04-13
Projekt: `spotify-pit-app`
Temat: odswiezenie warstwy wizualnej na styl "Premium Data Canvas"

## Cel

Podniesc jakosc wizualna calej aplikacji tak, aby interfejs byl nowoczesny, elegancki i bardziej "premium", przy zachowaniu obecnej logiki biznesowej i pelnej czytelnosci danych podatkowych.

## Kontekst i decyzje uzytkownika

- Uzytkownik zglosil niezadowolenie z obecnego wygladu i poprosil o ladniejszy UI.
- Wybrany klimat: **Fintech premium**.
- Wybrany zakres: **cala aplikacja** (nie tylko dashboard).
- Design zatwierdzony sekcyjnie (kierunek, layout, mobile/motion, plan techniczny).

## Zakres

W zakresie:

- Odswiezenie design systemu opartego o `src/styles/theme.css`:
  - nowe tokeny kolorow, typografii, spacingu, cieni i promieni,
  - poprawiona hierarchia wizualna,
  - sensowne animacje wejscia/hover/focus,
  - lepsza responsywnosc mobile.
- Aktualizacja layoutu i nawigacji (`src/app/layout/AppLayout.tsx`) pod styl premium.
- Wizualne doszlifowanie kluczowych widokow:
  - `src/features/auth/LoginPage.tsx`
  - `src/features/dashboard/DashboardPage.tsx`
  - `src/features/months/MonthsPage.tsx`
  - `src/features/csv/CsvImportPage.tsx`
  - `src/features/pit/PitPage.tsx`
  - `src/features/settings/SettingsPage.tsx`

Poza zakresem:

- Zmiany w logice biznesowej (obliczenia, repozytoria, exporty PDF, workflow Firebase).
- Dodawanie nowych funkcji produktowych.
- Przebudowa routingu lub modelu danych.

## Podejscia i wybor

Rozwazane podejscia:

1. **Premium Data Canvas** (wybrane)
2. Glass + Motion
3. Ultra Minimal

Uzasadnienie wyboru:

- Najlepszy balans miedzy efektem "wow" a czytelnoscia dla pracy z danymi finansowymi.
- Mniej ryzyka przesadnej dekoracyjnosci niz w podejsciu glass-heavy.
- Mocniejsza tozsamosc wizualna niz ultra-minimal.

## Kierunek wizualny

### Paleta i atmosfera

- Jasny motyw z warstwowym tlem (subtelne gradienty, delikatne "light spots").
- Akcenty: granat + teal (bez fioletowego charakteru).
- Powierzchnie: czyste panele z elegancka obwodka i lekkim cieniem.

### Typografia

- Mocny naglowek i czytelna typografia danych.
- Wyrazna hierarchia: tytul sekcji, etykieta metryki, wartosc metryki, opis pomocniczy.

### Komponenty

- "glass-card" przechodzi w bardziej premium panel (mniej frost, wiecej klarownosci).
- "metric-card" z wiekszym naciskiem na wartosc i kontrast.
- Przyciski: wyrazny primary + neutral secondary, spojne focus/hover states.
- Alerty/statusy: bardziej eleganckie "alert cards" zamiast agresywnych blokow.

## Architektura zmian (UI)

### Warstwa tokenow i globalnych stylow

- Centralne odswiezenie `src/styles/theme.css`:
  - nowy zestaw CSS variables,
  - globalne style typografii i tla,
  - system kart, formularzy, tabel, nav,
  - media queries i motion tokens.

### Layout i shell aplikacji

- `src/app/layout/AppLayout.tsx`:
  - bardziej premium header shell,
  - segmentowany pasek nawigacji z wyraznym active state,
  - lepsze uklady controls (rok, user, logout) dla desktop/mobile.

### Strony funkcjonalne

- Zachowanie logiki i struktury danych.
- Korekty klas/markup tylko tam, gdzie to potrzebne do uzyskania spojnego wygladu.
- Zachowanie semantyki i dostepnosci (etykiety, aria, focus).

## Mobile i motion

- Mobile-first usprawnienia bez zmiany funkcjonalnosci:
  - redukcja gestosci,
  - czytelniejsze bloki,
  - wygodniejsze targety dotykowe.
- Nawigacja mobile jako wygodny wzorzec (kompaktowa/pill-friendly, bez ciasnej siatki).
- Animacje:
  - delikatny page/card reveal,
  - subtelny hover/focus transition,
  - brak ciezkich, rozpraszajacych efektow.

## Obsluga bledow i stany

- Statusy `success/error` utrzymane funkcjonalnie, ale wizualnie podniesione.
- Tabele importu (CSV): wyzsza czytelnosc naglowkow i wierszy valid/invalid bez przesadnych kolorow alarmowych.
- Stany ladowania pozostaja proste, ale spojne ze stylem premium.

## Strategia wdrozenia

1. Odswiezyc tokeny i globalne style w `theme.css`.
2. Przerobic shell (`AppLayout`) pod nowy rytm i nawigacje.
3. Dopasowac style/login/dashboard/form pages/tables.
4. Doszlifowac mobile + motion + kontrast/focus.
5. Zweryfikowac build i testy oraz recznie przejsc glowne sciezki UI.

## Weryfikacja

Automatyczna:

- `npm run test`
- `npm run build`

Manualna (desktop + mobile):

- Login flow i stany auth,
- nawigacja miedzy wszystkimi widokami,
- dashboard (metryki, statusy),
- formularze miesiecy i ustawien,
- import CSV i tabela preview,
- widok PIT.

Kryteria akceptacji:

- Interfejs jest spojny wizualnie na wszystkich stronach.
- Wyglad jest premium, ale pozostaje czytelny i profesjonalny.
- Brak regresji funkcjonalnych.
- Mobile i desktop dzialaja poprawnie.

## Ryzyka i ograniczenia

- Zbyt mocne efekty wizualne moglyby oslabic czytelnosc danych; dlatego motion i gradienty pozostaja subtelne.
- Rozlegla zmiana CSS moze ujawnic drobne niespojnosci komponentow; wymagany pelny smoke test UI.

## Decyzja koncowa

Zatwierdzony kierunek: **Premium Data Canvas** dla **calej aplikacji**, z naciskiem na:

- elegancki, jasny motyw,
- mocna hierarchie informacji,
- spojny shell i nawigacje,
- dopracowane formularze, karty i tabele,
- wysoka jakosc mobile.
