/**
 * RatnaSagar V2 — Firebase Client SDK Initialization
 *
 * Uses the existing Firebase project (`ratnasagar-mangoes`) and Cloud Functions
 * region (`asia-south1`). Never creates a new project or embeds server secrets.
 *
 * Emulator mode is controlled strictly by `VITE_FIREBASE_EMULATOR=true`.
 */
import { initializeApp, getApps, getApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  connectAuthEmulator,
} from 'firebase/auth'
import {
  getFirestore,
  connectFirestoreEmulator,
} from 'firebase/firestore'
import {
  getStorage,
  connectStorageEmulator,
} from 'firebase/storage'
import {
  getFunctions,
  httpsCallable,
  connectFunctionsEmulator,
} from 'firebase/functions'

export const FUNCTIONS_REGION = 'asia-south1'

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
}

export const useFirebaseEmulator =
  String(import.meta.env.VITE_FIREBASE_EMULATOR || 'false').toLowerCase() === 'true'

export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      !firebaseConfig.apiKey.startsWith('YOUR_') &&
      firebaseConfig.projectId &&
      !firebaseConfig.projectId.startsWith('YOUR_') &&
      firebaseConfig.authDomain &&
      firebaseConfig.appId
  )
}

export const app = isFirebaseConfigured()
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null

export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null
export const storage = app ? getStorage(app) : null
export const functions = app ? getFunctions(app, FUNCTIONS_REGION) : null

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })

// Guard against duplicate emulator attachment during Vite HMR
const EMULATOR_FLAG = '__rs_firebase_emulators_connected__'
if (app && useFirebaseEmulator && typeof globalThis !== 'undefined' && !globalThis[EMULATOR_FLAG]) {
  try {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
    connectFunctionsEmulator(functions, '127.0.0.1', 5001)
    connectStorageEmulator(storage, '127.0.0.1', 9199)
    globalThis[EMULATOR_FLAG] = true
  } catch (err) {
    console.warn('[Firebase] Emulator connection skipped:', err?.message || err)
  }
}

/**
 * Helper to create a typed callable reference pinned to `asia-south1`.
 */
export function callBackend(functionName) {
  if (!functions) {
    throw new Error('Firebase Functions is not configured. Check your .env file.')
  }
  return httpsCallable(functions, functionName)
}
