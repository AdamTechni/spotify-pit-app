# Dark Neon Dashboard Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Wdrozyc dark/neon redesign 1:1 wzgledem referencyjnego screena, z lewym sidebarem, dashboardem metryk i panelem trendu, bez zmian logiki biznesowej.

**Architecture:** Przebudowa opiera sie o centralne tokeny i komponentowe style w `src/styles/theme.css` oraz zmiany struktury shella w `src/app/layout/AppLayout.tsx`. Dashboard dostaje dedykowany uklad metryk i trend panel, a pozostale widoki dziedzicza ten sam dark system. Wszystkie zmiany maja charakter prezentacyjny i sa weryfikowane przez testy/build.

**Tech Stack:** React 19, TypeScript, React Router, Vite, Vitest, CSS (globalny motyw)

---

## File Structure

- `src/styles/theme.css` (modify) - glowny dark/neon design system: tlo, sidebar, nav, cards, typografia, buttony, statusy, responsive.
- `src/app/layout/AppLayout.tsx` (modify) - nowy shell: sidebar + topbar + content canvas.
- `src/features/dashboard/DashboardPage.tsx` (modify) - 2 karty metryk + duzy panel trendu, zgodnie z referencja.
- `src/features/months/MonthsPage.tsx` (modify) - dopasowanie do dark shell i kart formularzy.
- `src/features/csv/CsvImportPage.tsx` (modify) - dopasowanie importu i tabeli do dark/neon.
- `src/features/pit/PitPage.tsx` (modify) - dark card i statusy/akcje zgodne z systemem.
- `src/features/settings/SettingsPage.tsx` (modify) - dark forms i status blocks.
- `src/features/auth/LoginPage.tsx` (modify) - dark login card i CTA.

No new runtime files expected. Testy jednostkowe pozostaja istniejace; uruchamiane sa jako regresja.

### Task 1: Replace global visual tokens with dark/neon base

**Files:**
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write the failing test surrogate (baseline verification)**

Run: `npm run build`
Expected: PASS przed zmianami.

- [ ] **Step 2: Implement dark/neon token foundation**

W `src/styles/theme.css` podmien sekcje `:root` i globalne style na dark baseline:

```css
:root {
  --bg-page: #07090d;
  --bg-sidebar: #05070b;
  --bg-surface: #0d1118;
  --bg-card: #121720;
  --bg-card-soft: #161d28;
  --text-primary: #f4f7fb;
  --text-muted: #9aa6ba;
  --line: #202938;
  --line-strong: #2b3649;
  --accent: #17d96a;
  --accent-strong: #10c85f;
  --accent-soft: rgba(23, 217, 106, 0.14);
  --danger: #ff5f7b;
  --warning: #ffd166;
  --success: #23df76;
  --shadow-soft: 0 14px 28px rgba(0, 0, 0, 0.35);
  --shadow-strong: 0 24px 48px rgba(0, 0, 0, 0.45);
  --radius-xl: 20px;
  --radius-lg: 14px;
  --radius-md: 10px;
  --radius-sm: 8px;
  --font-body: 'Inter', 'Segoe UI', sans-serif;
  --font-heading: 'Inter', 'Segoe UI', sans-serif;
}

body {
  background: radial-gradient(circle at 60% 8%, rgba(23, 217, 106, 0.12), transparent 32%), #07090d;
  color: var(--text-primary);
}
```

Dodaj/zmien globalnie:
- dark button system (`button`, `.secondary`, `.google-button`),
- dark cards (`.glass-card`, `.metric-card`),
- muted typography i uppercase labels,
- status blocks (`.status.success`, `.status.error`, `.status.warning`) na ciemnym tle,
- zachowaj `prefers-reduced-motion: reduce`.

- [ ] **Step 3: Verify build after CSS token migration**

Run: `npm run build`
Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/styles/theme.css
git commit -m "feat: switch global ui tokens to dark neon theme"
```

### Task 2: Rebuild AppLayout into sidebar + topbar shell

**Files:**
- Modify: `src/app/layout/AppLayout.tsx`
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write failing verification step (pre-change build)**

Run: `npm run build`
Expected: PASS.

- [ ] **Step 2: Implement new shell markup in `AppLayout.tsx`**

Zastap strukture `layout-root app-shell` układem:

```tsx
<div className="layout-root dark-shell">
  <aside className="sidebar">
    <div className="brand">Spotify<span>PIT</span></div>
    <nav className="sidebar-nav" aria-label="Nawigacja glowna">
      {navItems.map(...)}
    </nav>
    <button type="button" className="cta-month" onClick={() => navigate('/months')}>
      + Nowy Miesiac
    </button>
  </aside>

  <div className="main-shell">
    <header className="topbar">
      <h1 className="page-title">{activeLabel}</h1>
      <div className="topbar-user">...</div>
    </header>
    <main className="page-content">
      <Outlet context={{ selectedYear }} />
    </main>
  </div>
