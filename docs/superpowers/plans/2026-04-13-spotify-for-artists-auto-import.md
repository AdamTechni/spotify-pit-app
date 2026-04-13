# Spotify for Artists Auto Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dodac tryb "Spotify for Artists (Auto)", ktory automatycznie wykrywa CSV S4A i importuje miesieczne streamy/sluchaczy bez recznego mapowania.

**Architecture:** Rozszerzamy parser CSV o dedykowana sciezke S4A: detekcja naglowkow, walidacja dziennych rekordow, agregacja po miesiacu i zwrot podgladu. Warstwa UI dostaje prosty przelacznik trybu oraz warunkowy rendering mapowania kolumn. Zapis zostaje oparty o obecny `taxDataRepository.saveManyMonths`, z payloadem kompatybilnym z aktualnym modelem.

**Tech Stack:** TypeScript, React, Vitest, PapaParse, Firebase Firestore (istniejace repozytorium)

---

## File Structure

- `src/features/csv/csvImport.ts` (modify) - logika detekcji formatu S4A, parser/agregator dziennych rekordow do miesiecy, API podgladu i bledow.
- `src/features/csv/csvImport.test.ts` (modify) - testy RED/GREEN dla detekcji i agregacji S4A oraz importu czesciowego.
- `src/features/csv/CsvImportPage.tsx` (modify) - tryb UI `Standard CSV` vs `Spotify for Artists (Auto)`, nowy flow importu bez recznego mapowania.
- `src/styles/theme.css` (optional modify) - drobne klasy dla przelacznika trybu (tylko jesli potrzebne wizualnie).

No database schema changes expected.

### Task 1: Add failing tests for S4A detection and monthly aggregation

**Files:**
- Modify: `src/features/csv/csvImport.test.ts`
- Test: `src/features/csv/csvImport.test.ts`

- [ ] **Step 1: Write failing tests for new S4A helpers**

Append tests covering:

```ts
import {
  detectSpotifyForArtistsHeaders,
  mapSpotifyForArtistsRows,
} from './csvImport'

it('wykrywa naglowki Spotify for Artists', () => {
  const headers = [
    'date',
    'listeners',
    'monthly listeners',
    'monthly active listeners',
    'super listeners',
    'streams',
    'playlist adds',
    'saves',
    'followers',
  ]

  expect(detectSpotifyForArtistsHeaders(headers)).toBe(true)
})

it('agreguje streamy i listeners per miesiac', () => {
  const result = mapSpotifyForArtistsRows([
    { date: '2026-01-01', streams: '100', listeners: '1000' },
    { date: '2026-01-02', streams: '250', listeners: '1200' },
    { date: '2026-02-01', streams: '300', listeners: '900' },
  ])

  expect(result.rows).toHaveLength(2)
  expect(result.rows[0]).toMatchObject({ month: '01', streams: 350, listeners: 1200 })
  expect(result.rows[1]).toMatchObject({ month: '02', streams: 300, listeners: 900 })
})

it('pozwala na import czesciowy przy blednych wierszach S4A', () => {
  const result = mapSpotifyForArtistsRows([
    { date: '2026-01-01', streams: '100', listeners: '1000' },
    { date: 'wrong-date', streams: 'xx', listeners: 'yy' },
  ])

  expect(result.rows).toHaveLength(1)
  expect(result.errors.length).toBeGreaterThan(0)
  expect(result.preview.some((row) => row.errors.length > 0)).toBe(true)
})
```

- [ ] **Step 2: Run target test to verify RED**

Run: `npx vitest run src/features/csv/csvImport.test.ts`
Expected: FAIL (brak nowych eksportow/funkcji S4A).

### Task 2: Implement S4A parser and aggregator in csvImport.ts

**Files:**
- Modify: `src/features/csv/csvImport.ts`
- Test: `src/features/csv/csvImport.test.ts`

- [ ] **Step 1: Add S4A detection helper**

Add helper:

```ts
export function detectSpotifyForArtistsHeaders(headers: string[]): boolean {
  const normalized = new Set(headers.map((header) => normalizeText(header)))
  return (
    normalized.has(normalizeText('date')) &&
    normalized.has(normalizeText('streams')) &&
    normalized.has(normalizeText('listeners'))
  )
}
```

- [ ] **Step 2: Add row mapper for S4A monthly aggregation**

Implement:

