export type CurrencyCode = string

export type MonthStatus = 'partial' | 'complete'

export type MonthId = string

export type MonthRecordInput = {
  month: MonthId
  gross: number | null
  currency: CurrencyCode
  nbpRate?: number | null
  nbpRateDate?: string | null
  net?: number | null
  streams?: number | null
  listeners?: number | null
  source?: 'manual' | 'csv'
  notes?: string | null
}

export type MonthRecord = {
  month: MonthId
  gross: number | null
  currency: CurrencyCode
  nbpRate: number | null
  nbpRateDate: string | null
  grossPln: number | null
  net: number | null
  netPln: number | null
  streams: number | null
  listeners: number | null
  commissionPercent: number | null
  commissionPln: number
  status: MonthStatus
  source: 'manual' | 'csv'
  notes: string | null
  updatedAt: string
}

export type YearSummary = {
  year: number
  grossPln: number
  netPln: number
  commissionPln: number
  averageMonthlyGrossPln: number
  averageMonthlyNetPln: number
  totalStreams: number
  totalListeners: number
  averageMonthlyStreams: number
  averageMonthlyListeners: number
  completeMonths: number
  partialMonths: number
  missingMonths: number
}

export type UserProfile = {
  firstName: string
  lastName: string
  peselOrNip: string
  addressLine1: string
  postalCode: string
  city: string
  country: string
  email: string
  updatedAt: string
}

export type UserSettings = {
  defaultCurrencyByYear: Record<string, string>
}
