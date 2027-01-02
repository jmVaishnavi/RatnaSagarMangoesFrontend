import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  linkWithPopup,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile as fbUpdateProfile,
} from 'firebase/auth'
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore'
import { auth, db, googleProvider, isFirebaseConfigured } from '../firebase/client'
import { formatFirebaseError } from '../firebase/errors'
import { getOrCreateProfile, readProfile } from '../services/firestore/customerApi'
import { authService } from '../services/firebaseService'

const AuthContext = createContext(null)

function buildSessionUser(fbUser, profileData = null) {
  return {
    id: fbUser.uid,
    uid: fbUser.uid,
    name: profileData?.name || fbUser.displayName || fbUser.email?.split('@')[0] || 'Customer',
    email: profileData?.email || fbUser.email || '',
    emailVerified: Boolean(fbUser.emailVerified),
    phone: profileData?.phone || '',
    photoURL: fbUser.photoURL || '',
    providerIds: (fbUser.providerData || []).map((p) => p.providerId),
  }
}

export function AuthProvider({ children }) {
  const fbActive = isFirebaseConfigured() && Boolean(auth)
  const [user, setUser] = useState(() => (fbActive ? null : authService.getSession()))
  const [profile, setProfile] = useState(null)
  const [authReady, setAuthReady] = useState(!fbActive)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState('')

  // Passes entered signup name to the single `onAuthStateChanged` profile initializer
  // without performing any duplicate Firestore write inside `signup()`.
  const pendingSignupNameRef = useRef('')
  // Generation counter + active UID guard to discard stale async profile reads
  // if the user signs out or switches accounts while a request is in flight.
  const authRequestIdRef = useRef(0)
  const activeUidRef = useRef(null)

  const initializeProfile = useCallback(async (fbUser, requestId) => {
    const targetUid = fbUser.uid
    setProfileLoading(true)
    setProfileError('')
    try {
      const fallbackName = pendingSignupNameRef.current || fbUser.displayName || ''
      const data = await getOrCreateProfile(fbUser, fallbackName)
      if (requestId !== authRequestIdRef.current || activeUidRef.current !== targetUid) {
        return
      }
      pendingSignupNameRef.current = ''
      setProfile(data)
      setUser(buildSessionUser(fbUser, data))
    } catch (err) {
      if (requestId !== authRequestIdRef.current || activeUidRef.current !== targetUid) {
        return
      }
      pendingSignupNameRef.current = ''
      const msg = formatFirebaseError(err, 'Could not load your customer profile. Please retry.')
      console.error('[Auth] Profile initialization failed:', err)
      setProfile(null)
      setProfileError(msg)
      // Keep authenticated UID reference so user can retry or sign out without losing session
      setUser(buildSessionUser(fbUser, null))
    } finally {
      if (requestId === authRequestIdRef.current) {
        setProfileLoading(false)
        setAuthReady(true)
      }
    }
  }, [])

  // SINGLE OWNER of customer profile initialization:
  // Firebase Auth -> onAuthStateChanged() -> getOrCreateProfile(user) -> readProfile(uid) -> setProfile(data)
  useEffect(() => {
    if (!fbActive) {
      setAuthReady(true)
      return undefined
    }
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      const requestId = ++authRequestIdRef.current
      if (!fbUser) {
        activeUidRef.current = null
        pendingSignupNameRef.current = ''
        setProfile(null)
        setUser(null)
        setProfileError('')
        setProfileLoading(false)
        setAuthReady(true)
        return
      }
      activeUidRef.current = fbUser.uid
      await initializeProfile(fbUser, requestId)
    })
    return () => {
      authRequestIdRef.current += 1
      unsub()
    }
  }, [fbActive, initializeProfile])

  const retryProfileInit = useCallback(async () => {
    if (!fbActive || !auth?.currentUser) return
    const requestId = ++authRequestIdRef.current
    activeUidRef.current = auth.currentUser.uid
    await initializeProfile(auth.currentUser, requestId)
  }, [fbActive, initializeProfile])

  // Auth-only: does NOT read/create Firestore profile directly (listener handles it)
  const signup = useCallback(
    async ({ name, email, password }) => {
      if (!fbActive) {
        const res = await authService.signup({ name, email, password })
        if (res.ok) setUser(res.user)
        return res
      }
      try {
        const cleanName = String(name || '').trim()
        const cleanEmail = String(email || '').trim().toLowerCase()
        pendingSignupNameRef.current = cleanName
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password)
        if (cleanName) {
          fbUpdateProfile(cred.user, { displayName: cleanName }).catch(() => {
            // Non-blocking display name sync; Firestore profile uses pendingSignupNameRef
          })
        }
        return { ok: true }
      } catch (err) {
        pendingSignupNameRef.current = ''
        return { ok: false, error: formatFirebaseError(err, 'Unable to create account.') }
      }
    },
    [fbActive]
  )

  // Auth-only: does NOT read/create Firestore profile directly (listener handles it)
  const login = useCallback(
    async ({ email, password }) => {
      if (!fbActive) {
        const res = await authService.login({ email, password })
        if (res.ok) setUser(res.user)
        return res
      }
      try {
        const cleanEmail = String(email || '').trim().toLowerCase()
        await signInWithEmailAndPassword(auth, cleanEmail, password)
        return { ok: true }
      } catch (err) {
        return { ok: false, error: formatFirebaseError(err, 'Invalid email or password.') }
      }
    },
    [fbActive]
  )

  // Auth-only: does NOT read/create Firestore profile directly (listener handles it)
  const loginWithGoogle = useCallback(async () => {
    if (!fbActive) {
      return { ok: false, error: 'Google sign-in requires Firebase configuration.' }
    }
    try {
      await signInWithPopup(auth, googleProvider)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: formatFirebaseError(err, 'Google sign-in failed.') }
    }
  }, [fbActive])

  // Auth-only: sends Firebase password reset link (never reads/writes Firestore)
  const sendPasswordReset = useCallback(
    async (email) => {
      if (!fbActive) {
        return {
          ok: false,
          error: 'Password reset emails require live Firebase Authentication configuration.',
        }
      }
      const cleanEmail = String(email || '').trim().toLowerCase()
      if (!cleanEmail) {
        return { ok: false, error: 'Please enter your email address first.' }
      }
      try {
        await sendPasswordResetEmail(auth, cleanEmail)
        return { ok: true, email: cleanEmail }
      } catch (err) {
        return {
          ok: false,
          error: formatFirebaseError(err, 'Could not send password reset email.'),
        }
      }
    },
    [fbActive]
  )

  const logout = useCallback(async () => {
    if (!fbActive) {
      await authService.logout()
      setUser(null)
      return
    }
    await signOut(auth)
  }, [fbActive])

  // Matches exact `firestore.rules` allowed update fields: ['name', 'phone', 'updatedAt'] (never `email`)
  const updateProfile = useCallback(
    async (payload) => {
      if (!fbActive) {
        const res = await authService.updateProfile({
          userId: user?.id,
          ...payload,
        })
        if (res.ok) setUser(res.user)
        return res
      }
      const current = auth.currentUser
      if (!current) return { ok: false, error: 'Please sign in again.' }
      const cleanName = String(payload.name || '').trim()
      const cleanPhone = String(payload.phone || '').trim()
      if (cleanName.length < 2) {
        return { ok: false, error: 'Please enter a valid full name (at least 2 characters).' }
      }
      try {
        await updateDoc(doc(db, 'users', current.uid), {
          name: cleanName,
          phone: cleanPhone,
          updatedAt: serverTimestamp(),
        })
        await fbUpdateProfile(current, { displayName: cleanName }).catch(() => {})
        const refreshed = await readProfile(current.uid)
        setProfile(refreshed)
        const nextUser = buildSessionUser(current, refreshed)
        setUser(nextUser)
        return { ok: true, user: nextUser, profile: refreshed }
      } catch (err) {
        return { ok: false, error: formatFirebaseError(err, 'Could not update profile.') }
      }
    },
    [fbActive, user?.id]
  )

  const changePassword = useCallback(
    async ({ currentPassword, newPassword }) => {
      if (!fbActive) {
        return authService.changePassword({
          userId: user?.id,
          currentPassword,
          newPassword,
        })
      }
      const current = auth.currentUser
      if (!current || !current.email) {
        return { ok: false, error: 'Please sign in again to change your password.' }
      }
      const hasPasswordProvider = (current.providerData || []).some(
        (p) => p.providerId === 'password'
      )
      if (!hasPasswordProvider) {
        return {
          ok: false,
          error: 'No password is set on this account yet. Use "Add password" to link email & password sign-in.',
        }
      }
      if (!newPassword || newPassword.length < 6) {
        return { ok: false, error: 'New password must be at least 6 characters long.' }
      }
      try {
        const cred = EmailAuthProvider.credential(current.email, currentPassword)
        await reauthenticateWithCredential(current, cred)
        await updatePassword(current, newPassword)
        return { ok: true }
      } catch (err) {
        return { ok: false, error: formatFirebaseError(err, 'Could not update password.') }
      }
    },
    [fbActive, user?.id]
  )

  // Links Google sign-in to the CURRENT authenticated UID (never creates/merges accounts)
  const linkGoogleProvider = useCallback(async () => {
    if (!fbActive) {
      return { ok: false, error: 'Provider linking requires Firebase configuration.' }
    }
    const current = auth.currentUser
    if (!current) return { ok: false, error: 'Please sign in first.' }
    const hasGoogle = (current.providerData || []).some((p) => p.providerId === 'google.com')
    if (hasGoogle) {
      return { ok: false, error: 'Google sign-in is already linked to your account.' }
    }
    const expectedUid = current.uid
    try {
      const res = await linkWithPopup(current, googleProvider)
      if (res.user.uid !== expectedUid) {
        return { ok: false, error: 'Account identity mismatch detected. Please sign out and sign back in.' }
      }
      await res.user.reload().catch(() => {})
      const refreshed = auth.currentUser || res.user
      const nextUser = buildSessionUser(refreshed, profile)
      setUser(nextUser)
      return { ok: true, uid: refreshed.uid, providerIds: nextUser.providerIds }
    } catch (err) {
      if (err?.code === 'auth/requires-recent-login') {
        return {
          ok: false,
          error: 'Please sign out and sign back in, then link Google again.',
        }
      }
      return { ok: false, error: formatFirebaseError(err, 'Could not link Google sign-in.') }
    }
  }, [fbActive, profile])

  // Links Email/Password credential to the CURRENT Google-only authenticated UID
  // Uses `linkWithCredential` — NEVER `createUserWithEmailAndPassword`!
  const linkPasswordProvider = useCallback(
    async ({ newPassword }) => {
      if (!fbActive) {
        return { ok: false, error: 'Provider linking requires Firebase configuration.' }
      }
      const current = auth.currentUser
      if (!current || !current.email) {
        return { ok: false, error: 'Please sign in first.' }
      }
      const hasPassword = (current.providerData || []).some((p) => p.providerId === 'password')
      if (hasPassword) {
        return {
          ok: false,
          error: 'Email & password sign-in is already linked. Use Change password instead.',
        }
      }
      if (!newPassword || newPassword.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters long.' }
      }
      const expectedUid = current.uid
      const cred = EmailAuthProvider.credential(current.email, newPassword)
      try {
        const res = await linkWithCredential(current, cred)
        if (res.user.uid !== expectedUid) {
          return { ok: false, error: 'Account identity mismatch detected. Please sign out and sign back in.' }
        }
        await res.user.reload().catch(() => {})
        const refreshed = auth.currentUser || res.user
        const nextUser = buildSessionUser(refreshed, profile)
        setUser(nextUser)
        return { ok: true, uid: refreshed.uid, providerIds: nextUser.providerIds }
      } catch (err) {
        if (
          err?.code === 'auth/requires-recent-login' &&
          (current.providerData || []).some((p) => p.providerId === 'google.com')
        ) {
          try {
            await reauthenticateWithPopup(current, googleProvider)
            const retryRes = await linkWithCredential(current, cred)
            await retryRes.user.reload().catch(() => {})
            const refreshed = auth.currentUser || retryRes.user
            const nextUser = buildSessionUser(refreshed, profile)
            setUser(nextUser)
            return { ok: true, uid: refreshed.uid, providerIds: nextUser.providerIds }
          } catch (reauthErr) {
            return {
              ok: false,
              error: formatFirebaseError(reauthErr, 'Re-authentication failed. Please sign out and try again.'),
            }
          }
        }
        return { ok: false, error: formatFirebaseError(err, 'Could not add password sign-in.') }
      }
    },
    [fbActive, profile]
  )

  const deleteAccount = useCallback(async () => {
    if (!fbActive) {
      const res = await authService.deleteAccount(user?.id)
      if (res.ok) setUser(null)
      return res
    }
    return {
      ok: false,
      error:
        'Customer profile deletion is disabled by Firestore security rules. Please contact support to request account removal.',
    }
  }, [fbActive, user?.id])

  const profileReady = fbActive
    ? Boolean(user && profile && !profileLoading && !profileError)
    : Boolean(user)

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        profileLoading,
        profileError,
        profileReady,
        retryProfileInit,
        isAuthenticated: Boolean(user),
        isFirebaseAuth: fbActive,
        login,
        signup,
        loginWithGoogle,
        sendPasswordReset,
        logout,
        updateProfile,
        changePassword,
        linkGoogleProvider,
        linkPasswordProvider,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
