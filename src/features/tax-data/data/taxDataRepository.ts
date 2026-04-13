import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { db as defaultDb, firebaseConfigError } from '../../../lib/firebase'
import { buildYearSummary, toMonthRecord } from '../domain/calculations'
import type {
  MonthId,
  MonthRecord,
  MonthRecordInput,
  UserProfile,
  UserSettings,
} from '../domain/types'

function assertDb(db: Firestore | null): Firestore {
  if (!db) {
    throw new Error(firebaseConfigError ?? 'Brak konfiguracji Firebase.')
  }
  return db
}

function toSafeNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function toSafeString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function toSafeMonth(value: unknown): MonthId | null {
  if (typeof value !== 'string' || !/^(0[1-9]|1[0-2])$/.test(value)) {
    return null
  }
  return value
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

const emptySettings: UserSettings = {
  defaultCurrencyByYear: {},
}

type YearTotalsCache = {
  grossPlnTotal: number
  netPlnTotal: number
  streamsAvg: number
  listenersAvg: number
  completeMonths: number
}

export type TaxYearDocument = {
  year: number
  defaultCurrency?: string
  totals?: YearTotalsCache
  updatedAt: string
}

export type FxRateCacheEntry = {
  currency: string
  monthKey: string
  rate: number
  effectiveDate: string
  updatedAt: string
}

export class TaxDataRepository {
  private readonly firestore: Firestore | null

  constructor(firestore: Firestore | null = defaultDb) {
    this.firestore = firestore
  }

  private yearRef(uid: string, year: number) {
    const db = assertDb(this.firestore)
    return doc(db, 'users', uid, 'taxYears', String(year))
  }

  private monthRef(uid: string, year: number, month: MonthId) {
    const db = assertDb(this.firestore)
    return doc(db, 'users', uid, 'taxYears', String(year), 'months', month)
  }

  private fxRateRef(uid: string, monthKey: string, currency: string) {
    const db = assertDb(this.firestore)
    return doc(db, 'users', uid, 'fxRates', `${monthKey}_${currency}`)
  }

  private profileMainRef(uid: string) {
    const db = assertDb(this.firestore)
    return doc(db, 'users', uid, 'profile', 'main')
  }

  private profileSettingsRef(uid: string) {
    const db = assertDb(this.firestore)
    return doc(db, 'users', uid, 'settings', 'main')
  }

  private normalizeMonthInput(input: MonthRecordInput, fallback?: Partial<MonthRecord>): MonthRecordInput {
    return {
      month: input.month,
      gross: input.gross !== undefined ? input.gross : (fallback?.gross ?? null),
      net: input.net !== undefined ? input.net : (fallback?.net ?? null),
      streams: input.streams !== undefined ? input.streams : (fallback?.streams ?? null),
      listeners: input.listeners !== undefined ? input.listeners : (fallback?.listeners ?? null),
      currency:
        toSafeString(input.currency, '').trim().toUpperCase() ||
        toSafeString(fallback?.currency, 'PLN').trim().toUpperCase(),
      nbpRate: input.nbpRate !== undefined ? input.nbpRate : (fallback?.nbpRate ?? null),
      nbpRateDate:
        input.nbpRateDate !== undefined
          ? input.nbpRateDate
          : (toSafeString(fallback?.nbpRateDate, '') || null),
      source: input.source ?? fallback?.source ?? 'manual',
      notes: input.notes !== undefined ? input.notes : (toSafeString(fallback?.notes, '') || null),
    }
  }

  private async syncYearTotals(uid: string, year: number): Promise<void> {
    const months = await this.getMonths(uid, year)
    const summary = buildYearSummary(year, months)

    await setDoc(
      this.yearRef(uid, year),
      {
        year,
        totals: {
          grossPlnTotal: summary.grossPln,
          netPlnTotal: summary.netPln,
          streamsAvg: summary.averageMonthlyStreams,
          listenersAvg: summary.averageMonthlyListeners,
          completeMonths: summary.completeMonths,
        },
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    )
  }

  async getMonths(uid: string, year: number): Promise<MonthRecord[]> {
    const db = assertDb(this.firestore)
    const monthsRef = collection(db, 'users', uid, 'taxYears', String(year), 'months')
    const snapshot = await getDocs(monthsRef)

    return snapshot.docs
      .map((item) => {
        const raw = item.data() as Partial<MonthRecord>
        const month = toSafeMonth(raw.month) ?? toSafeMonth(item.id)
        if (!month) {
          return null
        }

        return toMonthRecord({
          month,
          gross: toSafeNumber(raw.gross),
          net: toSafeNumber(raw.net),
          streams: toSafeNumber(raw.streams),
          listeners: toSafeNumber(raw.listeners),
          currency: toSafeString(raw.currency, 'PLN').toUpperCase(),
          nbpRate: toSafeNumber(raw.nbpRate),
          nbpRateDate: toSafeString(raw.nbpRateDate, '') || null,
          source: raw.source === 'csv' ? 'csv' : 'manual',
          notes: toSafeString(raw.notes, '') || null,
        })
      })
      .filter((item): item is MonthRecord => item !== null)
      .sort((a, b) => a.month.localeCompare(b.month))
  }

  async saveMonth(uid: string, year: number, input: MonthRecordInput): Promise<MonthRecord> {
    const ref = this.monthRef(uid, year, input.month)
    const existingSnapshot = await getDoc(ref)
    const existing = existingSnapshot.exists() ? (existingSnapshot.data() as Partial<MonthRecord>) : undefined

    const normalized = toMonthRecord(this.normalizeMonthInput(input, existing))
    await setDoc(ref, normalized, { merge: true })
    await this.syncYearTotals(uid, year)
    return normalized
  }

  async saveManyMonths(uid: string, year: number, rows: MonthRecordInput[]): Promise<void> {
    const db = assertDb(this.firestore)
    const batch = writeBatch(db)

    for (const row of rows) {
      const ref = this.monthRef(uid, year, row.month)
      const existingSnapshot = await getDoc(ref)
      const existing = existingSnapshot.exists() ? (existingSnapshot.data() as Partial<MonthRecord>) : undefined
      const normalized = toMonthRecord(this.normalizeMonthInput(row, existing))
      batch.set(ref, normalized, { merge: true })
    }

    await batch.commit()
    await this.syncYearTotals(uid, year)
  }

  async clearMonth(uid: string, year: number, month: MonthId): Promise<void> {
    await deleteDoc(this.monthRef(uid, year, month))
    await this.syncYearTotals(uid, year)
  }

  async getTaxYearMeta(uid: string, year: number): Promise<TaxYearDocument> {
    const snapshot = await getDoc(this.yearRef(uid, year))
    if (!snapshot.exists()) {
      return {
        year,
        defaultCurrency: 'PLN',
        updatedAt: new Date(0).toISOString(),
      }
    }

    const data = snapshot.data() as Partial<TaxYearDocument>
    return {
      year,
      defaultCurrency: toSafeString(data.defaultCurrency, 'PLN').toUpperCase(),
      totals: data.totals,
      updatedAt: toSafeString(data.updatedAt, new Date(0).toISOString()),
    }
  }

  async setDefaultCurrencyForYear(uid: string, year: number, currency: string): Promise<void> {
    await setDoc(
      this.yearRef(uid, year),
      {
        year,
        defaultCurrency: currency.trim().toUpperCase(),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    )
  }

  async getCachedFxRate(uid: string, currency: string, year: number, month: MonthId): Promise<FxRateCacheEntry | null> {
    const normalizedCurrency = currency.trim().toUpperCase()
    const monthKey = `${year}-${month}`
    const snapshot = await getDoc(this.fxRateRef(uid, monthKey, normalizedCurrency))

    if (!snapshot.exists()) {
      return null
    }

    const data = snapshot.data() as Partial<FxRateCacheEntry>
    const rate = toSafeNumber(data.rate)
    if (rate === null || rate <= 0) {
      return null
    }

    return {
      currency: normalizedCurrency,
      monthKey,
      rate,
      effectiveDate: toSafeString(data.effectiveDate, ''),
      updatedAt: toSafeString(data.updatedAt, new Date(0).toISOString()),
    }
  }

  async setCachedFxRate(
    uid: string,
    currency: string,
    year: number,
    month: MonthId,
    rate: number,
    effectiveDate: string
  ): Promise<void> {
    const normalizedCurrency = currency.trim().toUpperCase()
    const monthKey = `${year}-${month}`

    await setDoc(
      this.fxRateRef(uid, monthKey, normalizedCurrency),
      {
        currency: normalizedCurrency,
        monthKey,
        rate,
        effectiveDate,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    )
  }

  async getProfile(uid: string): Promise<UserProfile> {
    const snapshot = await getDoc(this.profileMainRef(uid))
    if (!snapshot.exists()) {
      return emptyProfile
    }

    return {
      ...emptyProfile,
      ...(snapshot.data() as Partial<UserProfile>),
    }
  }

  async saveProfile(uid: string, profile: UserProfile): Promise<void> {
    await setDoc(
      this.profileMainRef(uid),
      {
        ...profile,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    )
  }

  async getSettings(uid: string): Promise<UserSettings> {
    const directSnapshot = await getDoc(this.profileSettingsRef(uid))
    if (!directSnapshot.exists()) {
      return emptySettings
    }

    return {
      ...emptySettings,
      ...(directSnapshot.data() as Partial<UserSettings>),
    }
  }

  async saveSettings(uid: string, settings: UserSettings): Promise<void> {
    await setDoc(this.profileSettingsRef(uid), settings, { merge: true })
  }
}

export const taxDataRepository = new TaxDataRepository()
