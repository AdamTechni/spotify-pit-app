# Firebase Config Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Podlaczyc projekt lokalnie do Firebase `distrostats34` przez `.env.local`, rozszerzyc `src/lib/firebase.ts` o pelna konfiguracje i Analytics oraz zostawic kompletna dokumentacje zmiennych env.

**Architecture:** Konfiguracja Firebase pozostaje scentralizowana w `src/lib/firebase.ts`, ktory czyta `VITE_FIREBASE_*` i eksportuje gotowe instancje uslug. Dodajemy test jednostkowy dla scenariusza kompletnej konfiguracji oraz brakujacego `measurementId`, a potem dopinamy pliki env i dokumentacje. Zmiana jest lokalna i nie ingeruje w feature modules.

**Tech Stack:** TypeScript, React, Vite, Firebase Web SDK (`app`, `auth`, `firestore`, `analytics`), Vitest

---

## File Structure

- `src/lib/firebase.ts` (modify) - jedyne miejsce inicjalizacji Firebase; rozszerzenie typu env, walidacji oraz eksportu `analytics`.
- `src/lib/firebase.test.ts` (create) - testy TDD dla konfiguracji i inicjalizacji auth/firestore/analytics.
- `.env.example` (modify) - publiczny wzorzec wszystkich wymaganych `VITE_FIREBASE_*`.
- `.env.local` (create local-only) - realne wartosci dla projektu `distrostats34`; plik ignorowany przez git (`*.local`).
- `README.md` (modify) - aktualizacja sekcji Environment do pelnej listy zmiennych.

### Task 1: Add failing tests for Firebase bootstrap

**Files:**
- Create: `src/lib/firebase.test.ts`
- Test: `src/lib/firebase.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
import { afterEach, describe, expect, it, vi } from 'vitest'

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

function setFirebaseEnv(overrides: Partial<Record<string, string>> = {}) {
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
    vi.stubEnv(key, value)
  }
}

async function importFirebaseModule() {
  vi.resetModules()
  return import('./firebase')
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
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

  it('returns config error and does not initialize services when measurement id is missing', async () => {
    setFirebaseEnv({ VITE_FIREBASE_MEASUREMENT_ID: '' })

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/firebase.test.ts`
Expected: FAIL (np. brak exportu `analytics` i/lub niezgodny ksztalt configu przekazywanego do `initializeApp`).

### Task 2: Implement Firebase config and Analytics export

**Files:**
- Modify: `src/lib/firebase.ts:1-42`
- Test: `src/lib/firebase.test.ts`

- [ ] **Step 1: Write minimal implementation in firebase bootstrap module**

```ts
import { initializeApp } from 'firebase/app'
import { getAnalytics, type Analytics } from 'firebase/analytics'
import { getAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'

type FirebaseEnv = {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
  measurementId: string
}

function getFirebaseEnv(): FirebaseEnv | null {
  const env = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  }

  if (
    !env.apiKey ||
    !env.authDomain ||
    !env.projectId ||
    !env.storageBucket ||
    !env.messagingSenderId ||
    !env.appId ||
    !env.measurementId
  ) {
    return null
  }

  return env
}

let auth: Auth | null = null
let db: Firestore | null = null
let analytics: Analytics | null = null
let firebaseConfigError: string | null = null

const firebaseEnv = getFirebaseEnv()

if (firebaseEnv) {
  const app = initializeApp(firebaseEnv)
  auth = getAuth(app)
  db = getFirestore(app)
  analytics = getAnalytics(app)
} else {
  firebaseConfigError =
    'Konfiguracja Firebase jest niepelna. Ustaw zmienne VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID, VITE_FIREBASE_APP_ID oraz VITE_FIREBASE_MEASUREMENT_ID.'
}

export { auth, db, analytics, firebaseConfigError }
```

- [ ] **Step 2: Run test to verify it passes**

Run: `npx vitest run src/lib/firebase.test.ts`
Expected: PASS (2 tests, 0 failures).

- [ ] **Step 3: Run regression unit suite**

Run: `npm run test`
Expected: PASS (istniejace testy oraz nowy `src/lib/firebase.test.ts`).

- [ ] **Step 4: Commit firebase code and tests**

```bash
git add src/lib/firebase.ts src/lib/firebase.test.ts
git commit -m "feat: extend firebase bootstrap with analytics and full env validation"
```

### Task 3: Add local Firebase env values and keep shared env docs complete

**Files:**
- Modify: `.env.example:1-4`
- Create: `.env.local`
- Modify: `README.md:21-31`

- [ ] **Step 1: Update shared env template**

```env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_MEASUREMENT_ID=your-measurement-id
```

- [ ] **Step 2: Create local-only Firebase config with provided values**

```env
VITE_FIREBASE_API_KEY=AIzaSyCWGpjEWBT3ke0-paLSD7SbPj2XOgmdJz0
VITE_FIREBASE_AUTH_DOMAIN=distrostats34.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=distrostats34
VITE_FIREBASE_STORAGE_BUCKET=distrostats34.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=451677657161
VITE_FIREBASE_APP_ID=1:451677657161:web:57a6ea92b088a2b90b8798
VITE_FIREBASE_MEASUREMENT_ID=G-T1CSJZ8PK8
```

- [ ] **Step 3: Update README environment block to match actual required variables**

```markdown
Create `.env.local` in project root:

~~~env
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-app-id
VITE_FIREBASE_MEASUREMENT_ID=your-measurement-id
~~~
```

- [ ] **Step 4: Commit shared docs/template changes (do not commit `.env.local`)**

```bash
git add .env.example README.md
git commit -m "docs: document full firebase env variables"
```

### Task 4: Final verification and runtime smoke-check

**Files:**
- Verify: `src/lib/firebase.ts`
- Verify: `.env.local`
- Verify: `.env.example`
- Verify: `README.md`

- [ ] **Step 1: Verify production build**

Run: `npm run build`
Expected: PASS (`tsc -b` i `vite build` bez bledow).

- [ ] **Step 2: Run app locally for smoke check**

Run: `npm run dev`
Expected: Vite startuje i nie pokazuje bledu `Konfiguracja Firebase jest niepelna...`.

- [ ] **Step 3: Verify Firebase auth/data path still works**

Manual check:
- Otworz aplikacje pod adresem podanym przez Vite.
- Zaloguj sie (email/password lub Google).
- Otworz widok danych podatkowych i potwierdz, ze odczyt/zapis nadal dziala.

Expected: Auth i Firestore dzialaja bez regresji.

- [ ] **Step 4: Optional analytics check in Firebase DebugView**

Manual check:
- Otworz Firebase Console -> Analytics -> DebugView dla projektu `distrostats34`.
- Wykonaj kilka odswiezen strony w aplikacji.

Expected: pojawia sie sesja/aplikacja web z `measurementId` `G-T1CSJZ8PK8`.
