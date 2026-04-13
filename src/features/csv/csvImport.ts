import Papa from 'papaparse'
import { toMonthId } from '../tax-data/domain/calculations'
import type { MonthRecordInput } from '../tax-data/domain/types'

export type CsvImportMap = {
  month: string
  gross: string
  net?: string
  streams?: string
  listeners?: string
  currency: string
}

export type CsvPreviewRow = {
  rowNumber: number
  month: string | null
  gross: number | null
  net: number | null
  streams: number | null
  listeners: number | null
  currency: string
  errors: string[]
  payload: MonthRecordInput | null
}

export type CsvImportResult = {
  rows: MonthRecordInput[]
  errors: string[]
  preview: CsvPreviewRow[]
}

export type SpotifyForArtistsPreviewRow = {
  rowNumber: number
  date: string
  month: string | null
  streams: number | null
  listeners: number | null
  errors: string[]
  payload: MonthRecordInput | null
}

export type SpotifyForArtistsImportResult = {
  rows: MonthRecordInput[]
  errors: string[]
  preview: SpotifyForArtistsPreviewRow[]
}

const SUPPORTED_CURRENCIES = new Set([
  'PLN',
  'USD',
  'EUR',
  'GBP',
  'CHF',
  'NOK',
  'SEK',
  'DKK',
  'CZK',
])

const HEADER_ALIASES = {
  month: ['month', 'miesiac', 'miesiacnr', 'period'],
  gross: ['gross', 'brutto', 'grossamount', 'przychodbrutto'],
  net: ['net', 'netto', 'netamount', 'przychodnetto'],
  streams: ['streams', 'stream', 'odtworzenia', 'wyswietlenia', 'plays'],
  listeners: ['listeners', 'listener', 'sluchacze', 'uniquelisteners'],
  currency: ['currency', 'waluta', 'ccy'],
} as const

type CsvRow = Record<string, string>

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
}

function getFieldValue(row: CsvRow, key: string | undefined): string {
  if (!key) {
    return ''
  }
  return String(row[key] ?? '').trim()
}

function asNumber(value: string): number {
  return Number(value.replace(',', '.').trim())
}

function parseMonth(value: string): string | null {
  const trimmed = value.trim().toLowerCase()
  const named: Record<string, number> = {
    january: 1,
    february: 2,
    march: 3,
    april: 4,
    may: 5,
    june: 6,
    july: 7,
    august: 8,
    september: 9,
    october: 10,
    november: 11,
    december: 12,
    styczen: 1,
    styczeń: 1,
    luty: 2,
    marzec: 3,
    kwiecien: 4,
    kwiecień: 4,
    maj: 5,
    czerwiec: 6,
    lipiec: 7,
    sierpien: 8,
    sierpień: 8,
    wrzesien: 9,
    wrzesień: 9,
    pazdziernik: 10,
    październik: 10,
    listopad: 11,
    grudzien: 12,
    grudzień: 12,
  }

  if (named[trimmed]) {
    return toMonthId(named[trimmed])
  }

  const numeric = Number(trimmed)
  if (Number.isInteger(numeric) && numeric >= 1 && numeric <= 12) {
    return toMonthId(numeric)
  }

  return null
}

export function suggestColumnMap(headers: string[]): CsvImportMap {
  const normalizedHeaders = headers.map((header) => ({
    original: header,
    normalized: normalizeText(header),
  }))

  function findHeader(aliases: readonly string[]): string {
    const aliasSet = new Set(aliases.map(normalizeText))
    const match = normalizedHeaders.find((header) => aliasSet.has(header.normalized))
    return match?.original ?? ''
  }

  return {
    month: findHeader(HEADER_ALIASES.month),
    gross: findHeader(HEADER_ALIASES.gross),
    net: findHeader(HEADER_ALIASES.net),
    streams: findHeader(HEADER_ALIASES.streams),
    listeners: findHeader(HEADER_ALIASES.listeners),
    currency: findHeader(HEADER_ALIASES.currency),
  }
}

export function parseCsvText(text: string): { headers: string[]; rows: CsvRow[] } {
  const parsed = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (header: string) => header.trim(),
  })

  return {
    headers: Array.isArray(parsed.meta?.fields) ? parsed.meta.fields : [],
    rows: Array.isArray(parsed.data) ? (parsed.data as CsvRow[]) : [],
  }
}

