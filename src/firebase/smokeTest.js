/**
 * Step 1 Connection Smoke Test (Read-Only)
 *
 * Verifies:
 *   1. Firebase SDK initialization & project/region settings
 *   2. Firebase Auth readiness & current auth state
 *   3. Real Firestore reads respecting deployed `firestore.rules` constraints:
 *      - `locations` where `isActive == true`
 *      - `serviceAreas` where `isServiceable == true`
 *      - `products` where `isActive == true`
 *
 * Does NOT write, mutate, or deploy anything.
 */
import { collection, getDocs, limit, query, where } from 'firebase/firestore'
import {
  auth,
  db,
  firebaseConfig,
  FUNCTIONS_REGION,
  isFirebaseConfigured,
  useFirebaseEmulator,
} from './client'
import { formatFirebaseError, isMissingIndexError } from './errors'

export async function runFirebaseSmokeTest() {
  const report = {
    configured: isFirebaseConfigured(),
    projectId: firebaseConfig.projectId,
    authDomain: firebaseConfig.authDomain,
    storageBucket: firebaseConfig.storageBucket,
    functionsRegion: FUNCTIONS_REGION,
    emulatorMode: useFirebaseEmulator,
    auth: {
      initialized: Boolean(auth),
      currentUser: auth?.currentUser
        ? { uid: auth.currentUser.uid, email: auth.currentUser.email, emailVerified: auth.currentUser.emailVerified }
        : null,
    },
    firestoreReads: {},
    indexErrors: [],
    timestamp: new Date().toISOString(),
  }

  if (!db) {
    report.error = 'Firestore client is not initialized. Verify .env keys and restart dev server.'
    return report
  }

  const checks = [
    { name: 'locations', constraints: [where('isActive', '==', true), limit(5)] },
    { name: 'serviceAreas', constraints: [where('isServiceable', '==', true), limit(5)] },
    { name: 'products', constraints: [where('isActive', '==', true), limit(5)] },
  ]

  for (const check of checks) {
    try {
      const q = query(collection(db, check.name), ...check.constraints)
      const snap = await getDocs(q)
      report.firestoreReads[check.name] = {
        ok: true,
        count: snap.size,
        sampleIds: snap.docs.map((d) => d.id),
        sample: snap.docs[0] ? snap.docs[0].data() : null,
      }
    } catch (err) {
      const missingIdx = isMissingIndexError(err)
      if (missingIdx) {
        report.indexErrors.push({
          collection: check.name,
          constraints: check.constraints.map((c) => String(c.type || '')),
          rawMessage: err?.message || '',
        })
      }
      report.firestoreReads[check.name] = {
        ok: false,
        code: err?.code || 'unknown',
        message: formatFirebaseError(err),
        missingIndex: missingIdx,
      }
    }
  }

  return report
}