</div>
```

Wymagania:
- zachowaj `selectedYear` selector i logout,
- zachowaj routing bez zmian funkcjonalnych.

- [ ] **Step 3: Add sidebar/topbar styles in `theme.css`**

Dodaj klasy:
- `.dark-shell`, `.sidebar`, `.brand`, `.sidebar-nav`, `.nav-link`, `.nav-link.active`, `.cta-month`,
- `.main-shell`, `.topbar`, `.topbar-user`, `.page-title`.

Active nav ma miec neon indicator/pasek i ciemny pill.

- [ ] **Step 4: Run regression checks**

Run: `npm run test`
Expected: PASS

Run: `npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app/layout/AppLayout.tsx src/styles/theme.css
git commit -m "feat: rebuild app shell with dark sidebar and topbar"
```

### Task 3: Match Dashboard to reference composition

**Files:**
- Modify: `src/features/dashboard/DashboardPage.tsx`
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write failing verification step (pre-change build)**

Run: `npm run build`
Expected: PASS.

- [ ] **Step 2: Recompose dashboard markup**

W `DashboardPage.tsx` ustaw strukture:

```tsx
<section className="dashboard-shell">
  <h2 className="dashboard-heading">Dashboard</h2>

  <div className="dashboard-metrics-grid">
    <article className="metric-panel metric-panel-primary">...</article>
    <article className="metric-panel">...</article>
  </div>

  <section className="trend-panel">
    <h3>Trend Wzrostu</h3>
    <div className="trend-placeholder" />
  </section>
</section>
```

Zachowaj istniejace dane liczbowe i alerty logiczne.

- [ ] **Step 3: Add dashboard-specific dark styles**

W `theme.css` dodaj:
- `.dashboard-shell`, `.dashboard-heading`,
- `.dashboard-metrics-grid`, `.metric-panel`, `.metric-icon`, `.metric-kicker`, `.metric-main-value`,
- `.trend-panel`, `.trend-placeholder`.

Pierwszy panel ma subtelny neon glow podobny do referencji.

- [ ] **Step 4: Run test + build**

Run: `npm run test`
Expected: PASS

Run: `npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/dashboard/DashboardPage.tsx src/styles/theme.css
git commit -m "feat: align dashboard composition to dark neon reference"
```

### Task 4: Align forms pages and import table with dark system

**Files:**
- Modify: `src/features/months/MonthsPage.tsx`
- Modify: `src/features/csv/CsvImportPage.tsx`
- Modify: `src/features/pit/PitPage.tsx`
- Modify: `src/features/settings/SettingsPage.tsx`
- Modify: `src/features/auth/LoginPage.tsx`
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write failing verification step (pre-change build)**

Run: `npm run build`
Expected: PASS.

- [ ] **Step 2: Apply dark class hooks where needed in TSX files**

Dostosuj klasy kontenerow i sekcji do nowego systemu:
- `auth`: dark auth card and spacing,
- `months/pit/settings`: dark form cards,
- `csv`: dark table wrapper and status blocks.

Bez zmian handlerow i danych.

- [ ] **Step 3: Style forms/table/statuses in `theme.css`**

Dopracuj:
- inputs/select/textarea na dark tle,
- row actions i button hierarchy,
- table headers/rows/status colors na dark,
- readable error/success blocks,
- side effects bez utraty kontrastu.

- [ ] **Step 4: Run regression test suite**

Run: `npm run test`
Expected: PASS

Run: `npm run build`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/features/months/MonthsPage.tsx src/features/csv/CsvImportPage.tsx src/features/pit/PitPage.tsx src/features/settings/SettingsPage.tsx src/features/auth/LoginPage.tsx src/styles/theme.css
git commit -m "feat: apply dark neon styling across forms auth and import views"
```

### Task 5: Responsive polish + manual visual QA + deploy

**Files:**
- Modify: `src/styles/theme.css`

- [ ] **Step 1: Write failing verification step (mobile regression guard)**

Run: `npm run build`
Expected: PASS baseline.

- [ ] **Step 2: Implement final mobile/tablet polish**

W `theme.css` dopracuj breakpointy:
- `@media (max-width: 1100px)` - zwijanie metryk i topbar,
- `@media (max-width: 860px)` - sidebar -> pozioma nawigacja,
- `@media (max-width: 560px)` - 1 kolumna, przyciski full width, readable typography.

- [ ] **Step 3: Run full verification commands**

Run: `npm run test`
Expected: PASS

Run: `npm run build`
Expected: PASS

Run: `npm run dev`
Expected: app starts for manual visual checks.

- [ ] **Step 4: Execute manual screenshot parity checklist**

Checklist:
- Sidebar visual hierarchy and neon active nav match reference spirit.
- Dashboard heading + two top cards + trend panel composition are aligned.
- CTA `+ Nowy Miesiac` visible and usable.
- User card in top-right readable.
- Mobile/tablet do not overflow horizontally.

- [ ] **Step 5: Deploy hosting**

Run: `firebase deploy --only hosting --project distrostats34`
Expected: deploy complete, updated look available on `https://distrostats34.web.app`.

- [ ] **Step 6: Commit**

```bash
git add src/styles/theme.css
git commit -m "style: finalize responsive dark neon dashboard parity"
```