export function mapCsvRows(rows: CsvRow[], map: CsvImportMap): CsvImportResult {
  const normalizedByMonth = new Map<string, MonthRecordInput>()
  const errors: string[] = []
  const preview: CsvPreviewRow[] = []

  rows.forEach((row, index) => {
    const line = index + 2
    const month = parseMonth(getFieldValue(row, map.month))
    const grossRaw = getFieldValue(row, map.gross)
    const gross = asNumber(grossRaw)
    const netRaw = getFieldValue(row, map.net)
    const streamsRaw = getFieldValue(row, map.streams)
    const listenersRaw = getFieldValue(row, map.listeners)
    const currency = getFieldValue(row, map.currency).toUpperCase()

    let net: number | null = null
    let streams: number | null = null
    let listeners: number | null = null
    const rowErrors: string[] = []

    if (!month) {
      rowErrors.push(`Wiersz ${line}: niepoprawny miesiac.`)
    }

    if (!Number.isFinite(gross) || gross < 0) {
      rowErrors.push(`Wiersz ${line}: niepoprawna kwota brutto.`)
    }

    if (!currency) {
      rowErrors.push(`Wiersz ${line}: brak waluty.`)
    } else if (!SUPPORTED_CURRENCIES.has(currency)) {
      rowErrors.push(`Wiersz ${line}: nieobslugiwana waluta '${currency}'.`)
    }

    if (map.net && netRaw !== '') {
      const parsedNet = asNumber(netRaw)
      if (!Number.isFinite(parsedNet) || parsedNet < 0) {
        rowErrors.push(`Wiersz ${line}: niepoprawna kwota netto '${netRaw}'.`)
      } else {
        net = parsedNet
      }
    }

    if (map.streams && streamsRaw !== '') {
      const parsedStreams = asNumber(streamsRaw)
      if (!Number.isFinite(parsedStreams) || parsedStreams < 0) {
        rowErrors.push(`Wiersz ${line}: niepoprawna liczba streamow '${streamsRaw}'.`)
      } else {
        streams = parsedStreams
      }
    }

    if (map.listeners && listenersRaw !== '') {
      const parsedListeners = asNumber(listenersRaw)
      if (!Number.isFinite(parsedListeners) || parsedListeners < 0) {
        rowErrors.push(`Wiersz ${line}: niepoprawna liczba sluchaczy '${listenersRaw}'.`)
      } else {
        listeners = parsedListeners
      }
    }

    if (net !== null && Number.isFinite(gross) && net > gross) {
      rowErrors.push(`Wiersz ${line}: niepoprawna kwota netto '${netRaw}'.`)
    }

    const payload: MonthRecordInput | null =
      rowErrors.length === 0 && month !== null && Number.isFinite(gross)
        ? {
            month,
            gross,
            net: map.net ? net : undefined,
            streams: map.streams ? streams : undefined,
            listeners: map.listeners ? listeners : undefined,
            currency,
            source: 'csv',
            notes: 'Import CSV',
          }
        : null

    preview.push({
      rowNumber: line,
      month,
      gross: Number.isFinite(gross) ? gross : null,
      net,
      streams,
      listeners,
      currency,
      errors: rowErrors,
      payload,
    })

    if (!payload) {
      errors.push(...rowErrors)
      return
    }

    normalizedByMonth.set(payload.month, payload)
  })

  return {
    rows: Array.from(normalizedByMonth.values()).sort((a, b) => a.month.localeCompare(b.month)),
    errors,
    preview,
  }
}

export function detectSpotifyForArtistsHeaders(headers: string[]): boolean {
  const normalized = new Set(headers.map((header) => normalizeText(header)))
  return (
    normalized.has(normalizeText('date')) &&
    normalized.has(normalizeText('streams')) &&
    normalized.has(normalizeText('listeners'))
  )
}

function getSpotifyFieldValue(row: CsvRow, fieldName: string): string {
  const exact = row[fieldName]
  if (typeof exact === 'string') {
    return exact.trim()
  }

  const normalizedField = normalizeText(fieldName)
  const foundKey = Object.keys(row).find((key) => normalizeText(key) === normalizedField)
  if (!foundKey) {
    return ''
  }
  return String(row[foundKey] ?? '').trim()
}

