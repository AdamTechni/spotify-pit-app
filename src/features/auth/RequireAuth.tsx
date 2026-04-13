import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { firebaseConfigError } from '../../lib/firebase'
import { useAuth } from './useAuth'

export function RequireAuth() {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <main className="centered-page">
        <section className="glass-card">
          <h1>Trwa ladowanie...</h1>
          <p>Sprawdzamy sesje uzytkownika.</p>
        </section>
      </main>
    )
  }

  if (firebaseConfigError) {
    return (
      <main className="centered-page">
        <section className="glass-card">
          <h1>Brak konfiguracji Firebase</h1>
          <p>{firebaseConfigError}</p>
          <p className="muted">Ustaw plik .env.local i uruchom aplikacje ponownie.</p>
        </section>
      </main>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
