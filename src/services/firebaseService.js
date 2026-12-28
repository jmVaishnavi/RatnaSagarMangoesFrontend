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
const PRICING_KEY = 'kh_pricing_v1'
const ENQUIRIES_KEY = 'kh_enquiries_v1'
const ADMIN_SESSION_KEY = 'rs_admin_session_v1'

export const STORE_UPDATE_EVENT = 'rs-store-updated'

function notifyStoreUpdate() {
  try {
    window.dispatchEvent(new Event(STORE_UPDATE_EVENT))
  } catch {
    // Ignore non-browser environments
  }
}

export const DEFAULT_PRICING_CONFIG = {
  discountPercent: 0,
  discountLabel: 'Seasonal Orchard Offer',
  discountActive: false,
  varieties: {
    alphonso: {
      inStock: true,
      Pune: { Small: 650, Medium: 750, Large: 850 },
      Bangalore: { Small: 1000, Medium: 1100, Large: 1300 },
    },
    pairi: {
      inStock: true,
      Pune: { Small: 600, Medium: 700, Large: 800 },
      Bangalore: { Small: 920, Medium: 1020, Large: 1200 },
    },
    devgad: {
      inStock: true,
      Pune: { Small: 720, Medium: 820, Large: 940 },
      Bangalore: { Small: 1080, Medium: 1200, Large: 1400 },
    },
  },
  updatedAt: null,
}

function buildSeedOrders() {
  const now = Date.now()
  const day = 86400000
  return [
    {
      id: 'RS-842190',
      userId: 'seed_1',
      userName: 'Priya Kulkarni',
      userEmail: 'priya.k@example.com',
      district: 'Pune',
      address: {
        fullName: 'Priya Kulkarni',
        phone: '9823011223',
        street: '14 Prabhat Road, Deccan',
        landmark: 'Near Law College',
        city: 'Pune',
        pincode: '411004',
      },
      items: [
        { id: 'alphonso-Large-Pune', productId: 'alphonso', name: 'Alphonso', size: 'Large', subtitle: 'Large (210–230 g / fruit) · Pune', price: 850, quantity: 2 },
      ],
      subtotal: 1700,
      paymentMode: 'online',
      paymentMethod: 'UPI',
      paymentDetail: 'priya@okicici',
      paymentStatus: 'paid',
      transactionId: 'TXN44109812',
      status: 'placed',
      statusHistory: { placed: new Date(now - 2 * 3600000).toISOString(), shipped: null, delivered: null },
      feedback: null,
      createdAt: new Date(now - 2 * 3600000).toISOString(),
    },
    {
      id: 'RS-791044',
      userId: 'seed_2',
      userName: 'Rohan Deshpande',
      userEmail: 'rohan.d@example.com',
      district: 'Bangalore',
      address: {
        fullName: 'Rohan Deshpande',
        phone: '9900112233',
        street: '88 Indiranagar 100ft Rd',
        landmark: 'Opposite CMH Park',
        city: 'Bangalore',
        pincode: '560038',
      },
      items: [
        { id: 'devgad-Medium-Bangalore', productId: 'devgad', name: 'Devgad', size: 'Medium', subtitle: 'Medium (180–210 g / fruit) · Bangalore', price: 1200, quantity: 2 },
        { id: 'pairi-Small-Bangalore', productId: 'pairi', name: 'Pairi', size: 'Small', subtitle: 'Small (150–180 g / fruit) · Bangalore', price: 920, quantity: 1 },
      ],
      subtotal: 3320,
      paymentMode: 'online',
      paymentMethod: 'Card',
      paymentDetail: '•••• 4821',
      paymentStatus: 'paid',
      transactionId: 'TXN33908145',
      status: 'shipped',
      statusHistory: {
        placed: new Date(now - 2 * day).toISOString(),
        shipped: new Date(now - 1 * day).toISOString(),
        delivered: null,
      },
      feedback: null,
      createdAt: new Date(now - 2 * day).toISOString(),
    },
    {
      id: 'RS-654218',
      userId: 'seed_3',
      userName: 'Ananya Joshi',
      userEmail: 'ananya.j@example.com',
      district: 'Pune',
      address: {
        fullName: 'Ananya Joshi',
        phone: '9765400112',
        street: '22 Baner Pashan Link Rd',
        landmark: 'Behind Symbiosis',
        city: 'Pune',
        pincode: '411045',
      },
      items: [
        { id: 'alphonso-Medium-Pune', productId: 'alphonso', name: 'Alphonso', size: 'Medium', subtitle: 'Medium (180–210 g / fruit) · Pune', price: 750, quantity: 3 },
      ],
      subtotal: 2250,
      paymentMode: 'online',
      paymentMethod: 'Net Banking',
      paymentDetail: 'HDFC Bank',
      paymentStatus: 'paid',
      transactionId: 'TXN22876541',
      status: 'delivered',
      statusHistory: {
        placed: new Date(now - 6 * day).toISOString(),
        shipped: new Date(now - 5 * day).toISOString(),
        delivered: new Date(now - 3 * day).toISOString(),
      },
      feedback: {
        rating: 5,
        comment: 'Genuine Ratnagiri fragrance and zero carbide taste. Whole family loved it!',
        submittedAt: new Date(now - 2.5 * day).toISOString(),
      },
      createdAt: new Date(now - 6 * day).toISOString(),
    },
    {
      id: 'RS-612095',
      userId: 'seed_4',
      userName: 'Siddharth Rao',
      userEmail: 'sid.rao@example.com',
      district: 'Bangalore',
      address: {
        fullName: 'Siddharth Rao',
        phone: '9845099887',
        street: '41 Koramangala 4th Block',
        landmark: 'Near Sony Signal',
        city: 'Bangalore',
        pincode: '560034',
      },
      items: [
        { id: 'alphonso-Large-Bangalore', productId: 'alphonso', name: 'Alphonso', size: 'Large', subtitle: 'Large (210–230 g / fruit) · Bangalore', price: 1300, quantity: 1 },
      ],
      subtotal: 1300,
      paymentMode: 'online',
      paymentMethod: 'UPI',
      paymentDetail: 'sidrao@ybl',
      paymentStatus: 'paid',
      transactionId: 'TXN19874421',
      status: 'delivered',
      statusHistory: {
        placed: new Date(now - 8 * day).toISOString(),
        shipped: new Date(now - 7 * day).toISOString(),
        delivered: new Date(now - 5 * day).toISOString(),
      },
      feedback: {
        rating: 4,
        comment: 'Very sweet King size boxes, packed neatly without bruising.',
        submittedAt: new Date(now - 4 * day).toISOString(),
      },
      createdAt: new Date(now - 8 * day).toISOString(),
    },
    {
      id: 'RS-881204',
      userId: 'seed_5',
      userName: 'Neha Patwardhan',
      userEmail: 'neha.p@example.com',
      district: 'Pune',
      address: {
        fullName: 'Neha Patwardhan',
        phone: '9881234560',
        street: '9 Kothrud Paud Road',
        landmark: 'Near Ideal Colony',
        city: 'Pune',
        pincode: '411038',
      },
      items: [
        { id: 'pairi-Medium-Pune', productId: 'pairi', name: 'Pairi', size: 'Medium', subtitle: 'Medium (180–210 g / fruit) · Pune', price: 700, quantity: 2 },
      ],
      subtotal: 1400,
      paymentMode: 'online',
      paymentMethod: 'UPI',
      paymentDetail: 'neha@paytm',
      paymentStatus: 'paid',
      transactionId: 'TXN51200488',
      status: 'placed',
      statusHistory: { placed: new Date(now - 45 * 60000).toISOString(), shipped: null, delivered: null },
      feedback: null,
      createdAt: new Date(now - 45 * 60000).toISOString(),
    },
  ]
}

