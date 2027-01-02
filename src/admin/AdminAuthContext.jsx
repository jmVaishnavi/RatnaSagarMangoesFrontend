import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth'
import { auth, googleProvider, isFirebaseConfigured } from '../firebase/client'
import { formatFirebaseError } from '../firebase/errors'
import { adminAuthService } from '../services/firebaseService'

const AdminAuthContext = createContext(null)

/**
 * Checks Firebase ID token custom claims for `admin: true` and `email_verified: true`.
 * Refreshes the token once when verifying newly granted admin privileges.
 */
async function verifyAdminClaims(fbUser, forceRefresh = false) {
  if (!fbUser) return { isAdmin: false, reason: 'not-signed-in' }
  try {
    const tokenResult = await fbUser.getIdTokenResult(forceRefresh)
    const claims = tokenResult?.claims || {}
    if (claims.admin !== true) {
      return {
        isAdmin: false,
        reason: 'missing-claim',
        message: 'Access denied: this account does not have the verified admin claim (admin: true).',
      }
    }
    if (!fbUser.emailVerified && claims.email_verified !== true) {
      return {
        isAdmin: false,
        reason: 'unverified-email',
        message: 'Access denied: please verify your admin email address first.',
      }
    }
    return {
      isAdmin: true,
      admin: {
        id: fbUser.uid,
        uid: fbUser.uid,
        name: fbUser.displayName || fbUser.email || 'Admin',
        email: fbUser.email || '',
        role: 'admin',
        emailVerified: true,
      },
    }
  } catch (err) {
    return { isAdmin: false, reason: 'error', message: formatFirebaseError(err) }
  }
}

export function AdminAuthProvider({ children }) {
  const fbActive = isFirebaseConfigured() && Boolean(auth)
  const [admin, setAdmin] = useState(() => (fbActive ? null : adminAuthService.getSession()))
  const [authReady, setAuthReady] = useState(!fbActive)
  const [accessDeniedMessage, setAccessDeniedMessage] = useState('')

  useEffect(() => {
    if (!fbActive) {
      setAuthReady(true)
      return undefined
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setAdmin(null)
        setAccessDeniedMessage('')
        setAuthReady(true)
        return
      }
      const check = await verifyAdminClaims(fbUser, false)
      if (check.isAdmin) {
        setAdmin(check.admin)
        setAccessDeniedMessage('')
      } else {
        setAdmin(null)
        setAccessDeniedMessage(check.message || '')
      }
      setAuthReady(true)
    })
    return () => unsub()
  }, [fbActive])

  const login = useCallback(
    async ({ email, password }) => {
      if (!fbActive) {
        const res = await adminAuthService.login({ email, password })
        if (res.ok) setAdmin(res.admin)
        return res
      }
      setAccessDeniedMessage('')
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password)
        const check = await verifyAdminClaims(cred.user, true)
        if (!check.isAdmin) {
          setAdmin(null)
          setAccessDeniedMessage(check.message)
          return { ok: false, error: check.message }
        }
        setAdmin(check.admin)
        return { ok: true, admin: check.admin }
      } catch (err) {
        return { ok: false, error: formatFirebaseError(err, 'Invalid admin credentials.') }
      }
    },
    [fbActive]
  )

  const loginWithGoogle = useCallback(async () => {
    if (!fbActive) {
      return { ok: false, error: 'Google sign-in requires Firebase configuration.' }
    }
    setAccessDeniedMessage('')
    try {
      const cred = await signInWithPopup(auth, googleProvider)
      const check = await verifyAdminClaims(cred.user, true)
      if (!check.isAdmin) {
        setAdmin(null)
        setAccessDeniedMessage(check.message)
        return { ok: false, error: check.message }
      }
      setAdmin(check.admin)
      return { ok: true, admin: check.admin }
    } catch (err) {
      return { ok: false, error: formatFirebaseError(err, 'Google sign-in failed.') }
    }
  }, [fbActive])

  const logout = useCallback(async () => {
    if (!fbActive) {
      await adminAuthService.logout()
      setAdmin(null)
      return
    }
    await signOut(auth)
    setAdmin(null)
    setAccessDeniedMessage('')
  }, [fbActive])

  return (
    <AdminAuthContext.Provider
      value={{
        admin,
        authReady,
        isAdminAuthenticated: Boolean(admin),
        isFirebaseAdmin: fbActive,
        accessDeniedMessage,
        login,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  )
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext)
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider')
  return ctx
}
