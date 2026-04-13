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
let analyticsExport: Analytics | null = null
let firebaseConfigError: string | null = null

const firebaseEnv = getFirebaseEnv()

if (firebaseEnv) {
  const app = initializeApp(firebaseEnv)
  auth = getAuth(app)
  db = getFirestore(app)
  const analytics = getAnalytics(app)
  analyticsExport = analytics
} else {
  firebaseConfigError =
    'Konfiguracja Firebase jest niepelna. Ustaw zmienne VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID, VITE_FIREBASE_APP_ID oraz VITE_FIREBASE_MEASUREMENT_ID.'
}

export { auth, db, analyticsExport as analytics, firebaseConfigError }