function buildSeedEnquiries() {
  const now = Date.now()
  return [
    {
      id: 'ENQ-1003',
      type: 'Corporate',
      name: 'Vikram Mehta',
      email: 'vikram@techspire.in',
      phone: '9822044556',
      city: 'Pune',
      message: 'Need 35 dozen Alphonso Medium boxes with custom company sleeve for client gifting.',
      status: 'new',
      note: '',
      createdAt: new Date(now - 3 * 3600000).toISOString(),
    },
    {
      id: 'ENQ-1002',
      type: 'Other city',
      name: 'Kavita Nair',
      email: 'kavita.nair@example.com',
      phone: '9819088776',
      city: 'Mumbai',
      message: 'Do you ship 4 dozen Devgad Hapus to Bandra West, Mumbai?',
      status: 'contacted',
      note: 'Shared courier quote over WhatsApp.',
      createdAt: new Date(now - 28 * 3600000).toISOString(),
    },
    {
      id: 'ENQ-1001',
      type: 'Contact',
      name: 'Aditya Shinde',
      email: 'aditya.s@example.com',
      phone: '9764011998',
      city: 'Pune',
      message: 'Interested in wedding gift hampers (approx 18 dozen mixed Alphonso & Pairi).',
      status: 'resolved',
      note: 'Confirmed offline order with Ved Lele.',
      createdAt: new Date(now - 4 * 86400000).toISOString(),
    },
  ]
}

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
    const sessionUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: '',
      defaultAddress: '',
      defaultCity: 'Pune',
      pincode: '',
    }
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
    const sessionUser = {
      id: match.id,
      name: match.name,
      email: match.email,
      phone: match.phone || '',
      defaultAddress: match.defaultAddress || '',
      defaultCity: match.defaultCity || 'Pune',
      pincode: match.pincode || '',
    }
    writeJSON(SESSION_KEY, sessionUser)
    return { ok: true, user: sessionUser }
  },

  async updateProfile({ userId, name, phone, defaultAddress, defaultCity, pincode }) {
    const cleanName = (name || '').trim()
    const cleanPhone = (phone || '').trim()
    const cleanAddress = (defaultAddress || '').trim()
    const cleanCity = defaultCity || 'Pune'
    const cleanPincode = (pincode || '').trim()

    if (cleanName.length < 2) {
      return { ok: false, error: 'Please enter a valid full name (at least 2 characters).' }
    }

    // FIREBASE_CONNECT:
    // if (auth?.currentUser) {
    //   await updateProfile(auth.currentUser, { displayName: cleanName })
    // }
    // if (db && userId) {
    //   await updateDoc(doc(db, 'users', userId), {
    //     name: cleanName, phone: cleanPhone, defaultAddress: cleanAddress,
    //     defaultCity: cleanCity, pincode: cleanPincode, updatedAt: serverTimestamp(),
    //   })
    // }

    const users = readJSON(USERS_KEY, [])
    let updatedUser = null
    const nextUsers = users.map((u) => {
      if (u.id === userId) {
        updatedUser = {
          ...u,
          name: cleanName,
          phone: cleanPhone,
          defaultAddress: cleanAddress,
          defaultCity: cleanCity,
          pincode: cleanPincode,
        }
        return updatedUser
      }
      return u
    })
    writeJSON(USERS_KEY, nextUsers)

    const currentSession = readJSON(SESSION_KEY, {}) || {}
    const sessionUser = {
      ...currentSession,
      id: updatedUser?.id || currentSession.id || userId,
      name: cleanName,
      email: updatedUser?.email || currentSession.email || '',
      phone: cleanPhone,
      defaultAddress: cleanAddress,
      defaultCity: cleanCity,
      pincode: cleanPincode,
    }
    writeJSON(SESSION_KEY, sessionUser)
    return { ok: true, user: sessionUser }
  },

  async changePassword({ userId, currentPassword, newPassword }) {
    if (!currentPassword) {
      return { ok: false, error: 'Please enter your current password.' }
    }
    if (!newPassword || newPassword.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters long.' }
    }
    if (currentPassword === newPassword) {
      return { ok: false, error: 'New password must be different from your current password.' }
    }

    // FIREBASE_CONNECT:
    // if (auth?.currentUser) {
    //   const cred = EmailAuthProvider.credential(auth.currentUser.email, currentPassword)
    //   await reauthenticateWithCredential(auth.currentUser, cred)
    //   await updatePassword(auth.currentUser, newPassword)
    //   return { ok: true }
    // }

    const users = readJSON(USERS_KEY, [])
    const target = users.find((u) => u.id === userId)
    if (!target) {
      return { ok: false, error: 'Account not found. Please log in again.' }
    }
    if (target.password !== currentPassword) {
      return { ok: false, error: 'Your current password is incorrect.' }
    }
    const nextUsers = users.map((u) =>
      u.id === userId ? { ...u, password: newPassword } : u
    )
    writeJSON(USERS_KEY, nextUsers)
    return { ok: true }
  },

  async deleteAccount(userId) {
    // FIREBASE_CONNECT:
    // if (auth?.currentUser) await deleteUser(auth.currentUser)
    const users = readJSON(USERS_KEY, [])
    writeJSON(
      USERS_KEY,
      users.filter((u) => u.id !== userId)
    )
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      // Ignore
    }
    return { ok: true }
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
  _ensureSeed() {
    const existing = readJSON(ORDERS_KEY, null)
    if (!Array.isArray(existing) || existing.length === 0) {
      const seeded = buildSeedOrders()
      writeJSON(ORDERS_KEY, seeded)
      return seeded
    }
    return existing
  },

  getAllOrders() {
    return this._ensureSeed()
  },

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
    notifyStoreUpdate()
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
    notifyStoreUpdate()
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
    notifyStoreUpdate()
    return { ok: true, order: updated.find((o) => o.id === orderId) }
  },
}