function parseSpotifyDateToMonth(value: string): { year: number; month: string; timestamp: number } | null {
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }

  const isoDateMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (isoDateMatch) {
    const year = Number(isoDateMatch[1])
    const month = Number(isoDateMatch[2])
    const day = Number(isoDateMatch[3])
    const utcDate = new Date(Date.UTC(year, month - 1, day))
    const isValid =
      utcDate.getUTCFullYear() === year &&
      utcDate.getUTCMonth() === month - 1 &&
      utcDate.getUTCDate() === day

    if (!isValid) {
      return null
    }

    return {
      year,
      month: toMonthId(month),
      timestamp: utcDate.getTime(),
    }
  }

  return null
}

export function mapSpotifyForArtistsRows(
  rows: CsvRow[],
  selectedYear?: number,
): SpotifyForArtistsImportResult {
  const byMonth = new Map<string, { streams: number; listeners: number; latestTimestamp: number }>()
  const errors: string[] = []
  const preview: SpotifyForArtistsPreviewRow[] = []
  let datasetYear: number | null = typeof selectedYear === 'number' && Number.isInteger(selectedYear) ? selectedYear : null

  rows.forEach((row, index) => {
    const line = index + 2
    const dateRaw = getSpotifyFieldValue(row, 'date')
    const streamsRaw = getSpotifyFieldValue(row, 'streams')
    const listenersRaw = getSpotifyFieldValue(row, 'listeners')

    const parsedDate = parseSpotifyDateToMonth(dateRaw)
    const parsedStreams = asNumber(streamsRaw)
    const parsedListeners = asNumber(listenersRaw)

    const rowErrors: string[] = []

    if (!parsedDate) {
      rowErrors.push(`Wiersz ${line}: niepoprawna data '${dateRaw}'.`)
    } else if (datasetYear === null) {
      datasetYear = parsedDate.year
    } else if (parsedDate.year !== datasetYear) {
      rowErrors.push(`Wiersz ${line}: nieoczekiwany rok '${parsedDate.year}'.`)
    }

    if (streamsRaw === '' || !Number.isFinite(parsedStreams) || parsedStreams < 0) {
      rowErrors.push(`Wiersz ${line}: niepoprawna liczba streamow '${streamsRaw}'.`)
    }

    if (listenersRaw === '' || !Number.isFinite(parsedListeners) || parsedListeners < 0) {
      rowErrors.push(`Wiersz ${line}: niepoprawna liczba sluchaczy '${listenersRaw}'.`)
    }

    const payload: MonthRecordInput | null =
      rowErrors.length === 0 && parsedDate
        ? {
            month: parsedDate.month,
            gross: 0,
            net: null,
            streams: parsedStreams,
            listeners: parsedListeners,
            currency: 'PLN',
            source: 'csv',
            notes: 'Spotify for Artists import',
          }
        : null

    preview.push({
      rowNumber: line,
      date: dateRaw,
      month: parsedDate?.month ?? null,
      streams: Number.isFinite(parsedStreams) ? parsedStreams : null,
      listeners: Number.isFinite(parsedListeners) ? parsedListeners : null,
      errors: rowErrors,
      payload,
    })

    if (!parsedDate || rowErrors.length > 0) {
      errors.push(...rowErrors)
      return
    }

    const current = byMonth.get(parsedDate.month)
    if (!current) {
      byMonth.set(parsedDate.month, {
        streams: parsedStreams,
        listeners: parsedListeners,
        latestTimestamp: parsedDate.timestamp,
      })
      return
    }

    current.streams += parsedStreams
    if (parsedDate.timestamp >= current.latestTimestamp) {
      current.listeners = parsedListeners
      current.latestTimestamp = parsedDate.timestamp
    }
  })

  const mappedRows: MonthRecordInput[] = Array.from(byMonth.entries())
    .sort(([monthA], [monthB]) => monthA.localeCompare(monthB))
    .map(([month, values]) => ({
      month,
      gross: 0,
      net: null,
      streams: values.streams,
      listeners: values.listeners,
      currency: 'PLN',
      source: 'csv',
      notes: 'Spotify for Artists import',
    }))

  return {
    rows: mappedRows,
    errors,
    preview,
  }
}