```ts
type SpotifyForArtistsPreviewRow = {
  rowNumber: number
  date: string
  month: string | null
  streams: number | null
  listeners: number | null
  errors: string[]
}

type SpotifyForArtistsResult = {
  rows: Array<{
    month: string
    gross: number
    net: null
    streams: number
    listeners: number
    currency: string
    source: 'csv'
    notes: string
  }>
  errors: string[]
  preview: SpotifyForArtistsPreviewRow[]
}

export function mapSpotifyForArtistsRows(rows: Record<string, string>[]): SpotifyForArtistsResult {
  // parse date -> month
  // sum streams by month
  // keep listeners from latest date per month
  // collect row-level errors
  // return partial success result
}
```

Implementation rules:
- Accept ISO-like `YYYY-MM-DD` and plain parsable JS date strings.
- Reject invalid dates and negative/non-numeric values.
- `gross` set to `0`, `net` set to `null`, `currency` default `PLN`, `notes` set to `Spotify for Artists import`.
- Sort output rows by `month`.

- [ ] **Step 3: Run tests for GREEN**

Run: `npx vitest run src/features/csv/csvImport.test.ts`
Expected: PASS.

- [ ] **Step 4: Run regression tests**

Run: `npm run test`
Expected: PASS (including existing tests).

- [ ] **Step 5: Commit**

```bash
git add src/features/csv/csvImport.ts src/features/csv/csvImport.test.ts
git commit -m "feat: add spotify for artists csv detection and monthly aggregation"
```

### Task 3: Integrate S4A Auto mode into import page UI flow

**Files:**
- Modify: `src/features/csv/CsvImportPage.tsx`
- Optional Modify: `src/styles/theme.css`

- [ ] **Step 1: Write failing test surrogate (build gate)**

Run: `npm run build`
Expected: PASS before UI edits.

- [ ] **Step 2: Add import mode state and S4A auto detection**

In `CsvImportPage.tsx`, introduce mode:

```ts
type ImportMode = 'standard' | 'spotifyForArtistsAuto'
const [importMode, setImportMode] = useState<ImportMode>('standard')
```

When parsing headers:
- if `detectSpotifyForArtistsHeaders(parsed.headers)` is true, set mode to `spotifyForArtistsAuto` and show status.

- [ ] **Step 3: Add UI toggle and conditional mapping panel**

Render toggle buttons:

```tsx
<div className="row-actions import-mode-toggle">
  <button type="button" className={importMode === 'standard' ? '' : 'secondary'} ...>
    Standard CSV
  </button>
  <button type="button" className={importMode === 'spotifyForArtistsAuto' ? '' : 'secondary'} ...>
    Spotify for Artists (Auto)
  </button>
</div>
```

Rules:
- show manual mapping only in `standard` mode,
- show concise info block in S4A mode: detected format + imported metrics.

- [ ] **Step 4: Add S4A import branch in onImport**

In `onImport()`:
- if `importMode === 'spotifyForArtistsAuto'`, call `mapSpotifyForArtistsRows(parsed.rows)`.
- persist result rows via `taxDataRepository.saveManyMonths(user.uid, selectedYear, rows)`.
- set preview and status using S4A result.

Keep existing standard mode logic untouched.

- [ ] **Step 5: (Optional) Add minimal styles for mode toggle**

If needed in `theme.css`, add:

```css
.import-mode-toggle {
  margin-top: 8px;
}
```

- [ ] **Step 6: Verify UI integration**

Run: `npm run test`
Expected: PASS

Run: `npm run build`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/features/csv/CsvImportPage.tsx src/styles/theme.css
git commit -m "feat: add spotify for artists auto mode to csv import ui"
```

### Task 4: End-to-end manual verification and deploy

**Files:**
- Verify: `src/features/csv/CsvImportPage.tsx`
- Verify: `src/features/csv/csvImport.ts`

- [ ] **Step 1: Start app for manual verification**

Run: `npm run dev`
Expected: app starts locally.

- [ ] **Step 2: Manual S4A import checklist**

Using CSV sample with headers:
`date,listeners,monthly listeners,monthly active listeners,super listeners,streams,playlist adds,saves,followers`

Verify:
- auto mode can be selected,
- format is detected,
- preview shows monthly aggregation,
- import succeeds with clear status,
- Firestore month docs contain updated `streams` and `listeners`.

- [ ] **Step 3: Deploy hosting**

Run: `firebase deploy --only hosting --project distrostats34`
Expected: deploy complete.

- [ ] **Step 4: Final verification commands**

Run: `npm run test`
Expected: PASS

Run: `npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/csv/csvImport.ts src/features/csv/csvImport.test.ts src/features/csv/CsvImportPage.tsx src/styles/theme.css
git commit -m "feat: support one-click spotify for artists csv import"
```