// ---------- PRICING & DISCOUNTS (Admin -> Live User Storefront) ----------
export const pricingService = {
  getConfig() {
    const saved = readJSON(PRICING_KEY, null)
    if (!saved || !saved.varieties) return DEFAULT_PRICING_CONFIG
    return {
      ...DEFAULT_PRICING_CONFIG,
      ...saved,
      varieties: {
        alphonso: {
          ...DEFAULT_PRICING_CONFIG.varieties.alphonso,
          ...(saved.varieties.alphonso || {}),
          Pune: { ...DEFAULT_PRICING_CONFIG.varieties.alphonso.Pune, ...(saved.varieties.alphonso?.Pune || {}) },
          Bangalore: { ...DEFAULT_PRICING_CONFIG.varieties.alphonso.Bangalore, ...(saved.varieties.alphonso?.Bangalore || {}) },
        },
        pairi: {
          ...DEFAULT_PRICING_CONFIG.varieties.pairi,
          ...(saved.varieties.pairi || {}),
          Pune: { ...DEFAULT_PRICING_CONFIG.varieties.pairi.Pune, ...(saved.varieties.pairi?.Pune || {}) },
          Bangalore: { ...DEFAULT_PRICING_CONFIG.varieties.pairi.Bangalore, ...(saved.varieties.pairi?.Bangalore || {}) },
        },
        devgad: {
          ...DEFAULT_PRICING_CONFIG.varieties.devgad,
          ...(saved.varieties.devgad || {}),
          Pune: { ...DEFAULT_PRICING_CONFIG.varieties.devgad.Pune, ...(saved.varieties.devgad?.Pune || {}) },
          Bangalore: { ...DEFAULT_PRICING_CONFIG.varieties.devgad.Bangalore, ...(saved.varieties.devgad?.Bangalore || {}) },
        },
      },
    }
  },

  async saveConfig(nextConfig) {
    // FIREBASE_CONNECT:
    // if (db) {
    //   await setDoc(doc(db, 'settings', 'pricing'), { ...nextConfig, updatedAt: serverTimestamp() })
    // }
    const payload = {
      ...nextConfig,
      discountPercent: Math.max(0, Math.min(50, Math.round(Number(nextConfig.discountPercent) || 0))),
      updatedAt: new Date().toISOString(),
    }
    writeJSON(PRICING_KEY, payload)
    notifyStoreUpdate()
    return { ok: true, config: payload }
  },

  async resetConfig() {
    writeJSON(PRICING_KEY, { ...DEFAULT_PRICING_CONFIG, updatedAt: new Date().toISOString() })
    notifyStoreUpdate()
    return { ok: true, config: this.getConfig() }
  },
}

