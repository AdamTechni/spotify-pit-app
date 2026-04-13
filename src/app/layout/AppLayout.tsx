import { useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../features/auth/useAuth'

const navItems = [
  { to: '/dashboard', label: 'Panel' },
  { to: '/months', label: 'Miesiace' },
  { to: '/import', label: 'Import' },
  { to: '/pit', label: 'PIT' },
  { to: '/settings', label: 'Ustawienia' },
]

export function AppLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const currentYear = new Date().getFullYear()
  const years = useMemo(
    () => Array.from({ length: 6 }, (_, index) => currentYear - index),
    [currentYear],
  )
  const [selectedYear, setSelectedYear] = useState<number>(currentYear)
  const { user, logout } = useAuth()
  const activeLabel =
    navItems.find((item) => location.pathname === item.to || location.pathname.startsWith(`${item.to}/`))
      ?.label ?? 'Panel'

  return (
    <div className="layout-root dark-shell">
      <aside className="sidebar">
        <div className="brand" aria-label="Spotify PIT">
          Spotify<span>PIT</span>
        </div>

        <nav className="sidebar-nav" aria-label="Nawigacja glowna">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <button type="button" className="cta-month" onClick={() => navigate('/months')}>
          + Nowy Miesiac
        </button>
      </aside>

      <div className="main-shell">
        <header className="topbar shell-card">
          <h1 className="page-title">{activeLabel}</h1>

          <div className="topbar-user">
            <label htmlFor="year" className="year-label">
              Rok
            </label>
            <select
              id="year"
              value={selectedYear}
              onChange={(event) => setSelectedYear(Number(event.target.value))}
            >
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
            <span className="user-mail">{user?.email ?? 'Brak konta'}</span>
            <button type="button" className="secondary" onClick={() => void logout()}>
              Wyloguj
            </button>
          </div>
        </header>

        <main className="page-content">
          <Outlet context={{ selectedYear }} />
        </main>
      </div>
    </div>
  )
}
