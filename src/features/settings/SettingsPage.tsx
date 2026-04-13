import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { useYearContext } from '../../app/layout/yearContext'
import { taxDataRepository } from '../tax-data/data/taxDataRepository'
import type { UserProfile } from '../tax-data/domain/types'

function asMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Nie udalo sie zapisac ustawien.'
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

export function SettingsPage() {
  const { user } = useAuth()
  const { selectedYear } = useYearContext()

  const [profile, setProfile] = useState<UserProfile>(emptyProfile)
  const [currency, setCurrency] = useState('PLN')
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const missingProfileFields = useMemo(() => {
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
    return required.filter((field) => !String(profile[field] ?? '').trim())
  }, [profile])

  useEffect(() => {
    if (!user) {
      return
    }

    setError(null)
    setStatus(null)

    void Promise.all([
      taxDataRepository.getTaxYearMeta(user.uid, selectedYear),
      taxDataRepository.getProfile(user.uid),
    ])
      .then(([meta, userProfile]) => {
        setCurrency(meta.defaultCurrency ?? 'PLN')
        setProfile(userProfile)
      })
      .catch((nextError) => setError(asMessage(nextError)))
  }, [selectedYear, user])

  async function onSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) {
      return
    }

    setSaving(true)
    setError(null)
    setStatus(null)

    try {
      await taxDataRepository.saveProfile(user.uid, profile)
      setStatus('Zapisano profil podatnika.')
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setSaving(false)
    }
  }

  async function onSave() {
    if (!user) {
      return
    }

    setSaving(true)
    setError(null)
    setStatus(null)

    try {
      await taxDataRepository.setDefaultCurrencyForYear(user.uid, selectedYear, currency)
      setStatus('Zapisano ustawienia domyslnej waluty.')
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="glass-card premium-reveal settings-page">
      <div className="section-head">
        <h2>Ustawienia</h2>
        <p className="muted">Domyslna waluta i podstawowe dane profilu podatnika.</p>
      </div>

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
          <button type="submit" disabled={saving}>
            Zapisz profil
          </button>
        </div>
      </form>

      {missingProfileFields.length > 0 ? (
        <p className="status error">Brakujace pola profilu: {missingProfileFields.join(', ')}</p>
      ) : null}

      <div className="form-grid form-grid-premium dark-form-card">
        <label>
          Waluta domyslna ({selectedYear})
          <input value={currency} onChange={(event) => setCurrency(event.target.value)} maxLength={3} />
        </label>
      </div>

      <div className="row-actions dark-row-actions">
        <button type="button" disabled={saving} onClick={() => void onSave()}>
          Zapisz ustawienia
        </button>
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
