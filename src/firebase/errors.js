/**
 * Maps Firebase Auth, Firestore, Storage, and Callable HttpsError codes
 * to clean, customer-friendly messages. Never exposes raw stack traces.
 */
const AUTH_ERROR_MAP = {
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/user-disabled': 'This account has been disabled. Please contact support.',
  'auth/user-not-found': 'No account found with this email. Please sign up first.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/invalid-credential': 'Invalid email or password. Please check and try again.',
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in.',
  'auth/credential-already-in-use':
    'This sign-in method is already linked to a different account. Sign in with that existing account instead—accounts are never merged automatically.',
  'auth/provider-already-linked': 'This sign-in method is already linked to your account.',
  'auth/weak-password': 'Password must be at least 6 characters long.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/popup-closed-by-user': 'Google sign-in popup was closed before completing.',
  'auth/cancelled-popup-request': 'Google sign-in was cancelled.',
  'auth/popup-blocked': 'Popup blocked by your browser. Allow popups and try again.',
  'auth/unauthorized-domain':
    'This domain is not yet authorized for Firebase Auth. Ask the admin to add it in Firebase Console → Authentication → Authorized domains.',
  'auth/network-request-failed': 'Network error. Please check your internet connection.',
  'auth/requires-recent-login':
    'Please re-authenticate or log out and sign in again before updating your sign-in methods.',
}

const CALLABLE_ERROR_MAP = {
  'functions/unauthenticated': 'Please sign in to continue.',
  'functions/permission-denied': 'You do not have permission to perform this action.',
  'functions/invalid-argument': 'Please check your input details and try again.',
  'functions/not-found': 'The requested item or record was not found.',
  'functions/already-exists': 'This record already exists.',
  'functions/failed-precondition': 'This action cannot be completed right now.',
  'functions/resource-exhausted': 'Insufficient stock available for this quantity.',
  'functions/unavailable': 'Service is temporarily unavailable. Please retry shortly.',
  'functions/aborted': 'Another update is in progress. Please retry in a moment.',
  'permission-denied': 'Permission denied by Firestore security rules.',
  'failed-precondition': 'This query requires a Firestore index or precondition.',
}

export function formatFirebaseError(err, fallback = 'Something went wrong. Please try again.') {
  if (!err) return fallback
  const code = String(err.code || '').toLowerCase()
  if (AUTH_ERROR_MAP[code]) return AUTH_ERROR_MAP[code]

  // Callable errors often include clear backend-authored validation messages
  if (code.startsWith('functions/') && err.message && !err.message.startsWith('INTERNAL')) {
    return String(err.message).replace(/^FirebaseError:\s*/i, '').trim()
  }

  if (CALLABLE_ERROR_MAP[code]) return CALLABLE_ERROR_MAP[code]
  if (err.message && typeof err.message === 'string') {
    return err.message.replace(/^Firebase:\s*/i, '').replace(/\(auth\/[^)]+\)\.?/i, '').trim() || fallback
  }
  return fallback
}

/**
 * Extracts a Firestore missing-index link/details when `failed-precondition` occurs
 * so it can be recorded and shared for `firestore.indexes.json`.
 */
export function isMissingIndexError(err) {
  const code = String(err?.code || '').toLowerCase()
  const msg = String(err?.message || '').toLowerCase()
  return (code === 'failed-precondition' || code === 'functions/failed-precondition') && msg.includes('index')
}
