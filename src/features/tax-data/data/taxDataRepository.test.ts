import { beforeEach, describe, expect, it, vi } from 'vitest'

const firestoreMocks = vi.hoisted(() => ({
  setDocMock: vi.fn(async () => {}),
  getDocMock: vi.fn(async () => ({ exists: () => false, data: () => ({}) })),
  docPathCalls: [] as string[][],
}))

vi.mock('../../../lib/firebase', () => ({
  db: { __mock: 'firestore' },
  firebaseConfigError: null,
}))

vi.mock('firebase/firestore', () => ({
  doc: (_db: unknown, ...segments: string[]) => {
    firestoreMocks.docPathCalls.push(segments)
    return { path: segments.join('/') }
  },
  collection: vi.fn(),
  getDocs: vi.fn(async () => ({ docs: [] })),
  getDoc: firestoreMocks.getDocMock,
  setDoc: firestoreMocks.setDocMock,
  deleteDoc: vi.fn(),
  writeBatch: vi.fn(() => ({
    set: vi.fn(),
    commit: vi.fn(async () => {}),
  })),
}))

import { TaxDataRepository } from './taxDataRepository'

describe('TaxDataRepository profile/settings paths', () => {
  beforeEach(() => {
    firestoreMocks.docPathCalls.length = 0
    vi.clearAllMocks()
  })

  it('saves profile to users/{uid}/profile/main', async () => {
    const repository = new TaxDataRepository({ __mock: 'firestore' } as never)

    await repository.saveProfile('uid-1', {
      firstName: 'Jan',
      lastName: 'Kowalski',
      peselOrNip: '12345678901',
      addressLine1: 'Test 1',
      postalCode: '00-001',
      city: 'Warszawa',
      country: 'Polska',
      email: 'jan@example.com',
      updatedAt: new Date(0).toISOString(),
    })

    expect(firestoreMocks.docPathCalls).toContainEqual(['users', 'uid-1', 'profile', 'main'])
  })

  it('saves settings to users/{uid}/settings/main', async () => {
    const repository = new TaxDataRepository({ __mock: 'firestore' } as never)

    await repository.saveSettings('uid-2', {
      defaultCurrencyByYear: { '2026': 'PLN' },
    })

    expect(firestoreMocks.docPathCalls).toContainEqual(['users', 'uid-2', 'settings', 'main'])
  })
})
