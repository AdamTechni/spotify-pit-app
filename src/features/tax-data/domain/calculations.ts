import type {
  MonthId,
  MonthRecord,
  MonthRecordInput,
  MonthStatus,
  YearSummary,
} from './types'

const EPSILON = 0.000001

function isDefinedNumber(value: number | null): value is number {
  return value !== null
}

export function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function monthToNumber(month: MonthId): number {
  const parsed = Number(month)
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 12) {
    return 1
  }
  return parsed
}

function numberToMonth(value: number): MonthId {
  return String(value).padStart(2, '0')
}

function toNonNegativeOrNull(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null
  }
  return value < 0 ? 0 : value
}

export function calculateMonthStatus(input: {
  gross: number | null
  currency: string
  nbpRate: number | null
  net: number | null
  streams: number | null
  listeners: number | null
}): MonthStatus {
  const hasGross = input.gross !== null
  const hasCurrency = input.currency.trim().length > 0
  const hasNet = input.net !== null && input.net >= 0
  const hasStreams = input.streams !== null
  const hasListeners = input.listeners !== null
  const needsRate = input.currency !== 'PLN'
  const hasRate = input.nbpRate !== null && input.nbpRate > EPSILON

  if (hasGross && hasCurrency && hasNet && hasStreams && hasListeners && (!needsRate || hasRate)) {
    return 'complete'
  }

  return 'partial'
}

export function toMonthRecord(input: MonthRecordInput): MonthRecord {
  const monthNumeric = monthToNumber(input.month)
  const month = numberToMonth(monthNumeric)
  const currency = input.currency.trim().toUpperCase() || 'PLN'

  const gross = toNonNegativeOrNull(input.gross)
  const net = toNonNegativeOrNull(input.net)
  const streams = toNonNegativeOrNull(input.streams)
  const listeners = toNonNegativeOrNull(input.listeners)
  const nbpRate = currency === 'PLN' ? 1 : (toNonNegativeOrNull(input.nbpRate) ?? null)

  const hasResolvedRate = currency === 'PLN' || (nbpRate !== null && nbpRate > EPSILON)
  const grossPln =
    gross !== null && hasResolvedRate
      ? round2(gross * (currency === 'PLN' ? 1 : (nbpRate ?? 0)))
      : null
  const netPln =
    net !== null && hasResolvedRate
      ? round2(net * (currency === 'PLN' ? 1 : (nbpRate ?? 0)))
      : null

  const commissionPercent =
    gross !== null && gross > EPSILON && net !== null
      ? round2((Math.max(gross - net, 0) / gross) * 100)
      : null

  const commissionPln =
    grossPln !== null && netPln !== null ? round2(Math.max(grossPln - netPln, 0)) : 0

  return {
    month,
    gross,
    currency,
    nbpRate,
    nbpRateDate: input.nbpRateDate ?? null,
    grossPln,
    net,
    netPln,
    streams,
    listeners,
    commissionPercent,
    commissionPln,
    status: calculateMonthStatus({
      gross,
      currency,
      nbpRate,
      net,
      streams,
      listeners,
    }),
    source: input.source ?? 'manual',
    notes: input.notes ?? null,
    updatedAt: new Date().toISOString(),
  }
}

export function buildYearSummary(year: number, months: MonthRecord[]): YearSummary {
  const grossPln = round2(
    months.reduce((sum, item) => sum + (item.grossPln ?? 0), 0)
  )
  const netPln = round2(
    months.reduce((sum, item) => sum + (item.netPln ?? 0), 0)
  )
  const commissionPln = round2(months.reduce((sum, item) => sum + item.commissionPln, 0))

  const streamValues = months.map((item) => item.streams).filter(isDefinedNumber)
  const listenerValues = months.map((item) => item.listeners).filter(isDefinedNumber)
  const totalStreams = streamValues.reduce((sum, item) => sum + item, 0)
  const totalListeners = listenerValues.reduce((sum, item) => sum + item, 0)

  const completeMonths = months.filter((item) => item.status === 'complete').length
  const partialMonths = months.filter((item) => item.status === 'partial').length
  const missingMonths = 12 - months.length

  return {
    year,
    grossPln,
    netPln,
    commissionPln,
    averageMonthlyGrossPln: round2(grossPln / 12),
    averageMonthlyNetPln: round2(netPln / 12),
    totalStreams,
    totalListeners,
    averageMonthlyStreams:
      streamValues.length === 0 ? 0 : round2(totalStreams / streamValues.length),
    averageMonthlyListeners:
      listenerValues.length === 0 ? 0 : round2(totalListeners / listenerValues.length),
    completeMonths,
    partialMonths,
    missingMonths,
  }
}

export function monthLabel(month: MonthId): string {
  const index = monthToNumber(month) - 1
  const labels = [
    'Styczen',
    'Luty',
    'Marzec',
    'Kwiecien',
    'Maj',
    'Czerwiec',
    'Lipiec',
    'Sierpien',
    'Wrzesien',
    'Pazdziernik',
    'Listopad',
    'Grudzien',
  ]

  return labels[index] ?? `Miesiac ${month}`
}

export function toMonthId(value: number): MonthId {
  return numberToMonth(value)
}
