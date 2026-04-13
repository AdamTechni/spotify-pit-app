import { describe, expect, it } from 'vitest'
import {
  detectSpotifyForArtistsHeaders,
  mapCsvRows,
  mapSpotifyForArtistsRows,
  suggestColumnMap,
} from './csvImport'

describe('mapCsvRows', () => {
  it('mapuje angielskie miesiace oraz streamy i sluchaczy', () => {
    const result = mapCsvRows(
      [
        {
          month: 'January',
          gross: '1000',
          net: '700',
          streams: '15000',
          listeners: '2300',
          currency: 'USD',
        },
      ],
      {
        month: 'month',
        gross: 'gross',
        net: 'net',
        streams: 'streams',
        listeners: 'listeners',
        currency: 'currency',
      },
    )

    expect(result.errors).toEqual([])
    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      month: '01',
      streams: 15000,
      listeners: 2300,
      currency: 'USD',
    })
  })

  it('zwraca czytelny blad dla nieobslugiwanej waluty', () => {
    const result = mapCsvRows(
      [
        {
          month: 'Styczen',
          gross: '100',
          currency: 'AUD',
        },
      ],
      {
        month: 'month',
        gross: 'gross',
        currency: 'currency',
      },
    )

    expect(result.rows).toHaveLength(0)
    expect(result.errors[0]).toContain("nieobslugiwana waluta 'AUD'")
    expect(result.preview[0].errors[0]).toContain("nieobslugiwana waluta 'AUD'")
  })

  it('zwraca blad z numerem wiersza i wartoscia', () => {
    const result = mapCsvRows(
      [
        {
          month: '13',
          gross: '-2',
          net: 'tekst',
          currency: 'PLN',
        },
      ],
      {
        month: 'month',
        gross: 'gross',
        net: 'net',
        currency: 'currency',
      },
    )

    expect(result.rows).toHaveLength(0)
    expect(result.errors[0]).toContain('Wiersz 2')
    expect(result.preview[0].errors.length).toBeGreaterThan(0)
  })

  it('zachowuje poprawne rekordy mimo blednych wierszy', () => {
    const result = mapCsvRows(
      [
        { month: '1', gross: '100', currency: 'PLN' },
        { month: '13', gross: '200', currency: 'PLN' },
      ],
      {
        month: 'month',
        gross: 'gross',
        currency: 'currency',
      },
    )

    expect(result.rows).toHaveLength(1)
    expect(result.rows[0].month).toBe('01')
    expect(result.errors.length).toBeGreaterThan(0)
  })

  it('nie nadpisuje opcjonalnych pol gdy kolumny nie sa zmapowane', () => {
    const result = mapCsvRows(
      [
        {
          month: '2',
          gross: '250',
          currency: 'EUR',
        },
      ],
      {
        month: 'month',
        gross: 'gross',
        currency: 'currency',
      },
    )

    expect(result.errors).toEqual([])
    expect(result.rows[0].net).toBeUndefined()
    expect(result.rows[0].streams).toBeUndefined()
    expect(result.rows[0].listeners).toBeUndefined()
  })
})

describe('suggestColumnMap', () => {
  it('wykrywa aliasy naglowkow niezaleznie od diakrytykow', () => {
    const mapping = suggestColumnMap([
      'Miesiąc',
      'Brutto',
      'Netto',
      'Odtworzenia',
      'Słuchacze',
      'Waluta',
    ])

    expect(mapping.month).toBe('Miesiąc')
    expect(mapping.gross).toBe('Brutto')
    expect(mapping.net).toBe('Netto')
    expect(mapping.streams).toBe('Odtworzenia')
    expect(mapping.listeners).toBe('Słuchacze')
    expect(mapping.currency).toBe('Waluta')
  })
})

describe('spotify for artists csv', () => {
  it('wykrywa naglowki Spotify for Artists', () => {
    const headers = [
      'date',
      'listeners',
      'monthly listeners',
      'monthly active listeners',
      'super listeners',
      'streams',
      'playlist adds',
      'saves',
      'followers',
    ]

    expect(detectSpotifyForArtistsHeaders(headers)).toBe(true)
  })

  it('agreguje streamy i listeners per miesiac', () => {
    const result = mapSpotifyForArtistsRows([
      { date: '2026-01-01', streams: '100', listeners: '1000' },
      { date: '2026-01-02', streams: '250', listeners: '1200' },
      { date: '2026-02-01', streams: '300', listeners: '900' },
    ])

    expect(result.rows).toHaveLength(2)
    expect(result.rows[0]).toMatchObject({
      month: '01',
      streams: 350,
      listeners: 1200,
    })
    expect(result.rows[1]).toMatchObject({
      month: '02',
      streams: 300,
      listeners: 900,
    })
  })

  it('pozwala na import czesciowy przy blednych wierszach S4A', () => {
    const result = mapSpotifyForArtistsRows([
      { date: '2026-01-01', streams: '100', listeners: '1000' },
      { date: 'wrong-date', streams: 'xx', listeners: 'yy' },
    ])

    expect(result.rows).toHaveLength(1)
    expect(result.errors.length).toBeGreaterThan(0)
    expect(result.preview.some((row) => row.errors.length > 0)).toBe(true)
  })

  it('odrzuca mieszane lata, gdy selectedYear nie jest podany', () => {
    const result = mapSpotifyForArtistsRows([
      { date: '2026-01-01', streams: '100', listeners: '1000' },
      { date: '2025-01-02', streams: '250', listeners: '1200' },
    ])

    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      month: '01',
      streams: 100,
      listeners: 1000,
    })
    expect(result.errors.some((error) => error.includes('nieoczekiwany rok'))).toBe(true)
  })

  it('odrzuca wiersze spoza selectedYear', () => {
    const result = mapSpotifyForArtistsRows(
      [
        { date: '2026-01-01', streams: '100', listeners: '1000' },
        { date: '2025-01-02', streams: '250', listeners: '1200' },
      ],
      2025,
    )

    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({
      month: '01',
      streams: 250,
      listeners: 1200,
    })
    expect(result.errors.some((error) => error.includes("nieoczekiwany rok '2026'"))).toBe(true)
  })

  it('odrzuca locale-dependent format daty', () => {
    const result = mapSpotifyForArtistsRows([
      { date: '01/02/2026', streams: '100', listeners: '1000' },
    ])

    expect(result.rows).toHaveLength(0)
    expect(result.errors[0]).toContain("niepoprawna data '01/02/2026'")
  })
})
