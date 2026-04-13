# Design: Dark Neon Dashboard Redesign (1:1 do referencji)

Data: 2026-04-13
Projekt: `spotify-pit-app`
Temat: przebudowa UI do stylu dark/neon zgodnego z referencyjnym screenshotem

## Cel

Przebudowac warstwe wizualna aplikacji tak, aby wygladala jak referencyjny zrzut: ciemny dashboard z lewym sidebarem, neonowym zielonym akcentem, duzymi kartami metryk i duzym panelem trendu.

## Kontekst i decyzje

- Uzytkownik potwierdzil, ze aktualny wyglad nie odpowiada oczekiwaniom.
- Uzytkownik wybral wariant **1:1 pod screen**.
- Wymaganie: zachowac logike aplikacji, zmienic przede wszystkim presentation layer.

## Zakres

W zakresie:

- Pelny redesign layoutu i visual language na dark/neon.
- Przebudowa shella aplikacji:
  - lewy sidebar,
  - prawa sekcja main,
  - topbar z informacjami o uzytkowniku.
- Dashboard:
  - duzy heading,
  - dwa duze kafle metryk,
  - duzy panel trendu.
- Dopasowanie pozostalych widokow (Months/PIT/Import/Settings/Login) do nowego systemu wizualnego.

Poza zakresem:

- Zmiany w logice biznesowej/Firebase.
- Zmiany struktury danych i routingu funkcjonalnego.

## Wybrany kierunek

Wybrany kierunek: **1:1 do referencji**.

Charakterystyka:

- dark surfaces i almost-black background,
- neon green jako glowny akcent,
- mocny kontrast typografii,
- wyrazny sidebar pattern,
- duze puste przestrzenie i czytelny oddech layoutu.

## Architektura UI

### 1) Shell aplikacji (`AppLayout`)

- Dwukolumnowy layout:
  - sidebar: logo, menu, CTA na dole,
  - content: topbar + content area.
- Nav active state:
  - lewy neon indicator,
  - ciemny pill,
  - jasny tekst.

### 2) Dashboard (`DashboardPage`)

- Sekcja hero z tytulem `Dashboard`.
- Rzad metryk 2-up:
  - metryka 1: przychod roczny + netto,
  - metryka 2: srednia sluchaczy / miesiac.
- Sekcja trendu: duzy ciemny panel z naglowkiem `Trend Wzrostu`.

### 3) Pozostale strony

- Utrzymanie tej samej estetyki kart i formularzy.
- Spojna typografia, spacing i button system.
- Statusy success/error jako ciemne alerty z akcentowym borderem.

## System stylu

### Paleta

- Tlo glowne: bardzo ciemne (`#07090d` - `#0b0f14`).
- Powierzchnie: ciemne panele (`#10151d`, `#141a24`).
- Akcent: neon green (`#17d96a` / `#10c85f`).
- Tekst:
  - primary: prawie bialy,
  - secondary: chlodny szary.

### Typografia

- Naglowki: grube i wysokokontrastowe.
- Etykiety metryk: uppercase, tracking+.
- Wartosci metryk: duzy rozmiar i mocny weight.

### Komponenty

- Sidebar item: rounded rect + active indicator.
- Karty: subtelne obramowanie i cien, bez jaskrawych gradientow poza akcentami.
- Primary button: neon green background + dark text.
- Secondary button: transparent/ciemny z borderem.

## Responsywnosc

- Desktop: klasyczny sidebar po lewej.
- Tablet/mobile:
  - sidebar przechodzi w poziomy pasek nawigacji,
  - metryki ukladaja sie 1-kolumnowo,
  - CTA pozostaje widoczne i latwo klikane.

## Dostepnosc

- Focus ring na przyciskach i linkach (widoczny na dark background).
- Kontrast zgodny z czytelnoscia (tekst i statusy).
- Zachowanie semantycznych struktur (`nav`, `main`, headings, tabela caption).

## Weryfikacja

Automatyczna:

- `npm run test`
- `npm run build`

Manualna:

- Sprawdzenie zgodnosci wizualnej dashboardu z referencja.
- Sprawdzenie sidebar/menu/topbar.
- Sprawdzenie ekranow forms i importu pod nowym stylem.
- Sprawdzenie mobile (ok. 390px) i tablet (ok. 768px).

Kryteria akceptacji:

- Dashboard wizualnie odpowiada kierunkowi referencji 1:1.
- Aplikacja zachowuje dotychczasowe funkcje.
- Brak regresji test/build.

## Ryzyka

- Duza zmiana globalnego CSS moze tymczasowo rozjechac mniej uczeszczane widoki.
- Konieczna reczna walidacja layoutu na kilku szerokosciach ekranu.

## Decyzja koncowa

Wdrozenie redesignu **dark/neon 1:1** wzgledem wskazanego screena,
z priorytetem na:

- sidebar + dashboard shell,
- metryki i trend panel,
- spojnosc pozostalych widokow,
- zachowanie logiki aplikacji bez zmian.
