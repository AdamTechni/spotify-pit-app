# Design: Integracja danych Firebase (distrostats34)

Data: 2026-04-13
Projekt: `spotify-pit-app`
Temat: dodanie dostarczonych danych Firebase i Analytics

## Cel

Skonfigurowac aplikacje lokalnie tak, aby uruchamiala sie z projektem Firebase `distrostats34` i inicjalizowala Firebase Analytics zgodnie z dostarczonym snippetem (`const analytics = getAnalytics(app)`).

## Zakres

- Dodanie realnych zmiennych `VITE_FIREBASE_*` do lokalnego pliku `.env.local`.
- Rozszerzenie konfiguracji w `src/lib/firebase.ts` o:
  - `storageBucket`
  - `messagingSenderId`
  - `measurementId`
- Inicjalizacja i eksport Analytics z `src/lib/firebase.ts`.
- Uzupełnienie `.env.example` o brakujace placeholdery, aby dokumentowal pelna konfiguracje.

Poza zakresem:

- Zmiany Firestore rules/indexes.
- Zmiany logiki auth/data w feature modules.
- Integracja innych produktow Firebase (Messaging SDK, Storage SDK).

## Podejscia (2-3) i rekomendacja

### 1) Konfiguracja przez `.env.local` (rekomendowane)

Opis:
- Trzymanie wartosci konfiguracyjnych lokalnie w `.env.local`.
- Kod pobiera wartosci przez `import.meta.env.VITE_*`.

Plusy:
- Bezpieczniejsze dla danych projektu (nie trafiaja do repo).
- Zgodne z obecnym wzorcem w projekcie.
- Latwe przelaczanie miedzy srodowiskami.

Minusy:
- Wymaga lokalnej konfiguracji na kazdej maszynie.

### 2) Wartosci na sztywno w `src/lib/firebase.ts`

Opis:
- Wklejenie danych Firebase bezposrednio do kodu.

Plusy:
- Najszybszy start bez plikow env.

Minusy:
- Gorsza praktyka bezpieczenstwa i utrzymania.
- Trudniejsze zmiany srodowisk.

### 3) Tylko placeholdery w `.env.example` i instrukcja

Opis:
- Utrzymanie tylko schematu konfiguracji bez lokalnego wpisywania realnych danych.

Plusy:
- Dobre do dokumentacji.

Minusy:
- Nie spelnia od razu celu "dodaj te dane" na tej maszynie.

Wybor zatwierdzony przez uzytkownika: podejscie 1.

## Architektura zmiany

- Punkt centralny pozostaje bez zmian: `src/lib/firebase.ts`.
- Wszystkie moduly aplikacji dalej korzystaja z eksportow z tego pliku (`auth`, `db`).
- Dodany zostanie nowy eksport `analytics`.
- Warstwa konfiguracji pozostaje oparta o zmienne `VITE_FIREBASE_*` z Vite.

## Komponenty i odpowiedzialnosci

### `src/lib/firebase.ts`

- Rozszerzenie typu `FirebaseEnv` o nowe pola konfiguracyjne.
- Pobieranie nowych zmiennych z `import.meta.env`.
- Rozszerzenie walidacji kompletnosci konfiguracji.
- Inicjalizacja `initializeApp(firebaseEnv)` jak dotychczas.
- Inicjalizacja analytics zgodnie z wymaganiem:
  - `const analytics = getAnalytics(app)`
- Eksport `analytics` obok `auth`, `db`, `firebaseConfigError`.

### `.env.local`

- Dodanie realnych wartosci dla projektu `distrostats34`:
  - API key
  - Auth domain
  - Project ID
  - Storage bucket
  - Messaging sender ID
  - App ID
  - Measurement ID

### `.env.example`

- Uzupelnienie o nowe klucze placeholderowe:
  - `VITE_FIREBASE_STORAGE_BUCKET`
  - `VITE_FIREBASE_MESSAGING_SENDER_ID`
  - `VITE_FIREBASE_MEASUREMENT_ID`

## Przeplyw danych

1. Vite laduje `VITE_FIREBASE_*` z `.env.local`.
2. `src/lib/firebase.ts` buduje obiekt `firebaseEnv`.
3. Gdy wszystkie wymagane pola sa obecne:
   - `initializeApp(firebaseEnv)`
   - `getAuth(app)`
   - `getFirestore(app)`
   - `getAnalytics(app)`
4. Moduly aplikacji importuja gotowe instancje (`auth`, `db`, `analytics`).
5. Gdy konfiguracja jest niepelna, ustawiany jest `firebaseConfigError`.

## Obsluga bledow

- Istniejacy mechanizm `firebaseConfigError` zostaje utrzymany i rozszerzony o nowe pola wymagane przez konfiguracje.
- Blad przy niepelnej konfiguracji pozostaje "fail fast" na poziomie inicjalizacji.
- Poniewaz uzytkownik wybral trzymanie sie dostarczonego snippetu, analytics jest inicjalizowane bez dodatkowych warunkow runtime.

## Testowanie i weryfikacja

Minimalna weryfikacja po zmianie:

1. `npm run build` przechodzi bez bledow TypeScript/Vite.
2. `npm run dev` uruchamia aplikacje bez bledu o brakujacej konfiguracji Firebase.
3. Logowanie i odczyt danych Firestore dzialaja jak przed zmiana.
4. Brak regresji importow w miejscach uzywajacych `auth` i `db`.

Opcjonalnie:

- Sprawdzenie, czy Analytics pojawia sie w DebugView projektu Firebase po uruchomieniu aplikacji.

## Ryzyka

- Wprowadzenie realnych kluczy tylko do `.env.local` ogranicza ryzyko wycieku, ale wymaga ostroznosci przy kopiowaniu konfiguracji miedzy maszynami.
- Wymaganie "dokladnie jak snippet" dla `getAnalytics(app)` oznacza brak dodatkowych guardow runtime; ewentualne edge-case beda obslugiwane pozniej, jesli sie pojawia.

## Kryteria akceptacji

- Aplikacja korzysta z konfiguracji `distrostats34` bez recznej edycji kodu przy kazdym starcie.
- `src/lib/firebase.ts` eksportuje `auth`, `db` i `analytics`.
- `.env.example` odzwierciedla pelna liste wymaganych zmiennych.
- Build i lokalny start dzialaja poprawnie.
