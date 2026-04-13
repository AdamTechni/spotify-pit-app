import {
  GoogleAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth'
import {
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { auth } from '../../lib/firebase'
import { AuthContext, type AuthContextValue } from './auth-context'

async function ensureAuthAvailable() {
  if (!auth) {
    throw new Error('Konfiguracja Firebase jest niepelna. Ustaw zmienne VITE_.')
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState<boolean>(Boolean(auth))

  useEffect(() => {
    if (!auth) {
      return
    }

    void setPersistence(auth, browserLocalPersistence)

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser)
      setLoading(false)
    })

    return unsubscribe
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      async login(email: string, password: string) {
        await ensureAuthAvailable()
        await signInWithEmailAndPassword(auth!, email, password)
      },
      async register(email: string, password: string) {
        await ensureAuthAvailable()
        await createUserWithEmailAndPassword(auth!, email, password)
      },
      async reset(email: string) {
        await ensureAuthAvailable()
        await sendPasswordResetEmail(auth!, email)
      },
      async google() {
        await ensureAuthAvailable()
        const provider = new GoogleAuthProvider()
        await signInWithPopup(auth!, provider)
      },
      async logout() {
        await ensureAuthAvailable()
        await signOut(auth!)
      },
    }),
    [loading, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
