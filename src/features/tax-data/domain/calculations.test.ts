import { describe, expect, it } from 'vitest'
import { buildYearSummary, calculateMonthStatus, toMonthRecord, toMonthId } from './calculations'

describe('calculateMonthStatus', () => {
  it('zwraca complete dla PLN z kompletem danych', () => {
    expect(
      calculateMonthStatus({
        gross: 100,
        currency: 'PLN',
        nbpRate: 1,
        net: 70,
        streams: 1000,
        listeners: 500,
      })
    ).toBe('complete')
  })

  it('zwraca partial dla waluty obcej bez kursu', () => {
    expect(
      calculateMonthStatus({
        gross: 100,
        currency: 'USD',
        nbpRate: null,
        net: 70,
        streams: 1000,
        listeners: 500,
      })
    ).toBe('partial')
  })
})

describe('toMonthRecord', () => {
  it('normalizuje miesiac i liczy prowizje automatycznie', () => {
    const result = toMonthRecord({
      month: toMonthId(1),
      gross: 100,
      net: 70,
      currency: 'USD',
      nbpRate: 4,
      nbpRateDate: '2026-01-30',
      streams: 1000,
      listeners: 400,
      source: 'manual',
    })

    expect(result.month).toBe('01')
    expect(result.grossPln).toBe(400)
    expect(result.netPln).toBe(280)
    expect(result.commissionPercent).toBe(30)
    expect(result.status).toBe('complete')
  })

  it('dla nieuzupelnionego netto zostawia partial i commissionPercent null', () => {
    const result = toMonthRecord({
      month: '02',
      gross: 100,
      net: null,
      currency: 'PLN',
      streams: 100,
      listeners: 50,
      source: 'manual',
    })

    expect(result.commissionPercent).toBeNull()
    expect(result.status).toBe('partial')
  })

  it('dla waluty obcej bez kursu nie wylicza PLN i zostawia partial', () => {
    const result = toMonthRecord({
      month: '03',
      gross: 100,
      net: 80,
      currency: 'USD',
      nbpRate: null,
      streams: 10,
      listeners: 5,
      source: 'csv',
    })

    expect(result.grossPln).toBeNull()
    expect(result.netPln).toBeNull()
    expect(result.status).toBe('partial')
  })
})

describe('buildYearSummary', () => {
  it('agreguje miesiace i srednie streamow/sluchaczy', () => {
    const january = toMonthRecord({
      month: '01',
      gross: 100,
      net: 70,
      currency: 'PLN',
      nbpRate: 1,
      streams: 1000,
      listeners: 500,
      source: 'manual',
    })
    const february = toMonthRecord({
      month: '02',
      gross: 50,
      net: null,
      currency: 'PLN',
      nbpRate: 1,
      streams: null,
      listeners: 200,
      source: 'manual',
    })

    const summary = buildYearSummary(2026, [january, february])

    expect(summary.grossPln).toBe(150)
    expect(summary.completeMonths).toBe(1)
    expect(summary.partialMonths).toBe(1)
    expect(summary.missingMonths).toBe(10)
    expect(summary.averageMonthlyStreams).toBe(1000)
    expect(summary.averageMonthlyListeners).toBe(350)
  })
})
