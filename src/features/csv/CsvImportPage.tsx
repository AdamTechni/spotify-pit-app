import { useMemo, useState } from 'react'
import { useYearContext } from '../../app/layout/yearContext'
import { useAuth } from '../auth/useAuth'
import { fetchNbpRate } from '../fx/nbp'
import { taxDataRepository } from '../tax-data/data/taxDataRepository'
import {
  detectSpotifyForArtistsHeaders,
  mapCsvRows,
  mapSpotifyForArtistsRows,
  parseCsvText,
  suggestColumnMap,
  type CsvImportMap,
} from './csvImport'

function asMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Nie udalo sie zaimportowac danych.'
}

type ImportMode = 'standard' | 'spotifyForArtistsAuto'

type ImportPreviewRow = {
  rowNumber: number
  month: string | null
  gross: number | null
  net: number | null
  streams: number | null
  listeners: number | null
  currency: string
  errors: string[]
}

export function CsvImportPage() {
  const { user } = useAuth()
  const { selectedYear } = useYearContext()

  const [csvText, setCsvText] = useState('')
  const [headers, setHeaders] = useState<string[]>([])
  const [filename, setFilename] = useState('')
  const [importMode, setImportMode] = useState<ImportMode>('standard')
  const [columnMap, setColumnMap] = useState<CsvImportMap>({
    month: '',
    gross: '',
    net: '',
    streams: '',
    listeners: '',
    currency: '',
  })
  const [errors, setErrors] = useState<string[]>([])
  const [previewRows, setPreviewRows] = useState<ImportPreviewRow[]>([])
  const [previewCount, setPreviewCount] = useState(0)
  const [status, setStatus] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const isMappingComplete = useMemo(
    () =>
      Boolean(columnMap.month && columnMap.gross && columnMap.currency),
    [columnMap]
  )

  function onParse() {
    setStatus(null)
    setErrors([])
    setPreviewRows([])
    const parsed = parseCsvText(csvText)
    setHeaders(parsed.headers)

    if (parsed.headers.length === 0) {
      setErrors(['Nie wykryto naglowkow CSV.'])
      return
    }

    if (detectSpotifyForArtistsHeaders(parsed.headers)) {
      setImportMode('spotifyForArtistsAuto')
      setStatus('Wykryto format Spotify for Artists. Uzyj trybu Auto i uruchom import.')
    } else {
      setImportMode('standard')
      setStatus('Wczytano naglowki. Ustaw mapowanie i uruchom import.')
    }

    setColumnMap(suggestColumnMap(parsed.headers))
  }

  function onFilePicked(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    setFilename(file.name)
    setStatus(null)
    setErrors([])
    setPreviewRows([])

    const reader = new FileReader()
    reader.onload = () => {
      setCsvText(typeof reader.result === 'string' ? reader.result : '')
    }
    reader.onerror = () => {
      setErrors(['Nie udalo sie odczytac pliku CSV.'])
    }
    reader.readAsText(file)
  }

  async function onImport() {
    if (!user) {
      setErrors(['Musisz byc zalogowany, aby zaimportowac dane.'])
      return
    }

    if (importMode === 'standard' && !isMappingComplete) {
      setErrors(['Ustaw mapowanie kolumn: miesiac, brutto i waluta.'])
      return
    }

    setLoading(true)
    setErrors([])
    setStatus(null)

    try {
      const parsed = parseCsvText(csvText)

      if (importMode === 'spotifyForArtistsAuto') {
        const normalizedHeaders = new Set(parsed.headers.map((header) => header.trim().toLowerCase()))
        const missingHeaders = ['date', 'streams', 'listeners'].filter(
          (header) => !normalizedHeaders.has(header)
        )

        if (missingHeaders.length > 0) {
          setErrors([
            `Brak wymaganych kolumn Spotify for Artists (Auto): ${missingHeaders.join(', ')}.`,
          ])
          return
        }

        const mapped = mapSpotifyForArtistsRows(parsed.rows, selectedYear)

        setPreviewRows(
          mapped.rows.map((row, index) => ({
            rowNumber: index + 1,
            month: row.month,
            gross: row.gross,
            net: row.net ?? null,
            streams: row.streams ?? null,
            listeners: row.listeners ?? null,
            currency: row.currency,
            errors: [],
          }))
        )

        if (mapped.rows.length === 0) {
          setErrors(
            Array.from(new Set(mapped.errors.length > 0 ? mapped.errors : ['Brak poprawnych wierszy do importu.']))
          )
          return
        }

        await taxDataRepository.saveManyMonths(user.uid, selectedYear, mapped.rows)
        setPreviewCount(mapped.rows.length)

        const invalidCount = mapped.preview.length - mapped.rows.length
        const messages: string[] = [`Zaimportowano miesiace S4A: ${mapped.rows.length}.`]

        if (invalidCount > 0) {
          messages.push(`Pominieto bledne wiersze: ${invalidCount}.`)
        }

        setStatus(messages.join(' '))
        if (mapped.errors.length > 0) {
          setErrors(Array.from(new Set(mapped.errors)))
        }
        return
      }

      const mapped = mapCsvRows(parsed.rows, {
        month: columnMap.month,
        gross: columnMap.gross,
        net: columnMap.net || undefined,
        streams: columnMap.streams || undefined,
        listeners: columnMap.listeners || undefined,
        currency: columnMap.currency,
      })

      setPreviewRows(mapped.preview)

      const validRows = mapped.preview
        .filter((row) => row.errors.length === 0 && row.payload !== null)
        .map((row) => row.payload!)

      if (validRows.length === 0) {
        setErrors(Array.from(new Set(mapped.errors.length > 0 ? mapped.errors : ['Brak poprawnych wierszy do importu.'])))
        return
      }

      const unresolvedRates: string[] = []
      const withFx = []

      for (const row of validRows) {
        if (row.currency === 'PLN') {
          withFx.push({ ...row, nbpRate: 1, nbpRateDate: null })
          continue
        }

        const cached = await taxDataRepository.getCachedFxRate(
          user.uid,
          row.currency,
          selectedYear,
          row.month
        )

        if (cached) {
          withFx.push({
            ...row,
            nbpRate: cached.rate,
            nbpRateDate: cached.effectiveDate,
          })
        } else {
          try {
            const fx = await fetchNbpRate(row.currency, selectedYear, row.month)
            withFx.push({
              ...row,
              nbpRate: fx.rate,
              nbpRateDate: fx.date,
            })
            await taxDataRepository.setCachedFxRate(
              user.uid,
              row.currency,
              selectedYear,
              row.month,
              fx.rate,
              fx.date
            )
          } catch {
            unresolvedRates.push(row.month)
            withFx.push({
              ...row,
              nbpRate: null,
              nbpRateDate: null,
            })
          }
        }
      }

      await taxDataRepository.saveManyMonths(user.uid, selectedYear, withFx)
      setPreviewCount(withFx.length)

      const invalidCount = mapped.preview.length - validRows.length
      const messages: string[] = [`Zaimportowano poprawne wiersze: ${withFx.length}.`]

      if (invalidCount > 0) {
        messages.push(`Pominieto bledne wiersze: ${invalidCount}.`) 
      }

      if (unresolvedRates.length > 0) {
        messages.push(`Brak kursu NBP dla miesiecy: ${Array.from(new Set(unresolvedRates)).join(', ')}.`)
      }

      setStatus(messages.join(' '))
      if (mapped.errors.length > 0) {
        setErrors(Array.from(new Set(mapped.errors)))
      }
    } catch (error) {
      setErrors([asMessage(error)])
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="glass-card csv-page">
      <div className="section-head">
        <h2>Import CSV</h2>
        <p className="muted">Wgraj CSV, sprawdz walidacje i zapisz poprawne miesiace.</p>
      </div>

      <label>
        Wgraj plik CSV
        <input type="file" accept=".csv,text/csv" onChange={onFilePicked} />
      </label>

      <label>
        Dane CSV (podglad / edycja)
        <textarea
          className="csv-input"
          value={csvText}
          onChange={(event) => setCsvText(event.target.value)}
          placeholder="month,gross,net,streams,listeners,currency"
        />
      </label>

      {filename ? <p className="muted">Plik: {filename}</p> : null}

      <div className="row-actions dark-row-actions">
        <button type="button" onClick={onParse} disabled={loading || !csvText.trim()}>
          Wczytaj naglowki
        </button>
        <button type="button" onClick={() => void onImport()} disabled={loading || !csvText.trim()}>
          Importuj poprawne wiersze
        </button>
      </div>

      <div className="row-actions import-mode-toggle">
        <button
          type="button"
          className={importMode === 'standard' ? '' : 'secondary'}
          onClick={() => setImportMode('standard')}
          disabled={loading}
          aria-pressed={importMode === 'standard'}
        >
          Standard CSV
        </button>
        <button
          type="button"
          className={importMode === 'spotifyForArtistsAuto' ? '' : 'secondary'}
          onClick={() => setImportMode('spotifyForArtistsAuto')}
          disabled={loading}
          aria-pressed={importMode === 'spotifyForArtistsAuto'}
        >
          Spotify for Artists (Auto)
        </button>
      </div>

      {headers.length > 0 && importMode === 'standard' ? (
        <div className="form-grid dark-form-card">
          <label>
            Kolumna miesiac
            <select
              value={columnMap.month}
              onChange={(event) => setColumnMap((prev) => ({ ...prev, month: event.target.value }))}
            >
              <option value="">Wybierz kolumne</option>
              {headers.map((header) => (
                <option key={header} value={header}>
                  {header}
                </option>
              ))}
            </select>
          </label>

          <label>
            Kolumna brutto
            <select
              value={columnMap.gross}
              onChange={(event) => setColumnMap((prev) => ({ ...prev, gross: event.target.value }))}
            >
              <option value="">Wybierz kolumne</option>
              {headers.map((header) => (
                <option key={header} value={header}>
                  {header}
                </option>
              ))}
            </select>
          </label>

          <label>
            Kolumna netto (opcjonalnie)
            <select
              value={columnMap.net}
              onChange={(event) => setColumnMap((prev) => ({ ...prev, net: event.target.value }))}
            >
              <option value="">Brak</option>
              {headers.map((header) => (
                <option key={header} value={header}>
                  {header}
                </option>
              ))}
            </select>
          </label>

          <label>
            Kolumna streamy (opcjonalnie)
            <select
              value={columnMap.streams}
              onChange={(event) => setColumnMap((prev) => ({ ...prev, streams: event.target.value }))}
            >
              <option value="">Brak</option>
              {headers.map((header) => (
                <option key={header} value={header}>
                  {header}
                </option>
              ))}
            </select>
          </label>

          <label>
            Kolumna sluchacze (opcjonalnie)
            <select
              value={columnMap.listeners}
              onChange={(event) => setColumnMap((prev) => ({ ...prev, listeners: event.target.value }))}
            >
              <option value="">Brak</option>
              {headers.map((header) => (
                <option key={header} value={header}>
                  {header}
                </option>
              ))}
            </select>
          </label>

          <label>
            Kolumna waluta
            <select
              value={columnMap.currency}
              onChange={(event) => setColumnMap((prev) => ({ ...prev, currency: event.target.value }))}
            >
              <option value="">Wybierz kolumne</option>
              {headers.map((header) => (
                <option key={header} value={header}>
                  {header}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      {headers.length > 0 && importMode === 'spotifyForArtistsAuto' ? (
        <div className="status-stack" role="status" aria-live="polite" aria-atomic="true">
          <p className="muted">
            Tryb Spotify for Artists (Auto): importuje miesieczne streamy i sluchaczy na podstawie kolumn
            date, streams, listeners.
          </p>
        </div>
      ) : null}

      <div className="status-stack" role="status" aria-live="polite" aria-atomic="true">
        {status ? <p className="status success">{status}</p> : null}
      </div>
      {previewCount > 0 ? <p>Ostatni import: {previewCount} rekordow.</p> : null}

      {previewRows.length > 0 ? (
        <div className="table-wrap premium-table-wrap dark-table-wrap">
          <h3>Podglad walidacji CSV</h3>
          <table className="preview-table premium-preview-table">
            <caption>Podglad walidacji CSV przed importem.</caption>
            <thead>
              <tr>
                <th>Wiersz</th>
                <th>Miesiac</th>
                <th>Brutto</th>
                <th>Netto</th>
                <th>Streamy</th>
                <th>Sluchacze</th>
                <th>Waluta</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {previewRows.map((row) => {
                const hasError = row.errors.length > 0
                return (
                  <tr key={row.rowNumber} className={hasError ? 'row-invalid' : 'row-valid'}>
                    <td>{row.rowNumber}</td>
                    <td>{row.month ?? '-'}</td>
                    <td>{row.gross ?? '-'}</td>
                    <td>{row.net ?? '-'}</td>
                    <td>{row.streams ?? '-'}</td>
                    <td>{row.listeners ?? '-'}</td>
                    <td>{row.currency || '-'}</td>
                    <td>{hasError ? row.errors.join(' | ') : 'OK'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      {errors.length > 0 ? (
        <div className="status error" role="alert" aria-live="assertive" aria-atomic="true">
          {errors.map((error) => (
            <p key={error}>{error}</p>
          ))}
        </div>
      ) : null}
    </section>
  )
}
