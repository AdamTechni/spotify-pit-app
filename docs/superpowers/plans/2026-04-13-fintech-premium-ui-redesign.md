# Fintech Premium UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wdrozyc spojny redesign "Premium Data Canvas" dla calej aplikacji bez zmian logiki biznesowej.

**Architecture:** Redesign opieramy o centralna warstwe tokenow i komponentowych klas w `src/styles/theme.css`, a nastepnie dopasowujemy markup layoutu i wybranych stron do nowego systemu UI. Zmiany pozostaja prezentacyjne: poprawiamy hierarchie, spacing, kolory, nawigacje, mobile i motion, bez ingerencji w przeplywy danych/Firebase. Kazdy etap jest weryfikowany przez build i testy istniejacego suite.

**Tech Stack:** React 19, TypeScript, Vite, CSS (global theme stylesheet), React Router

---

## File Structure

- `src/styles/theme.css` (modify) - nowy system tokenow (kolory, promienie, cienie, spacing), style shella, kart, formularzy, tabel, statusow, responsywnosc i motion.
- `src/app/layout/AppLayout.tsx` (modify) - premium shell: lepsza struktura header/nav i klasy wspierajace nowy wyglad.
- `src/features/auth/LoginPage.tsx` (modify) - premium auth card, hero copy i bardziej elegancki uklad akcji.
- `src/features/dashboard/DashboardPage.tsx` (modify) - hierarchia metryk i alertow zgodna z nowym design language.
- `src/features/months/MonthsPage.tsx` (modify) - uporzadkowanie sekcji formularza, preview i akcji.
- `src/features/csv/CsvImportPage.tsx` (modify) - czytelniejszy panel importu i styl tabeli preview.
- `src/features/pit/PitPage.tsx` (modify) - spojny layout formularza, statusow i akcji eksportu.
- `src/features/settings/SettingsPage.tsx` (modify) - unifikacja z nowym systemem form cards.

No new test files are required (zmiana prezentacyjna), ale regresja musi przejsc na obecnych testach.

### Task 1: Establish premium design tokens and global UI primitives

**Files:**
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write the failing test (visual verification seed via build baseline)**

Run: `npm run build`
Expected: PASS (baseline przed zmianami; jesli fail, zatrzymaj i napraw zanim ruszysz dalej).

- [ ] **Step 2: Implement minimal global redesign primitives in `theme.css`**

Replace current root/token section and core element styles with a Premium Data Canvas baseline, including:

```css
:root {
  --bg-page: #edf2f8;
  --bg-surface: #f7faff;
  --bg-card: #ffffff;
  --bg-card-soft: #f4f8fd;
  --bg-nav: #eef4fb;
  --text-primary: #132033;
  --text-muted: #5c6b82;
  --line: #d4dfec;
  --line-strong: #b7c8de;
  --accent: #0f5d8d;
  --accent-strong: #0a466d;
  --accent-soft: #dcefff;
  --success: #157347;
  --danger: #b02a37;
  --warning: #b7791f;
  --shadow-soft: 0 10px 24px rgba(11, 27, 47, 0.08);
  --shadow-strong: 0 22px 46px rgba(10, 27, 52, 0.16);
  --radius-xl: 24px;
  --radius-lg: 18px;
  --radius-md: 12px;
  --radius-sm: 10px;
  --font-body: 'Manrope', 'Segoe UI', sans-serif;
  --font-heading: 'Space Grotesk', 'Segoe UI', sans-serif;
}

body {
  margin: 0;
  min-height: 100vh;
  background:
    radial-gradient(circle at 6% 8%, rgba(15, 93, 141, 0.18), transparent 34%),
    radial-gradient(circle at 92% 12%, rgba(80, 150, 200, 0.16), transparent 34%),
    radial-gradient(circle at 24% 92%, rgba(13, 115, 164, 0.12), transparent 38%),
    linear-gradient(160deg, #f6f9ff 0%, var(--bg-page) 52%, #e9f0fa 100%);
  color: var(--text-primary);
}

button {
  border-radius: var(--radius-sm);
  border: 1px solid transparent;
  background: linear-gradient(135deg, var(--accent) 0%, #1475ad 100%);
  color: #fff;
  transition: transform 0.16s ease, box-shadow 0.2s ease, background 0.2s ease;
}

button:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 20px rgba(15, 93, 141, 0.28);
  background: linear-gradient(135deg, var(--accent-strong) 0%, #0f5d8d 100%);
}

button.secondary {
  background: var(--bg-card-soft);
  color: var(--text-primary);
  border-color: var(--line-strong);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.45);
}

.glass-card,
.metric-card,
.summary-row p {
  border: 1px solid var(--line);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(247, 250, 255, 0.96));
  box-shadow: var(--shadow-soft);
}
```

