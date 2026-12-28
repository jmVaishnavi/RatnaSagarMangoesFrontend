/**
 * Unified Auth, Cart & Orders Service Layer (Firebase-Ready Adapter)
 *
 * Currently backed by localStorage so the entire app works immediately out of the box.
 * Once you run `npm install firebase` and fill your keys in `.env` / `src/config/firebase.js`,
 * uncomment the `FIREBASE_CONNECT` blocks below to switch seamlessly to Firebase Auth & Firestore.
 */
import { isFirebaseConfigured } from '../config/firebase'

const USERS_KEY = 'kh_users_v1'
const SESSION_KEY = 'kh_session_v1'
const CART_KEY = 'kh_cart_v1'
const ORDERS_KEY = 'kh_orders_v1'

/*
// FIREBASE_CONNECT: Uncomment after `npm install firebase`
import { initializeApp } from 'firebase/app'
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  query,
  where,
  orderBy,
  collection,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { firebaseConfig } from '../config/firebase'

const app = isFirebaseConfigured() ? initializeApp(firebaseConfig) : null
export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null
*/

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

export const ORDER_STATUSES = ['placed', 'shipped', 'delivered']

export const backendStatus = {
  provider: isFirebaseConfigured() ? 'firebase-ready' : 'local-demo',
  isFirebaseConfigured: isFirebaseConfigured(),
}

// ---------- AUTH ----------
export const authService = {
  getSession() {
    return readJSON(SESSION_KEY, null)
  },

  async signup({ name, email, password }) {
    const cleanName = name.trim()
    const cleanEmail = email.trim().toLowerCase()

    // FIREBASE_CONNECT:
    // if (auth && db) {
    //   const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password)
    //   await updateProfile(cred.user, { displayName: cleanName })
    //   await setDoc(doc(db, 'users', cred.user.uid), {
    //     name: cleanName, email: cleanEmail, createdAt: serverTimestamp()
    //   })
    //   return { ok: true, user: { id: cred.user.uid, name: cleanName, email: cleanEmail } }
    // }

    const users = readJSON(USERS_KEY, [])
    if (users.some((u) => u.email === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists. Try logging in.' }
    }
    const newUser = {
      id: `u_${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      password, // Local demo only — replaced by Firebase Auth once connected
      createdAt: new Date().toISOString(),
    }
    writeJSON(USERS_KEY, [...users, newUser])
    const sessionUser = { id: newUser.id, name: newUser.name, email: newUser.email }
    writeJSON(SESSION_KEY, sessionUser)
    return { ok: true, user: sessionUser }
  },

  async login({ email, password }) {
    const cleanEmail = email.trim().toLowerCase()

    // FIREBASE_CONNECT:
    // if (auth) {
    //   const cred = await signInWithEmailAndPassword(auth, cleanEmail, password)
    //   return { ok: true, user: { id: cred.user.uid, name: cred.user.displayName || cleanEmail, email: cleanEmail } }
    // }

    const users = readJSON(USERS_KEY, [])
    const match = users.find((u) => u.email === cleanEmail)
    if (!match || match.password !== password) {
      return { ok: false, error: 'Invalid email or password. Need an account? Sign up first.' }
    }
    const sessionUser = { id: match.id, name: match.name, email: match.email }
    writeJSON(SESSION_KEY, sessionUser)
    return { ok: true, user: sessionUser }
  },

  async logout() {
    // FIREBASE_CONNECT:
    // if (auth) await signOut(auth)
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      // Ignore
    }
  },
}

// ---------- CART ----------
export const cartService = {
  load(userId = null) {
    const key = userId ? `${CART_KEY}_${userId}` : CART_KEY
    return readJSON(key, [])
  },

  async save(items, userId = null) {
    // FIREBASE_CONNECT:
    // if (db && userId) {
    //   await setDoc(doc(db, 'carts', userId), { items, updatedAt: serverTimestamp() })
    // }
    const key = userId ? `${CART_KEY}_${userId}` : CART_KEY
    writeJSON(key, items)
  },
}

// ---------- ORDERS (Firebase Firestore Ready) ----------
export const orderService = {
  getOrders(userId = null) {
    const all = readJSON(ORDERS_KEY, [])
    if (!userId) return all
    return all.filter((o) => o.userId === userId)
  },

  async placeOrder({ user, items, subtotal, district, address, paymentMethod, paymentDetail }) {
    const now = new Date().toISOString()
    const order = {
      id: `RS-${Math.floor(100000 + Math.random() * 900000)}`,
      userId: user?.id || 'guest',
      userName: address?.fullName || user?.name || '',
      userEmail: user?.email || '',
      district,
      address,
      items,
      subtotal,
      paymentMode: 'online',
      paymentMethod, // 'UPI' | 'Card' | 'Net Banking'
      paymentDetail: paymentDetail || '',
      paymentStatus: 'paid',
      transactionId: `TXN${Date.now().toString().slice(-8)}`,
      status: 'placed', // 'placed' | 'shipped' | 'delivered'
      statusHistory: {
        placed: now,
        shipped: null,
        delivered: null,
      },
      feedback: null,
      createdAt: now,
    }

    // FIREBASE_CONNECT:
    // if (db) {
    //   const ref = await addDoc(collection(db, 'orders'), { ...order, createdAt: serverTimestamp() })
    //   return { ok: true, order: { ...order, id: ref.id } }
    // }

    const existing = readJSON(ORDERS_KEY, [])
    writeJSON(ORDERS_KEY, [order, ...existing])
    return { ok: true, order }
  },

  async updateStatus(orderId, nextStatus) {
    if (!ORDER_STATUSES.includes(nextStatus)) {
      return { ok: false, error: 'Invalid order status.' }
    }
    const now = new Date().toISOString()

    // FIREBASE_CONNECT:
    // if (db) {
    //   await updateDoc(doc(db, 'orders', orderId), {
    //     status: nextStatus,
    //     [`statusHistory.${nextStatus}`]: now,
    //   })
    // }

    const all = readJSON(ORDERS_KEY, [])
    const updated = all.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status: nextStatus,
            statusHistory: { ...(o.statusHistory || {}), [nextStatus]: now },
          }
        : o
    )
    writeJSON(ORDERS_KEY, updated)
    return { ok: true, order: updated.find((o) => o.id === orderId) }
  },

  async submitFeedback(orderId, { rating, comment }) {
    const entry = {
      rating,
      comment: comment.trim(),
      submittedAt: new Date().toISOString(),
    }

    // FIREBASE_CONNECT:
    // if (db) {
    //   await updateDoc(doc(db, 'orders', orderId), { feedback: entry })
    // }

    const all = readJSON(ORDERS_KEY, [])
    const updated = all.map((o) => (o.id === orderId ? { ...o, feedback: entry } : o))
    writeJSON(ORDERS_KEY, updated)
    return { ok: true, order: updated.find((o) => o.id === orderId) }
  },
}
