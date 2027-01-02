/**
 * Firebase configuration re-export.
 * Canonical SDK initialization lives in `src/firebase/client.js`.
 */
export {
  app,
  auth,
  db,
  storage,
  functions,
  googleProvider,
  FUNCTIONS_REGION,
  firebaseConfig,
  useFirebaseEmulator,
  isFirebaseConfigured,
  callBackend,
} from '../firebase/client'
