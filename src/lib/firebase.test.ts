import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const firebaseMocks = vi.hoisted(() => ({
  initializeApp: vi.fn(() => ({ name: '[DEFAULT]' })),
  getAuth: vi.fn(() => ({ service: 'auth' })),
  getFirestore: vi.fn(() => ({ service: 'firestore' })),
  getAnalytics: vi.fn(() => ({ service: 'analytics' })),
}))

vi.mock('firebase/app', () => ({
  initializeApp: firebaseMocks.initializeApp,
}))

vi.mock('firebase/auth', () => ({
  getAuth: firebaseMocks.getAuth,
}))

vi.mock('firebase/firestore', () => ({
  getFirestore: firebaseMocks.getFirestore,
}))

vi.mock('firebase/analytics', () => ({
  getAnalytics: firebaseMocks.getAnalytics,
}))

function setFirebaseEnv(overrides: Partial<Record<string, string | undefined>> = {}) {
  const baseEnv = {
    VITE_FIREBASE_API_KEY: 'test-api-key',
    VITE_FIREBASE_AUTH_DOMAIN: 'distrostats34.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'distrostats34',
    VITE_FIREBASE_STORAGE_BUCKET: 'distrostats34.firebasestorage.app',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '451677657161',
    VITE_FIREBASE_APP_ID: '1:451677657161:web:57a6ea92b088a2b90b8798',
    VITE_FIREBASE_MEASUREMENT_ID: 'G-T1CSJZ8PK8',
  }

  const env = { ...baseEnv, ...overrides }
  for (const [key, value] of Object.entries(env)) {
    vi.stubEnv(key, value as string | undefined)
  }
}

async function importFirebaseModule() {
  vi.resetModules()
  return import('./firebase')
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetAllMocks()
})

beforeEach(() => {
  firebaseMocks.initializeApp.mockImplementation(() => ({ name: '[DEFAULT]' }))
  firebaseMocks.getAuth.mockImplementation(() => ({ service: 'auth' }))
  firebaseMocks.getFirestore.mockImplementation(() => ({ service: 'firestore' }))
  firebaseMocks.getAnalytics.mockImplementation(() => ({ service: 'analytics' }))
})

describe('firebase config bootstrap', () => {
  it('initializes auth, firestore, and analytics for complete VITE config', async () => {
    setFirebaseEnv()

    const module = await importFirebaseModule()

    expect(firebaseMocks.initializeApp).toHaveBeenCalledWith({
      apiKey: 'test-api-key',
      authDomain: 'distrostats34.firebaseapp.com',
      projectId: 'distrostats34',
      storageBucket: 'distrostats34.firebasestorage.app',
      messagingSenderId: '451677657161',
      appId: '1:451677657161:web:57a6ea92b088a2b90b8798',
      measurementId: 'G-T1CSJZ8PK8',
    })
    expect(firebaseMocks.getAuth).toHaveBeenCalledTimes(1)
    expect(firebaseMocks.getFirestore).toHaveBeenCalledTimes(1)
    expect(firebaseMocks.getAnalytics).toHaveBeenCalledTimes(1)
    expect(module.firebaseConfigError).toBeNull()
    expect(module.auth).toEqual({ service: 'auth' })
    expect(module.db).toEqual({ service: 'firestore' })
    expect(module.analytics).toEqual({ service: 'analytics' })
  })

  it('returns config error and does not initialize services when measurement id is missing from env', async () => {
    setFirebaseEnv({ VITE_FIREBASE_MEASUREMENT_ID: undefined })

    const module = await importFirebaseModule()

    expect(firebaseMocks.initializeApp).not.toHaveBeenCalled()
    expect(firebaseMocks.getAuth).not.toHaveBeenCalled()
    expect(firebaseMocks.getFirestore).not.toHaveBeenCalled()
    expect(firebaseMocks.getAnalytics).not.toHaveBeenCalled()
    expect(module.auth).toBeNull()
    expect(module.db).toBeNull()
    expect(module.analytics).toBeNull()
    expect(module.firebaseConfigError).toContain('VITE_FIREBASE_MEASUREMENT_ID')
  })
})
