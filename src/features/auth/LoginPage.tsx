import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './useAuth'

function asMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message
  }
  return 'Wystapil nieznany blad.'
}

export function LoginPage() {
  const { user, login, register, reset, google } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [info, setInfo] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const destination =
    (location.state as { from?: string } | null)?.from ?? '/dashboard'

  if (user) {
    return <Navigate to={destination} replace />
  }

  async function runAction(
    action: () => Promise<void>,
    okMessage: string,
    options?: { redirectOnSuccess?: boolean },
  ) {
    setPending(true)
    setError(null)
    setInfo(null)

    try {
      await action()
      setInfo(okMessage)
      if (options?.redirectOnSuccess ?? true) {
        navigate(destination, { replace: true })
      }
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setPending(false)
    }
  }

  function onLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void runAction(
      async () => {
        await login(email, password)
      },
      'Zalogowano pomyslnie.',
    )
  }

  function onRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void runAction(
      async () => {
        await register(email, password)
      },
      'Konto zostalo utworzone.',
    )
  }

  function onReset() {
    if (!email) {
      setError('Podaj adres e-mail, aby zresetowac haslo.')
      return
    }

    void runAction(
      async () => {
        await reset(email)
      },
      'Wyslalismy link do resetu hasla.',
      { redirectOnSuccess: false },
    )
  }

  function onGoogle() {
    void runAction(
      async () => {
        await google()
      },
      'Zalogowano przez Google.',
    )
  }

  return (
    <main className="centered-page auth-page-bg dark-auth-shell">
      <section className="glass-card auth-card premium-reveal dark-auth-card">
        <p className="kicker">Spotify PIT</p>
        <h1>Twoje centrum rozliczen</h1>
        <p className="muted">Zaloguj sie, aby zarzadzac rozliczeniami i eksportowac dokumenty.</p>

        <form onSubmit={onLogin} className="auth-form">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="jan.kowalski@email.pl"
            required
          />

          <label htmlFor="password">Haslo</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            minLength={6}
            required
          />

          <div className="auth-actions dark-row-actions">
            <button type="submit" disabled={pending}>
              Zaloguj
            </button>
            <button type="button" className="secondary" disabled={pending} onClick={onReset}>
              Reset hasla
            </button>
          </div>
        </form>

        <form onSubmit={onRegister} className="auth-form compact-top">
          <button type="submit" className="secondary" disabled={pending}>
            Zarejestruj konto
          </button>
        </form>

        <button type="button" className="google-button" disabled={pending} onClick={onGoogle}>
          Kontynuuj przez Google
        </button>

        <div className="status-stack" aria-live="polite" aria-atomic="true">
          {info ? <p className="status success">{info}</p> : null}
        </div>
        <div aria-live="assertive" aria-atomic="true">
          {error ? <p className="status error">{error}</p> : null}
        </div>
      </section>
    </main>
  )
}
