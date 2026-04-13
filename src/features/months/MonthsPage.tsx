import { useEffect, useMemo, useState } from 'react'
import { useYearContext } from '../../app/layout/yearContext'
import { useAuth } from '../auth/useAuth'
import { fetchNbpRate } from '../fx/nbp'
import { taxDataRepository } from '../tax-data/data/taxDataRepository'
import { monthLabel, toMonthId, toMonthRecord } from '../tax-data/domain/calculations'
import type { MonthId, MonthRecord, MonthRecordInput } from '../tax-data/domain/types'

type DraftRow = {
  month: MonthId
  gross: string
  net: string
  streams: string
  listeners: string
  currency: string
  notes: string
}

function asDraft(existing?: MonthRecord): DraftRow {
  return {
    month: existing?.month ?? '01',
    gross: existing?.gross == null ? '' : String(existing.gross),
    net: existing?.net == null ? '' : String(existing.net),
    streams: existing?.streams == null ? '' : String(existing.streams),
    listeners: existing?.listeners == null ? '' : String(existing.listeners),
    currency: existing?.currency ?? 'PLN',
    notes: existing?.notes ?? '',
  }
}

function asMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Wystapil blad operacji.'
}

export function MonthsPage() {
  const { user } = useAuth()
  const { selectedYear } = useYearContext()

  const [records, setRecords] = useState<MonthRecord[]>([])
  const [selectedMonth, setSelectedMonth] = useState<MonthId>('01')
  const [draft, setDraft] = useState<DraftRow>(asDraft())
  const [status, setStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!user) {
      return
    }

    setLoading(true)
    setError(null)
    setStatus(null)

    void taxDataRepository
      .getMonths(user.uid, selectedYear)
      .then(async (next) => {
        setRecords(next)
        const existing = next.find((item) => item.month === selectedMonth)
        if (existing) {
          setDraft(asDraft(existing))
          return
        }

        const meta = await taxDataRepository.getTaxYearMeta(user.uid, selectedYear)
        setDraft({ ...asDraft(), month: selectedMonth, currency: meta.defaultCurrency ?? 'PLN' })
      })
      .catch((nextError) => setError(asMessage(nextError)))
      .finally(() => setLoading(false))
  }, [selectedMonth, selectedYear, user])

  const monthOptions = useMemo(
    () => Array.from({ length: 12 }, (_, index) => toMonthId(index + 1)),
    []
  )

  const selectedRecord = records.find((item) => item.month === selectedMonth)

  const unresolvedRateRecords = useMemo(
    () =>
      records.filter(
        (month) =>
          month.currency !== 'PLN' &&
          ((month.gross ?? 0) > 0 || month.net !== null) &&
          (month.nbpRate === null || month.nbpRate <= 0)
      ),
    [records]
  )

  const hasSelectedUnresolvedRate = unresolvedRateRecords.some(
    (month) => month.month === selectedMonth
  )

  useEffect(() => {
    setDraft(asDraft(selectedRecord))
  }, [selectedRecord])

  async function onSave() {
    if (!user) {
      return
    }

    setSaving(true)
    setError(null)
    setStatus(null)

    try {
      const gross = draft.gross.trim() ? Number(draft.gross.replace(',', '.')) : null
      const net = draft.net.trim() ? Number(draft.net.replace(',', '.')) : null
      const streams = draft.streams.trim() ? Number(draft.streams.replace(',', '.')) : null
      const listeners = draft.listeners.trim() ? Number(draft.listeners.replace(',', '.')) : null
      const currency = draft.currency.trim().toUpperCase()

      if (gross === null || !Number.isFinite(gross) || gross < 0) {
        throw new Error('Podaj poprawna kwote brutto.')
      }

      if (net !== null) {
        if (!Number.isFinite(net) || net < 0) {
          throw new Error('Podaj poprawna kwote netto.')
        }
        if (net > gross) {
          throw new Error('Kwota netto nie moze byc wieksza od brutto.')
        }
      }

      if (streams !== null && (!Number.isFinite(streams) || streams < 0)) {
        throw new Error('Podaj poprawna liczbe streamow.')
      }

      if (listeners !== null && (!Number.isFinite(listeners) || listeners < 0)) {
        throw new Error('Podaj poprawna liczbe sluchaczy.')
      }

      let nbpRate: number | null = null
      let nbpRateDate: string | null = null

      if (currency !== 'PLN') {
        const cached = await taxDataRepository.getCachedFxRate(
          user.uid,
          currency,
          selectedYear,
          selectedMonth
        )

        if (cached) {
          nbpRate = cached.rate
          nbpRateDate = cached.effectiveDate
        } else {
          try {
            const fx = await fetchNbpRate(currency, selectedYear, selectedMonth)
            nbpRate = fx.rate
            nbpRateDate = fx.date
            await taxDataRepository.setCachedFxRate(
              user.uid,
              currency,
              selectedYear,
              selectedMonth,
              fx.rate,
              fx.date
            )
          } catch {
            nbpRate = null
            nbpRateDate = null
            setStatus(
              'Zapisano rekord bez kursu NBP. Uzupelnij pozniej kurs, aby uwzglednic miesiac w PIT.'
            )
          }
        }
      } else {
        nbpRate = 1
      }

      const payload: MonthRecordInput = {
        month: selectedMonth,
        gross,
        net,
        streams,
        listeners,
        currency,
        nbpRate,
        nbpRateDate,
        notes: draft.notes.trim() || null,
        source: 'manual',
      }

      const saved = await taxDataRepository.saveMonth(user.uid, selectedYear, payload)
      setRecords((prev) => {
        const filtered = prev.filter((item) => item.month !== saved.month)
        return [...filtered, saved].sort((a, b) => a.month.localeCompare(b.month))
      })
      setStatus((current) => current ?? 'Zapisano rekord miesiaca.')
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setSaving(false)
    }
  }

  async function onClear() {
    if (!user) {
      return
    }

    setSaving(true)
    setError(null)
    setStatus(null)

    try {
      await taxDataRepository.clearMonth(user.uid, selectedYear, selectedMonth)
      setRecords((prev) => prev.filter((item) => item.month !== selectedMonth))
      setDraft({ ...asDraft(), month: selectedMonth })
      setStatus('Usunieto rekord miesiaca.')
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setSaving(false)
    }
  }

  async function onRetryNbpRate() {
    if (!user || !selectedRecord || selectedRecord.currency === 'PLN') {
      return
    }

    setSaving(true)
    setError(null)
    setStatus(null)

    try {
      const fx = await fetchNbpRate(selectedRecord.currency, selectedYear, selectedMonth)
      await taxDataRepository.setCachedFxRate(
        user.uid,
        selectedRecord.currency,
        selectedYear,
        selectedMonth,
        fx.rate,
        fx.date
      )

      const refreshed = await taxDataRepository.saveMonth(user.uid, selectedYear, {
        month: selectedMonth,
        gross: selectedRecord.gross,
        currency: selectedRecord.currency,
        nbpRate: fx.rate,
        nbpRateDate: fx.date,
      })

      setRecords((prev) => {
        const filtered = prev.filter((item) => item.month !== refreshed.month)
        return [...filtered, refreshed].sort((a, b) => a.month.localeCompare(b.month))
      })

      setStatus(`Uzupelniono kurs NBP (${fx.rate.toFixed(4)}) dla miesiaca ${monthLabel(selectedMonth)}.`)
    } catch (nextError) {
      setError(asMessage(nextError))
    } finally {
      setSaving(false)
    }
  }

  const preview = toMonthRecord({
    month: selectedMonth,
    gross: draft.gross.trim() ? Number(draft.gross.replace(',', '.')) : null,
    net: draft.net.trim() ? Number(draft.net.replace(',', '.')) : null,
    streams: draft.streams.trim() ? Number(draft.streams.replace(',', '.')) : null,
    listeners: draft.listeners.trim() ? Number(draft.listeners.replace(',', '.')) : null,
    currency: draft.currency.trim().toUpperCase() || 'PLN',
    nbpRate: selectedRecord?.nbpRate ?? (draft.currency.trim().toUpperCase() === 'PLN' ? 1 : null),
    nbpRateDate: selectedRecord?.nbpRateDate ?? null,
    notes: draft.notes,
    source: 'manual',
  })

  return (
    <section className="glass-card premium-reveal months-page">
      <div className="section-head">
        <h2>Miesiace</h2>
        <p className="muted">Edycja danych miesiecznych dla roku {selectedYear}.</p>
      </div>

      {loading ? <p>Ladowanie danych...</p> : null}

      <div className="form-grid form-grid-premium dark-form-card">
        <label>
          Miesiac
          <select
            value={selectedMonth}
            onChange={(event) => setSelectedMonth(event.target.value as MonthId)}
          >
            {monthOptions.map((month) => (
              <option key={month} value={month}>
                {monthLabel(month)}
              </option>
            ))}
          </select>
        </label>

        <label>
          Przychod brutto
          <input
            value={draft.gross}
            onChange={(event) => setDraft((prev) => ({ ...prev, gross: event.target.value }))}
            placeholder="0.00"
          />
        </label>

        <label>
          Przychod netto (opcjonalnie)
          <input
            value={draft.net}
            onChange={(event) => setDraft((prev) => ({ ...prev, net: event.target.value }))}
            placeholder="0.00"
          />
        </label>

        <label>
          Streamy (opcjonalnie)
          <input
            value={draft.streams}
            onChange={(event) => setDraft((prev) => ({ ...prev, streams: event.target.value }))}
            placeholder="0"
          />
        </label>

        <label>
          Sluchacze (opcjonalnie)
          <input
            value={draft.listeners}
            onChange={(event) => setDraft((prev) => ({ ...prev, listeners: event.target.value }))}
            placeholder="0"
          />
        </label>

        <label>
          Waluta
          <input
            value={draft.currency}
            onChange={(event) => setDraft((prev) => ({ ...prev, currency: event.target.value }))}
            placeholder="PLN"
          />
        </label>

        <label>
          Notatka
          <input
            value={draft.notes}
            onChange={(event) => setDraft((prev) => ({ ...prev, notes: event.target.value }))}
            placeholder="Opcjonalna notatka"
          />
        </label>
      </div>

      <div className="summary-row dark-summary-row">
        <p>Status: {preview.status}</p>
        <p>Prowizja PLN: {preview.commissionPln.toFixed(2)}</p>
        <p>
          Prowizja %:{' '}
          {preview.commissionPercent === null ? 'brak' : `${preview.commissionPercent.toFixed(2)}%`}
        </p>
        <p>Brutto PLN: {(preview.grossPln ?? 0).toFixed(2)}</p>
      </div>

      {unresolvedRateRecords.length > 0 ? (
        <p className="status error">
          Brak kursu NBP dla miesiecy: {unresolvedRateRecords.map((month) => monthLabel(month.month)).join(', ')}.
          Zaznacz miesiac i uzyj przycisku ponowienia.
        </p>
      ) : null}

      {preview.commissionPercent !== null && preview.commissionPercent > 20 ? (
        <p className="status error">Uwaga: prowizja przekracza 20% - sprawdz dane netto/brutto.</p>
      ) : null}

      <div className="row-actions">
        <button type="button" disabled={saving} onClick={() => void onSave()}>
          Zapisz miesiac
        </button>
        <button
          type="button"
          className="secondary"
          disabled={saving || !hasSelectedUnresolvedRate}
          onClick={() => void onRetryNbpRate()}
        >
          Ponow probe pobrania kursu NBP
        </button>
        <button type="button" className="secondary" disabled={saving} onClick={() => void onClear()}>
          Usun miesiac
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
