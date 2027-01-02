/**
 * RatnaSagar V2 — Customer Addresses, Checkout Callables & Orders API
 *
 * Strictly aligned to deployed `Backend/firestore.rules` and Python callables:
 *   - `users/{uid}/addresses`: ONLY keys
 *     ['fullName', 'mobile', 'addressLine1', 'addressLine2', 'landmark', 'city', 'state', 'pincode', 'createdAt', 'updatedAt']
 *   - `getCheckoutQuote({ pincode, items: [{ catalogItemId, quantity }] })`
 *   - `createPendingOrder({ addressId, items: [{ catalogItemId, quantity }], idempotencyKey })`
 *   - `verifyRazorpayPayment({ orderId, razorpayPaymentId, razorpayOrderId, razorpaySignature })`
 *   - `verifyRazorpayPaymentFailure({ orderId, razorpayPaymentId, razorpayOrderId })`
 *   - `orders`: read-only for owner (`where('userId', '==', uid)`); never directly written by client
 *   - `orders/{orderId}/statusHistory`: read-only timeline for owner
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore'
import { callBackend, db, isFirebaseConfigured } from '../../firebase/client'
import { formatFirebaseError, isMissingIndexError } from '../../firebase/errors'

const recordedIndexErrors = []

export function getRecordedIndexErrors() {
  return [...recordedIndexErrors]
}

function recordIndexError(collectionName, fields, rawMessage) {
  const key = `${collectionName}:${fields.join(',')}`
  if (!recordedIndexErrors.some((e) => e.key === key)) {
    recordedIndexErrors.push({ key, collection: collectionName, fields, rawMessage })
    console.warn('[Firestore Index Required]', { collection: collectionName, fields, rawMessage })
  }
}

// ---------- CUSTOMER PROFILE (`users/{uid}`) ----------
const inFlightProfiles = new Map()

/**
 * Reads the customer profile document stored strictly at `users/{uid}`.
 * Returns `null` if the document does not exist.
 */
export async function readProfile(uid) {
  if (!isFirebaseConfigured() || !db || !uid) return null
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null
  return { uid: snap.id, id: snap.id, ...snap.data() }
}

/**
 * Checks whether `users/{user.uid}` exists. If missing, creates it using
 * `setDoc()` with the exact Firestore Rules-approved fields, then reads it
 * back via `readProfile(user.uid)`. Deduplicates concurrent calls per UID
 * (e.g. React StrictMode double-mount). Never uses `addDoc()` or email/name IDs.
 */
export async function getOrCreateProfile(fbUser, fallbackName = '') {
  if (!isFirebaseConfigured() || !db || !fbUser?.uid) {
    throw new Error('Firebase is not initialized or user UID is missing.')
  }
  const uid = fbUser.uid
  if (inFlightProfiles.has(uid)) {
    return inFlightProfiles.get(uid)
  }

  const task = (async () => {
    const existing = await readProfile(uid)
    if (existing) return existing

    const tokenEmail = String(fbUser.email || '').trim()
    if (!tokenEmail) {
      throw new Error('Your authenticated account does not have an email address. Cannot create customer profile.')
    }

    const cleanName = String(
      fallbackName || fbUser.displayName || tokenEmail.split('@')[0] || 'Customer'
    ).trim()

    await setDoc(doc(db, 'users', uid), {
      name: cleanName,
      email: tokenEmail,
      phone: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })

    // Always re-read after creation so app state reflects the persisted document
    const created = await readProfile(uid)
    if (!created) {
      throw new Error('Profile was created but could not be read back. Please retry.')
    }
    return created
  })().finally(() => {
    inFlightProfiles.delete(uid)
  })

  inFlightProfiles.set(uid, task)
  return task
}

// ---------- SAVED ADDRESSES (`users/{uid}/addresses`) ----------
export async function fetchSavedAddresses(uid) {
  if (!isFirebaseConfigured() || !db || !uid) return { ok: false, addresses: [] }
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'addresses'))
    const addresses = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    return { ok: true, addresses }
  } catch (err) {
    return { ok: false, addresses: [], error: formatFirebaseError(err) }
  }
}

/**
 * Strips any UI-only fields so `firestore.rules` `validAddress()` accepts the write.
 */
function buildStrictAddressPayload(addr, isCreate = false) {
  const payload = {
    fullName: String(addr.fullName || '').trim(),
    mobile: String(addr.mobile || addr.phone || '').replace(/\s+/g, '').trim(),
    addressLine1: String(addr.addressLine1 || addr.street || '').trim(),
    addressLine2: String(addr.addressLine2 || '').trim(),
    landmark: String(addr.landmark || '').trim(),
    city: String(addr.city || '').trim(),
    state: String(addr.state || '').trim(),
    pincode: String(addr.pincode || '').replace(/\D/g, '').slice(0, 6),
    updatedAt: serverTimestamp(),
  }
  if (isCreate) payload.createdAt = serverTimestamp()
  return payload
}