// ---------- ENQUIRIES (Contact, Corporate & Other-City Requests) ----------
export const enquiryService = {
  _ensureSeed() {
    const existing = readJSON(ENQUIRIES_KEY, null)
    if (!Array.isArray(existing)) {
      const seeded = buildSeedEnquiries()
      writeJSON(ENQUIRIES_KEY, seeded)
      return seeded
    }
    return existing
  },

  getAll() {
    return this._ensureSeed()
  },

  async create({ type = 'Contact', name, email, phone = '', city = '', message }) {
    const entry = {
      id: `ENQ-${Math.floor(1000 + Math.random() * 9000)}`,
      type,
      name: (name || '').trim(),
      email: (email || '').trim(),
      phone: (phone || '').trim(),
      city: (city || '').trim(),
      message: (message || '').trim(),
      status: 'new', // 'new' | 'contacted' | 'resolved'
      note: '',
      createdAt: new Date().toISOString(),
    }
    // FIREBASE_CONNECT:
    // if (db) await addDoc(collection(db, 'enquiries'), { ...entry, createdAt: serverTimestamp() })
    const current = this._ensureSeed()
    writeJSON(ENQUIRIES_KEY, [entry, ...current])
    notifyStoreUpdate()
    return { ok: true, enquiry: entry }
  },

  async update(id, patch) {
    const current = this._ensureSeed()
    const next = current.map((e) => (e.id === id ? { ...e, ...patch } : e))
    writeJSON(ENQUIRIES_KEY, next)
    notifyStoreUpdate()
    return { ok: true, enquiry: next.find((e) => e.id === id) }
  },

  async remove(id) {
    const current = this._ensureSeed()
    writeJSON(ENQUIRIES_KEY, current.filter((e) => e.id !== id))
    notifyStoreUpdate()
    return { ok: true }
  },
}

// ---------- ADMIN AUTH (Separate from customer login session) ----------
export const adminAuthService = {
  getSession() {
    return readJSON(ADMIN_SESSION_KEY, null)
  },

  async login({ email, password }) {
    const cleanEmail = (email || '').trim().toLowerCase()
    // FIREBASE_CONNECT: Check custom claim `admin: true` or `admins/{uid}` doc in Firestore.
    if (cleanEmail === 'admin@ratnasagar.in' && password === 'admin123') {
      const admin = {
        id: 'admin_ratnasagar',
        name: 'Ved & Aryan (Admin)',
        email: cleanEmail,
        role: 'owner',
      }
      writeJSON(ADMIN_SESSION_KEY, admin)
      return { ok: true, admin }
    }
    return { ok: false, error: 'Invalid admin credentials. Demo: admin@ratnasagar.in / admin123' }
  },

  async logout() {
    try {
      localStorage.removeItem(ADMIN_SESSION_KEY)
    } catch {
      // Ignore
    }
  },
}