Then add/adjust utility classes for:
- `.status` variants (`success`, `error`, add optional `warning`),
- stronger `input/select/textarea:focus-visible`,
- premium table look for `.preview-table`,
- responsive nav and grid behavior under `@media (max-width: 860px)` and `@media (max-width: 560px)`,
- lightweight reveal motion (`@keyframes fade-up`, classes applied globally by section components).

- [ ] **Step 3: Run build to validate CSS changes compile**

Run: `npm run build`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/styles/theme.css
git commit -m "feat: establish premium ui tokens and global styling primitives"
```

### Task 2: Upgrade app shell layout and navigation

**Files:**
- Modify: `src/app/layout/AppLayout.tsx`
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write failing test surrogate (type/build gate before edits)**

Run: `npm run build`
Expected: PASS before modifying layout markup.

- [ ] **Step 2: Update `AppLayout.tsx` structure for premium shell**

Adjust markup to include clear shell sections and class hooks while preserving behavior:

```tsx
return (
  <div className="layout-root app-shell">
    <header className="app-header shell-card">
      <div className="header-intro">
        <p className="kicker">Spotify PIT</p>
        <h1>Rozliczenie przychodow</h1>
        <p className="muted header-subtitle">Panel roczny i eksport dokumentow podatkowych.</p>
      </div>

      <div className="header-controls">
        <label htmlFor="year" className="year-label">Rok</label>
        <select id="year" value={selectedYear} onChange={(event) => setSelectedYear(Number(event.target.value))}>
          {years.map((year) => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
        <span className="user-mail">{user?.email ?? 'Brak konta'}</span>
        <button type="button" className="secondary" onClick={() => void logout()}>
          Wyloguj
        </button>
      </div>
    </header>

    <nav className="main-nav" aria-label="Nawigacja glowna">
      {navItems.map((item) => (
        <NavLink key={item.to} to={item.to} className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
          {item.label}
        </NavLink>
      ))}
    </nav>

    <main className="page-content">
      <Outlet context={{ selectedYear }} />
    </main>
  </div>
)
```

- [ ] **Step 3: Add/adjust shell-specific styles in `theme.css`**

Add CSS for `.app-shell`, `.shell-card`, `.header-intro`, `.header-subtitle`, `.year-label`, improved `.main-nav` and `.nav-link.active` pill styling.

- [ ] **Step 4: Run build and unit tests**

Run: `npm run build`
Expected: PASS

Run: `npm run test`
Expected: PASS (14 tests).

- [ ] **Step 5: Commit**

```bash
git add src/app/layout/AppLayout.tsx src/styles/theme.css
git commit -m "feat: redesign app shell header and navigation"
```

### Task 3: Refresh login and dashboard visual hierarchy

**Files:**
- Modify: `src/features/auth/LoginPage.tsx`
- Modify: `src/features/dashboard/DashboardPage.tsx`
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write failing verification step (build gate)**

Run: `npm run build`
Expected: PASS baseline before edits.

- [ ] **Step 2: Update login markup for premium auth composition**

In `LoginPage.tsx`, add wrapper classes and stronger semantic grouping:

```tsx
<main className="centered-page auth-page-bg">
  <section className="glass-card auth-card premium-reveal">
    <p className="kicker">Spotify PIT</p>
    <h1>Twoje centrum rozliczen</h1>
    <p className="muted">Zaloguj sie, aby zarzadzac rozliczeniami i eksportowac dokumenty.</p>
    {/* existing forms/buttons preserved */}
  </section>
</main>
```

Keep all login/register/reset/google handlers untouched.

- [ ] **Step 3: Update dashboard structure for metric hierarchy**

In `DashboardPage.tsx`, keep logic intact, add small presentational wrappers:

```tsx
<section className="glass-card premium-reveal">
  <div className="section-head">
    <h2>Dashboard</h2>
    <p className="muted">Podsumowanie roku {selectedYear}.</p>
  </div>

  <div className="stats-grid stats-grid-premium">
    {/* existing metric cards */}
  </div>

  <div className="summary-row summary-row-premium">
    {/* existing summary pills */}
  </div>
  {/* existing status blocks */}
</section>
```

- [ ] **Step 4: Add matching styles in `theme.css`**

Add classes:
- `.auth-page-bg`, `.section-head`, `.premium-reveal`,
- refined `.metric-label`, `.metric-value`,
- `.stats-grid-premium`, `.summary-row-premium`.

- [ ] **Step 5: Run build and tests**

Run: `npm run build`
Expected: PASS

Run: `npm run test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/features/auth/LoginPage.tsx src/features/dashboard/DashboardPage.tsx src/styles/theme.css
git commit -m "feat: upgrade login and dashboard to premium visual hierarchy"
```

### Task 4: Redesign forms-heavy pages (Months, PIT, Settings)

**Files:**
- Modify: `src/features/months/MonthsPage.tsx`
- Modify: `src/features/pit/PitPage.tsx`
- Modify: `src/features/settings/SettingsPage.tsx`
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write failing verification step (build gate)**

Run: `npm run build`
Expected: PASS baseline.

- [ ] **Step 2: Add section headers and semantic containers in forms pages**

In each file:
- Wrap intro text in `.section-head`.
- Add form grouping class for clearer spacing (e.g. `.form-grid form-grid-premium`).
- Keep all event handlers and data logic unchanged.

Example (Settings):

```tsx
<section className="glass-card premium-reveal">
  <div className="section-head">
    <h2>Ustawienia</h2>
    <p className="muted">Domyslna waluta i podstawowe dane profilu podatnika.</p>
  </div>

  <form className="form-grid form-grid-premium" onSubmit={onSaveProfile}>
    {/* existing fields and actions */}
  </form>
</section>
```

- [ ] **Step 3: Improve action row and status visual grouping via CSS**

In `theme.css`, refine:
- `.form-grid-premium` spacing,
- `.row-actions` wrapping behavior and button sizing,
- `.status` blocks inside forms pages for readability.

- [ ] **Step 4: Run build and tests**

Run: `npm run build`
Expected: PASS

Run: `npm run test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/months/MonthsPage.tsx src/features/pit/PitPage.tsx src/features/settings/SettingsPage.tsx src/styles/theme.css
git commit -m "feat: refresh forms pages with premium layout and spacing"
```

### Task 5: Redesign CSV import page and table readability + final QA

**Files:**
- Modify: `src/features/csv/CsvImportPage.tsx`
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write failing verification step (build gate)**

Run: `npm run build`
Expected: PASS baseline.

- [ ] **Step 2: Update CSV page structure for premium table panel**

In `CsvImportPage.tsx`:
- Add `.section-head` for page intro,
- wrap preview table with enhanced class hooks (`.table-wrap premium-table-wrap`),
- keep all import logic unchanged.

```tsx
{previewRows.length > 0 ? (
  <div className="table-wrap premium-table-wrap">
    <h3>Podglad walidacji CSV</h3>
    <table className="preview-table premium-preview-table">
      {/* existing columns and rows */}
    </table>
  </div>
) : null}
```

- [ ] **Step 3: Add CSS for premium table and final responsive polish**

In `theme.css`, ensure:
- sticky-like stronger header visual treatment,
- zebra striping + softer valid/invalid tones,
- horizontal overflow behavior remains usable on mobile,
- final `@media (max-width: 560px)` polish for nav, forms, cards, actions.

- [ ] **Step 4: Run full verification suite**

Run: `npm run test`
Expected: PASS

Run: `npm run build`
Expected: PASS

Run: `npm run dev`
Expected: server starts, manual smoke possible under local URL.

- [ ] **Step 5: Perform manual smoke checklist (desktop + mobile widths)**

Manual checklist:
- Login page looks premium and actions remain functional.
- Header + nav are readable and active tab is obvious.
- Dashboard metrics and alerts remain readable.
- Months/PIT/Settings forms are usable and properly spaced.
- CSV table is readable and statuses easy to scan.
- No visual overflows on 1366px, 768px, and ~390px widths.

- [ ] **Step 6: Commit**

```bash
git add src/features/csv/CsvImportPage.tsx src/styles/theme.css src/features/auth/LoginPage.tsx src/features/dashboard/DashboardPage.tsx src/features/months/MonthsPage.tsx src/features/pit/PitPage.tsx src/features/settings/SettingsPage.tsx src/app/layout/AppLayout.tsx
git commit -m "feat: apply fintech premium redesign across app pages"
```