export async function saveLiveAddress(uid, addr) {
  if (!db || !uid) return { ok: false, error: 'Please sign in first.' }
  try {
    if (addr.id) {
      const payload = buildStrictAddressPayload(addr, false)
      await updateDoc(doc(db, 'users', uid, 'addresses', addr.id), payload)
      return { ok: true, address: { id: addr.id, ...payload } }
    }
    const payload = buildStrictAddressPayload(addr, true)
    const ref = await addDoc(collection(db, 'users', uid, 'addresses'), payload)
    return { ok: true, address: { id: ref.id, ...payload } }
  } catch (err) {
    return { ok: false, error: formatFirebaseError(err, 'Could not save address.') }
  }
}

export async function deleteLiveAddress(uid, addressId) {
  if (!db || !uid || !addressId) return { ok: false, error: 'Invalid address.' }
  try {
    await deleteDoc(doc(db, 'users', uid, 'addresses', addressId))
    return { ok: true }
  } catch (err) {
    return { ok: false, error: formatFirebaseError(err, 'Could not delete address.') }
  }
}

// ---------- CHECKOUT & PAYMENT CALLABLES (`asia-south1`) ----------
export function generateIdempotencyKey(prefix = 'ord') {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`
  return `${prefix}_${rand}`.slice(0, 120)
}

export async function fetchCheckoutQuote({ pincode, items }) {
  try {
    const fn = callBackend('getCheckoutQuote')
    const cleanItems = (items || []).map((i) => ({
      catalogItemId: String(i.catalogItemId || i.id || '').trim(),
      quantity: Math.floor(Number(i.quantity) || 1),
    }))
    const res = await fn({ pincode: String(pincode || '').trim(), items: cleanItems })
    return { ok: true, quote: res.data }
  } catch (err) {
    return { ok: false, code: err?.code || '', error: formatFirebaseError(err, 'Could not fetch checkout quote.') }
  }
}

export async function createPendingOrderCallable({ addressId, items, idempotencyKey }) {
  try {
    const fn = callBackend('createPendingOrder')
    const cleanItems = (items || []).map((i) => ({
      catalogItemId: String(i.catalogItemId || i.id || '').trim(),
      quantity: Math.floor(Number(i.quantity) || 1),
    }))
    const res = await fn({
      addressId: String(addressId || '').trim(),
      items: cleanItems,
      idempotencyKey: idempotencyKey || generateIdempotencyKey('rs'),
    })
    return { ok: true, order: res.data }
  } catch (err) {
    return { ok: false, code: err?.code || '', error: formatFirebaseError(err, 'Could not create pending order.') }
  }
}

export async function verifyRazorpayPaymentCallable({
  orderId,
  razorpayPaymentId,
  razorpayOrderId,
  razorpaySignature,
}) {
  try {
    const fn = callBackend('verifyRazorpayPayment')
    const res = await fn({ orderId, razorpayPaymentId, razorpayOrderId, razorpaySignature })
    return { ok: true, result: res.data }
  } catch (err) {
    return { ok: false, code: err?.code || '', error: formatFirebaseError(err, 'Payment verification is pending. Do not retry payment yet.') }
  }
}

export async function verifyRazorpayFailureCallable({
  orderId,
  razorpayPaymentId,
  razorpayOrderId,
}) {
  try {
    const fn = callBackend('verifyRazorpayPaymentFailure')
    const res = await fn({ orderId, razorpayPaymentId, razorpayOrderId })
    return { ok: true, result: res.data }
  } catch (err) {
    return { ok: false, code: err?.code || '', error: formatFirebaseError(err, 'Could not verify payment failure status right now.') }
  }
}

// ---------- CUSTOMER ORDERS & TIMELINE (Read-Only) ----------
export async function fetchCustomerOrders(uid) {
  if (!isFirebaseConfigured() || !db || !uid) return { ok: false, orders: [] }
  try {
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc')
    )
    const snap = await getDocs(q)
    const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    return { ok: true, orders }
  } catch (err) {
    if (isMissingIndexError(err)) {
      recordIndexError('orders', ['userId ASC', 'createdAt DESC'], err?.message || '')
      // Safe fallback without composite index while friend updates firestore.indexes.json
      try {
        const fallbackQ = query(collection(db, 'orders'), where('userId', '==', uid))
        const snap = await getDocs(fallbackQ)
        const orders = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => {
            const ta = a.createdAt?.toMillis?.() || new Date(a.createdAt || 0).getTime()
            const tb = b.createdAt?.toMillis?.() || new Date(b.createdAt || 0).getTime()
            return tb - ta
          })
        return { ok: true, orders, usedIndexFallback: true }
      } catch (innerErr) {
        return { ok: false, orders: [], error: formatFirebaseError(innerErr) }
      }
    }
    return { ok: false, orders: [], error: formatFirebaseError(err) }
  }
}

export async function fetchOrderStatusHistory(orderId) {
  if (!db || !orderId) return { ok: false, history: [] }
  try {
    const snap = await getDocs(collection(db, 'orders', orderId, 'statusHistory'))
    const history = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() || new Date(a.createdAt || 0).getTime()
        const tb = b.createdAt?.toMillis?.() || new Date(b.createdAt || 0).getTime()
        return ta - tb
      })
    return { ok: true, history }
  } catch (err) {
    return { ok: false, history: [], error: formatFirebaseError(err) }
  }
}
