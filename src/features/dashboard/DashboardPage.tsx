import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../auth/useAuth'
import { useYearContext } from '../../app/layout/yearContext'
import { taxDataRepository } from '../tax-data/data/taxDataRepository'
import { buildYearSummary, monthLabel, toMonthId } from '../tax-data/domain/calculations'
import type { MonthRecord, UserProfile } from '../tax-data/domain/types'

type DashboardDataState = {
  key: string
  months: MonthRecord[]
  profile: UserProfile | null
  error: string | null
}

const EMPTY_MONTHS: MonthRecord[] = []

function asMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Wystapil blad podczas pobierania danych.'
}

export function DashboardPage() {
  const { user } = useAuth()
  const { selectedYear } = useYearContext()
  const [dataState, setDataState] = useState<DashboardDataState | null>(null)

  const requestKey = user ? `${user.uid}:${selectedYear}` : null
  const loading = requestKey !== null && dataState?.key !== requestKey
  const months = dataState?.key === requestKey ? dataState.months : EMPTY_MONTHS
  const profile = dataState?.key === requestKey ? dataState.profile : null
  const error = dataState?.key === requestKey ? dataState.error : null

  useEffect(() => {
    if (!user) {
      return
    }

    const key = `${user.uid}:${selectedYear}`
    let cancelled = false

    void Promise.all([
      taxDataRepository.getMonths(user.uid, selectedYear),
      taxDataRepository.getProfile(user.uid),
    ])
      .then(([nextMonths, nextProfile]) => {
        if (cancelled) {
          return
        }

        setDataState({
          key,
          months: nextMonths,
          profile: nextProfile,
          error: null,
        })
      })
      .catch((nextError) => {
        if (cancelled) {
          return
        }

        setDataState({
          key,
          months: [],
          profile: null,
          error: asMessage(nextError),
        })
      })

    return () => {
      cancelled = true
    }
  }, [selectedYear, user])

  const summary = useMemo(() => buildYearSummary(selectedYear, months), [months, selectedYear])

  const missingProfileFields = useMemo(() => {
    if (!profile) {
      return []
    }

    const labels: Record<keyof UserProfile, string> = {
      firstName: 'imie',
      lastName: 'nazwisko',
      peselOrNip: 'PESEL/NIP',
      addressLine1: 'adres',
      postalCode: 'kod pocztowy',
      city: 'miasto',
      country: 'kraj',
      email: 'e-mail',
      updatedAt: 'data aktualizacji',
    }

    const required: Array<keyof UserProfile> = [
      'firstName',
      'lastName',
      'peselOrNip',
      'addressLine1',
      'postalCode',
      'city',
      'country',
      'email',
    ]

    return required
      .filter((field) => !String(profile[field] ?? '').trim())
      .map((field) => labels[field])
  }, [profile])

  const missingMonthEntries = useMemo(() => {
    const existing = new Set(months.map((month) => month.month))
    return Array.from({ length: 12 }, (_, index) => toMonthId(index + 1))
      .filter((month) => !existing.has(month))
      .map((month) => monthLabel(month))
  }, [months])

  const incompleteMonthAlerts = useMemo(() => {
    return months
      .map((month) => {
        const missing: string[] = []
        if (month.gross === null) {
          missing.push('brutto')
        }
        if (month.net === null) {
          missing.push('netto')
        }
        if (month.streams === null) {
          missing.push('streamy')
        }
        if (month.listeners === null) {
          missing.push('sluchacze')
        }
        if (!month.currency.trim()) {
          missing.push('waluta')
        }
        if (month.currency !== 'PLN' && (month.nbpRate === null || month.nbpRate <= 0)) {
          missing.push('kurs NBP')
        }

        if (missing.length === 0) {
          return null
        }

        return `${monthLabel(month.month)}: ${missing.join(', ')}`
      })
      .filter((item): item is string => item !== null)
  }, [months])

  return (
    <section className="dashboard-shell premium-reveal">
      <h2 className="dashboard-heading">Dashboard</h2>

      {loading ? (
        <p role="status" aria-live="polite" aria-atomic="true">
          Ladowanie danych...
        </p>
      ) : null}
      {error ? (
        <p className="status error" role="alert" aria-live="assertive" aria-atomic="true">
          {error}
        </p>
      ) : null}

      <div className="dashboard-metrics-grid">
        <article
          className="metric-panel metric-panel-primary"
          role="group"
          aria-labelledby="kpi-gross-label"
          aria-describedby="kpi-gross-value"
        >
          <p className="metric-icon" aria-hidden="true">
            PLN
          </p>
          <p className="metric-kicker" id="kpi-gross-label">
            Przychod roczny
          </p>
          <p className="metric-main-value" id="kpi-gross-value">
            {summary.grossPln.toFixed(2)} PLN
          </p>
        </article>

        <article
          className="metric-panel"
          role="group"
          aria-labelledby="kpi-net-label"
          aria-describedby="kpi-net-value"
        >
          <p className="metric-icon" aria-hidden="true">
            NET
          </p>
          <p className="metric-kicker" id="kpi-net-label">
            Dochod roczny
          </p>
          <p className="metric-main-value" id="kpi-net-value">
            {summary.netPln.toFixed(2)} PLN
          </p>
        </article>
      </div>

      <section className="trend-panel" aria-label="Trend wzrostu">
        <h3>Trend Wzrostu</h3>
        <div className="trend-placeholder">
          <p>Sredni miesieczny przychod: {summary.averageMonthlyGrossPln.toFixed(2)} PLN</p>
          <p>Miesiace kompletne: {summary.completeMonths}</p>
          <p>Niepelne miesiace: {summary.partialMonths}</p>
          <p>Brakujace miesiace: {summary.missingMonths}</p>
          <p>Srednie streamy / miesiac: {summary.averageMonthlyStreams.toFixed(2)}</p>
          <p>Sredni sluchacze / miesiac: {summary.averageMonthlyListeners.toFixed(2)}</p>
        </div>
      </section>

      {missingProfileFields.length > 0 ? (
        <p className="status warning">Brakujace pola profilu: {missingProfileFields.join(', ')}.</p>
      ) : null}

      {missingMonthEntries.length > 0 ? (
        <p className="status warning">Brak wpisow dla miesiecy: {missingMonthEntries.join(', ')}.</p>
      ) : null}

      {incompleteMonthAlerts.length > 0 ? (
        <div className="status warning">
          <p>Miesiace z brakami danych wymaganych do pelnego rozliczenia:</p>
          <ul>
            {incompleteMonthAlerts.map((alert) => (
              <li key={alert}>{alert}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
