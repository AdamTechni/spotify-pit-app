import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { useYearContext } from '../../app/layout/yearContext'
import { fetchNbpRate } from '../fx/nbp'
import { taxDataRepository } from '../tax-data/data/taxDataRepository'
import { buildYearSummary } from '../tax-data/domain/calculations'
import type { MonthRecord, UserProfile } from '../tax-data/domain/types'
import { generateAnnualReportPdf } from './reportPdf'
import { generatePit37DraftPdf } from './fillPit37Pdf'
import { getPit37Fields, getPitSupportMessage, isPitYearSupported } from './pitMappings'
import { downloadPdf } from '../shared/download'

function asMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Wystapil blad.'
}

const emptyProfile: UserProfile = {
  firstName: '',
  lastName: '',
  peselOrNip: '',
  addressLine1: '',
  postalCode: '',
  city: '',
  country: 'Polska',
  email: '',
  updatedAt: new Date(0).toISOString(),
}

export function PitPage() {
  const { user } = useAuth()
  const { selectedYear } = useYearContext()
  const [profile, setProfile] = useState<UserProfile>(emptyProfile)
  const [months, setMonths] = useState<MonthRecord[]>([])
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!user) {
      return
    }

    setLoading(true)
    setError(null)

    void Promise.all([
      taxDataRepository.getProfile(user.uid),
      taxDataRepository.getMonths(user.uid, selectedYear),
    ])
      .then(([nextProfile, nextMonths]) => {
        setProfile(nextProfile)
        setMonths(nextMonths)
      })
      .catch((nextError) => setError(asMessage(nextError)))
      .finally(() => setLoading(false))
  }, [selectedYear, user])

  const summary = useMemo(() => buildYearSummary(selectedYear, months), [months, selectedYear])
  const pitSupported = isPitYearSupported(selectedYear)
  const pitSupportMessage = getPitSupportMessage(selectedYear)
  const missingProfileFields = useMemo(() => {
    const required: Array<keyof UserProfile> = [
      'firstName',
      'lastName',
      'addressLine1',
      'postalCode',
      'city',
      'country',
      'email',
    ]
    return required.filter((field) => !String(profile[field] ?? '').trim())
  }, [profile])
  const hasIdentity = Boolean(profile.peselOrNip.trim())
  const unresolvedRateMonths = useMemo(
    () =>
      months
        .filter(
          (month) =>
            month.currency !== 'PLN' &&
            ((month.gross ?? 0) > 0 || month.net !== null) &&
            (month.nbpRate === null || month.nbpRate <= 0),
        )
        .map((month) => month.month),
    [months],
  )
  const canGeneratePit =
    pitSupported &&
    missingProfileFields.length === 0 &&
    hasIdentity &&
    unresolvedRateMonths.length === 0

  async function onSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) {
      return
    }

    setBusy(true)
    setError(null)
    setStatus(null)

    try {
      await taxDataRepository.saveProfile(user.uid, profile)
      setStatus('Zapisano dane profilu podatnika.')
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setBusy(false)
    }
  }

  async function onDownloadAnnualReport() {
    if (!user) {
      return
    }

    setBusy(true)
    setError(null)
    setStatus(null)

    try {
      const bytes = await generateAnnualReportPdf({
        year: selectedYear,
        userEmail: user.email ?? 'brak email',
        taxpayer: {
          firstName: profile.firstName,
          lastName: profile.lastName,
          pesel: profile.peselOrNip,
          nip: '',
          street: profile.addressLine1,
          postalCode: profile.postalCode,
          city: profile.city,
        },
        months,
        totals: {
          grossPln: summary.grossPln,
          commissionPln: summary.commissionPln,
          netPln: summary.netPln,
          averageMonthlyGrossPln: summary.averageMonthlyGrossPln,
          averageMonthlyNetPln: summary.averageMonthlyNetPln,
          averageMonthlyStreams: summary.averageMonthlyStreams,
          averageMonthlyListeners: summary.averageMonthlyListeners,
        },
      })
      downloadPdf(bytes, `raport-roczny-${selectedYear}.pdf`)
      setStatus('Wygenerowano raport roczny PDF.')
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setBusy(false)
    }
  }

  async function onDownloadPitDraft() {
    if (!canGeneratePit) {
      if (!pitSupported) {
        setError(pitSupportMessage)
      } else if (!hasIdentity) {
        setError('Uzupelnij PESEL/NIP, aby wygenerowac PIT.')
      } else if (missingProfileFields.length > 0) {
        setError(
          `Uzupelnij wymagane pola profilu: ${missingProfileFields.join(', ')}`,
        )
      } else if (unresolvedRateMonths.length > 0) {
        setError(
          `Brak kursu NBP dla miesiecy: ${unresolvedRateMonths.join(', ')}. Uzupelnij kursy przed generowaniem PIT.`,
        )
      }
      return
    }

    setBusy(true)
    setError(null)
    setStatus(null)

    try {
      const fields = getPit37Fields(selectedYear, profile, {
        grossPln: summary.grossPln,
        commissionPln: summary.commissionPln,
        netPln: summary.netPln,
      })
      const bytes = await generatePit37DraftPdf({
        year: selectedYear,
        fields,
      })
      downloadPdf(bytes, `pit37-szkic-${selectedYear}.pdf`)
      setStatus('Wygenerowano szkic PIT-37 PDF.')
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setBusy(false)
    }
  }

  async function onRetryMissingRates() {
    if (!user || unresolvedRateMonths.length === 0) {
      return
    }

    setBusy(true)
    setError(null)
    setStatus(null)

    const unresolvedRows = months.filter(
      (month) =>
        month.currency !== 'PLN' &&
        ((month.gross ?? 0) > 0 || month.net !== null) &&
        (month.nbpRate === null || month.nbpRate <= 0),
    )

    const updated: string[] = []
    const failed: string[] = []

    try {
      for (const month of unresolvedRows) {
        try {
          const fx = await fetchNbpRate(month.currency, selectedYear, month.month)

          await taxDataRepository.setCachedFxRate(
            user.uid,
            month.currency,
            selectedYear,
            month.month,
            fx.rate,
            fx.date,
          )

          await taxDataRepository.saveMonth(user.uid, selectedYear, {
            month: month.month,
            gross: month.gross,
            currency: month.currency,
            nbpRate: fx.rate,
            nbpRateDate: fx.date,
          })

          updated.push(month.month)
        } catch {
          failed.push(month.month)
        }
      }

      const refreshedMonths = await taxDataRepository.getMonths(user.uid, selectedYear)
      setMonths(refreshedMonths)

      if (updated.length > 0 && failed.length === 0) {
        setStatus(`Uzupelniono kursy NBP dla miesiecy: ${updated.join(', ')}.`)
      } else if (updated.length > 0 && failed.length > 0) {
        setStatus(`Uzupelniono kursy NBP dla miesiecy: ${updated.join(', ')}.`)
        setError(`Nie udalo sie pobrac kursu dla miesiecy: ${failed.join(', ')}.`)
      } else {
        setError('Nie udalo sie pobrac brakujacych kursow NBP. Sprobuj ponownie za chwile.')
      }
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="glass-card premium-reveal pit-page">
      <div className="section-head">
        <h2>PIT-37</h2>
        <p className="muted">Dane podatnika, podsumowanie roku i eksport PDF.</p>
      </div>
      <p className="status error">
        Szkic PIT-37 jest generowany automatycznie. Zweryfikuj wszystkie wartosci przed zlozeniem
        deklaracji.
      </p>

      {loading ? <p>Ladowanie danych...</p> : null}

      <form className="form-grid form-grid-premium dark-form-card" onSubmit={onSaveProfile}>
        <label>
          Imie
          <input
            value={profile.firstName}
            onChange={(event) => setProfile((prev) => ({ ...prev, firstName: event.target.value }))}
          />
        </label>
        <label>
          Nazwisko
          <input
            value={profile.lastName}
            onChange={(event) => setProfile((prev) => ({ ...prev, lastName: event.target.value }))}
          />
        </label>
        <label>
          PESEL lub NIP
          <input
            value={profile.peselOrNip}
            onChange={(event) => setProfile((prev) => ({ ...prev, peselOrNip: event.target.value }))}
          />
        </label>
        <label>
          Adres (linia 1)
          <input
            value={profile.addressLine1}
            onChange={(event) => setProfile((prev) => ({ ...prev, addressLine1: event.target.value }))}
          />
        </label>
        <label>
          Kod pocztowy
          <input
            value={profile.postalCode}
            onChange={(event) => setProfile((prev) => ({ ...prev, postalCode: event.target.value }))}
          />
        </label>
        <label>
          Miasto
          <input
            value={profile.city}
            onChange={(event) => setProfile((prev) => ({ ...prev, city: event.target.value }))}
          />
        </label>
        <label>
          Kraj
          <input
            value={profile.country}
            onChange={(event) => setProfile((prev) => ({ ...prev, country: event.target.value }))}
          />
        </label>
        <label>
          E-mail
          <input
            value={profile.email}
            onChange={(event) => setProfile((prev) => ({ ...prev, email: event.target.value }))}
          />
        </label>

        <div className="row-actions dark-row-actions">
          <button type="submit" disabled={busy}>
            Zapisz profil
          </button>
          <button type="button" className="secondary" disabled={busy} onClick={() => void onDownloadAnnualReport()}>
            Pobierz raport roczny PDF
          </button>
          <button
            type="button"
            className="secondary"
            disabled={busy || !canGeneratePit}
            onClick={() => void onDownloadPitDraft()}
          >
            Pobierz szkic PIT-37 PDF
          </button>
        </div>
      </form>

      <div className="form-status-group status-stack">
        {!pitSupported ? <p className="status error">{pitSupportMessage}</p> : null}
        {pitSupported && !hasIdentity ? (
          <p className="status error">Uzupelnij PESEL/NIP, aby wygenerowac PIT.</p>
        ) : null}
        {pitSupported && hasIdentity && missingProfileFields.length > 0 ? (
          <p className="status error">
            Uzupelnij wymagane pola profilu: {missingProfileFields.join(', ')}
          </p>
        ) : null}
        {pitSupported && unresolvedRateMonths.length > 0 ? (
          <>
            <p className="status error">
              Brak kursu NBP dla miesiecy: {unresolvedRateMonths.join(', ')}. Uzupelnij kursy przed
              generowaniem PIT.
            </p>
            <div className="row-actions dark-row-actions">
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => void onRetryMissingRates()}
              >
                Ponow probe pobrania kursow NBP
              </button>
            </div>
          </>
        ) : null}
      </div>

      <div className="summary-row dark-summary-row">
        <p>Przychod: {summary.grossPln.toFixed(2)} PLN</p>
        <p>Koszty/Prowizja: {summary.commissionPln.toFixed(2)} PLN</p>
        <p>Dochod: {summary.netPln.toFixed(2)} PLN</p>
        <p>Streamy lacznie: {summary.totalStreams}</p>
        <p>Sluchacze lacznie: {summary.totalListeners}</p>
      </div>

      <div role="status" aria-live="polite" aria-atomic="true">
        {status ? <p className="status success">{status}</p> : null}
      </div>
      <div role="alert" aria-live="assertive" aria-atomic="true">
        {error ? <p className="status error">{error}</p> : null}
      </div>
    </section>
  )
}
