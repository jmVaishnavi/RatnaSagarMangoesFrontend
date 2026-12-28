/**
 * Unified Auth, Cart, Orders, Locations, Inventory, Shipping, Settings & Audit Service Layer
 * (Firebase-Ready Adapter — RatnaSagar V2 Architecture v1.1)
 *
 * Currently backed by localStorage so the entire storefront & admin console work out of the box.
 * Once you run `npm install firebase` and fill your keys in `.env` / `src/config/firebase.js`,
 * uncomment the `FIREBASE_CONNECT` blocks below to switch seamlessly to Firebase Auth & Firestore.
 */
import { isFirebaseConfigured } from '../config/firebase'
import { MANGO_SIZES, PRODUCTS } from '../data/products'
import { rupeesToPaise } from '../utils/money'

const USERS_KEY = 'kh_users_v1'
const SESSION_KEY = 'kh_session_v1'
const CART_KEY = 'kh_cart_v1'
const ORDERS_KEY = 'kh_orders_v1'
const PRICING_KEY = 'kh_pricing_v1'
const ENQUIRIES_KEY = 'kh_enquiries_v1'
const ADMIN_SESSION_KEY = 'rs_admin_session_v1'

// New V2 collection keys
const LOCATIONS_KEY = 'rs_locations_v2'
const SERVICE_AREAS_KEY = 'rs_service_areas_v2'
const SHIPPING_RULES_KEY = 'rs_shipping_rules_v2'
const INVENTORY_KEY = 'kh_inventory_v1'
const SETTINGS_KEY = 'rs_admin_settings_v2'
const AUDIT_LOGS_KEY = 'rs_admin_logs_v2'
const ADDRESSES_KEY_PREFIX = 'rs_addresses_v2_'
const ADMIN_USERS_KEY = 'rs_admin_users_v2'
const CATALOGUE_KEY = 'rs_catalogue_v2'

export const STORE_UPDATE_EVENT = 'rs-store-updated'

function notifyStoreUpdate() {
  try {
    window.dispatchEvent(new Event(STORE_UPDATE_EVENT))
  } catch {
    // Ignore non-browser environments
  }
}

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

export const V2_ORDER_STATUSES = [
  'pending_payment',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'expired',
  'needs_review',
]

export const V2_STATUS_META = {
  pending_payment: {
    label: 'Pending Payment',
    customerLabel: 'Payment Pending',
    customerStep: 0,
    badgeClass: 'bg-[#FEF3D6] text-[#8C5208] border-[#E8AB37]/50',
  },
  placed: {
    label: 'Order Placed',
    customerLabel: 'Order Placed',
    customerStep: 0,
    badgeClass: 'bg-[#F4D8CC] text-[#9E2711] border-[#C97A16]/30',
  },
  confirmed: {
    label: 'Confirmed',
    customerLabel: 'Order Placed',
    customerStep: 0,
    badgeClass: 'bg-[#F4D8CC] text-[#9E2711] border-[#C97A16]/30',
  },
  processing: {
    label: 'Processing / Packing',
    customerLabel: 'Order Placed',
    customerStep: 0,
    badgeClass: 'bg-[#EFE6D5] text-[#6B3E26] border-[#B89572]/50',
  },
  shipped: {
    label: 'Order Shipped',
    customerLabel: 'Order Shipped',
    customerStep: 1,
    badgeClass: 'bg-[#FEF3D6] text-[#8C5208] border-[#E8AB37]/50',
  },
  delivered: {
    label: 'Order Delivered',
    customerLabel: 'Order Delivered',
    customerStep: 2,
    badgeClass: 'bg-[#E1EAE0] text-[#234B26] border-[#234B26]/25',
  },
  cancelled: {
    label: 'Cancelled',
    customerLabel: 'Cancelled',
    customerStep: -1,
    badgeClass: 'bg-[#F4D8CC] text-[#7D1E0C] border-[#9E2711]/40',
  },
  expired: {
    label: 'Expired',
    customerLabel: 'Reservation Expired',
    customerStep: -1,
    badgeClass: 'bg-[#EBE7DC] text-[#66584D] border-[#D6CEBF]',
  },
  needs_review: {
    label: 'Needs Review',
    customerLabel: 'Under Review',
    customerStep: 0,
    badgeClass: 'bg-[#FCE8D5] text-[#9E2711] border-[#C97A16]/50',
  },
}

export function normalizeOrderStatus(status) {
  if (!status) return 'confirmed'
  if (status === 'placed') return 'confirmed'
  return status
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

const DEFAULT_LOCATIONS = [
  {
    id: 'Pune',
    name: 'Pune',
    code: 'PNQ',
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    contactNumber: '+91 7620864696',
    isActive: true,
    sortOrder: 1,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'Bangalore',
    name: 'Bangalore',
    code: 'BLR',
    city: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
    contactNumber: '+91 8806509523',
    isActive: true,
    sortOrder: 2,
    updatedAt: new Date().toISOString(),
  },
]

const DEFAULT_SERVICE_AREAS = [
  { pincode: '411001', city: 'Pune', state: 'Maharashtra', locationId: 'Pune', isServiceable: true },
  { pincode: '411004', city: 'Pune', state: 'Maharashtra', locationId: 'Pune', isServiceable: true },
  { pincode: '411007', city: 'Pune', state: 'Maharashtra', locationId: 'Pune', isServiceable: true },
  { pincode: '411014', city: 'Pune', state: 'Maharashtra', locationId: 'Pune', isServiceable: true },
  { pincode: '411038', city: 'Pune', state: 'Maharashtra', locationId: 'Pune', isServiceable: true },
  { pincode: '411045', city: 'Pune', state: 'Maharashtra', locationId: 'Pune', isServiceable: true },
  { pincode: '412101', city: 'Pune', state: 'Maharashtra', locationId: 'Pune', isServiceable: true },
  { pincode: '560001', city: 'Bangalore', state: 'Karnataka', locationId: 'Bangalore', isServiceable: true },
  { pincode: '560034', city: 'Bangalore', state: 'Karnataka', locationId: 'Bangalore', isServiceable: true },
  { pincode: '560038', city: 'Bangalore', state: 'Karnataka', locationId: 'Bangalore', isServiceable: true },
  { pincode: '560066', city: 'Bangalore', state: 'Karnataka', locationId: 'Bangalore', isServiceable: true },
  { pincode: '560076', city: 'Bangalore', state: 'Karnataka', locationId: 'Bangalore', isServiceable: true },
  { pincode: '560102', city: 'Bangalore', state: 'Karnataka', locationId: 'Bangalore', isServiceable: true },
]

const DEFAULT_SHIPPING_RULES = {
  Pune: {
    locationId: 'Pune',
    flatFee: 60,
    freeShippingThreshold: 2000,
    isActive: true,
    note: 'Direct crate dispatch inside Pune municipal limits',
    updatedAt: new Date().toISOString(),
  },
  Bangalore: {
    locationId: 'Bangalore',
    flatFee: 90,
    freeShippingThreshold: 2500,
    isActive: true,
    note: 'Air/surface chilled crate dispatch to Bangalore',
    updatedAt: new Date().toISOString(),
  },
}

const DEFAULT_SETTINGS = {
  currency: 'INR',
  lowStockThreshold: 15,
  reservationMinutes: 20,
  maxQtyPerOrder: 20,
  bulkContactPhone: '+91 7620864696',
  bulkContactEmail: 'ratnasagarmangoes@gmail.com',
  supportEmail: 'ratnasagarmangoes@gmail.com',
  checkoutEnabled: true,
  maintenanceNote: '',
  updatedAt: null,
}

const DEFAULT_ADMIN_USERS = [
  {
    id: 'admin_ratnasagar',
    name: 'Ved & Aryan (Owner)',
    email: 'admin@ratnasagar.in',
    role: 'owner',
    isActive: true,
    emailVerified: true,
    addedAt: '2026-01-10T09:00:00.000Z',
  },
]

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
        { id: 'alphonso-Large-Pune', productId: 'alphonso', name: 'Alphonso', size: 'Large', subtitle: 'Large (210–230 g / fruit) · Pune', price: 850, originalPrice: 850, quantity: 2 },
      ],
      subtotal: 1700,
      subtotalPaise: 170000,
      originalSubtotal: 1700,
      discountSavings: 0,
      shippingFee: 60,
      shippingFeePaise: 6000,
      totalAmount: 1760,
      totalAmountPaise: 176000,
      paymentMode: 'online',
      paymentMethod: 'UPI',
      paymentDetail: 'priya@okicici',
      paymentStatus: 'captured',
      transactionId: 'TXN44109812',
      refundStatus: 'none',
      refundAmount: 0,
      refundId: '',
      refundNote: '',
      courier: '',
      trackingId: '',
      status: 'placed',
      v2Status: 'confirmed',
      stockRestored: false,
      statusHistory: { placed: new Date(now - 2 * 3600000).toISOString(), shipped: null, delivered: null },
      statusLog: [
        {
          event: 'confirmed',
          label: 'Order Confirmed',
          actor: 'System / Razorpay Capture',
          actorRole: 'system',
          timestamp: new Date(now - 2 * 3600000).toISOString(),
          note: 'Online payment captured via UPI (priya@okicici).',
        },
      ],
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
        { id: 'devgad-Medium-Bangalore', productId: 'devgad', name: 'Devgad', size: 'Medium', subtitle: 'Medium (180–210 g / fruit) · Bangalore', price: 1200, originalPrice: 1200, quantity: 2 },
        { id: 'pairi-Small-Bangalore', productId: 'pairi', name: 'Pairi', size: 'Small', subtitle: 'Small (150–180 g / fruit) · Bangalore', price: 920, originalPrice: 920, quantity: 1 },
      ],
      subtotal: 3320,
      subtotalPaise: 332000,
      originalSubtotal: 3320,
      discountSavings: 0,
      shippingFee: 0,
      shippingFeePaise: 0,
      totalAmount: 3320,
      totalAmountPaise: 332000,
      paymentMode: 'online',
      paymentMethod: 'Card',
      paymentDetail: '•••• 4821',
      paymentStatus: 'captured',
      transactionId: 'TXN33908145',
      refundStatus: 'none',
      refundAmount: 0,
      refundId: '',
      refundNote: '',
      courier: 'BlueDart Surface',
      trackingId: 'BD778219044IN',
      status: 'shipped',
      v2Status: 'shipped',
      stockRestored: false,
      statusHistory: {
        placed: new Date(now - 2 * day).toISOString(),
        shipped: new Date(now - 1 * day).toISOString(),
        delivered: null,
      },
      statusLog: [
        {
          event: 'confirmed',
          label: 'Order Confirmed',
          actor: 'System / Razorpay Capture',
          actorRole: 'system',
          timestamp: new Date(now - 2 * day).toISOString(),
          note: 'Online payment captured via Card (•••• 4821).',
        },
        {
          event: 'shipped',
          label: 'Order Shipped',
          actor: 'Ved & Aryan (Admin)',
          actorRole: 'owner',
          timestamp: new Date(now - 1 * day).toISOString(),
          note: 'Dispatched via BlueDart Surface · AWB BD778219044IN',
        },
      ],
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
        { id: 'alphonso-Medium-Pune', productId: 'alphonso', name: 'Alphonso', size: 'Medium', subtitle: 'Medium (180–210 g / fruit) · Pune', price: 750, originalPrice: 750, quantity: 3 },
      ],
      subtotal: 2250,
      subtotalPaise: 225000,
      originalSubtotal: 2250,
      discountSavings: 0,
      shippingFee: 0,
      shippingFeePaise: 0,
      totalAmount: 2250,
      totalAmountPaise: 225000,
      paymentMode: 'online',
      paymentMethod: 'Net Banking',
      paymentDetail: 'HDFC Bank',
      paymentStatus: 'captured',
      transactionId: 'TXN22876541',
      refundStatus: 'none',
      refundAmount: 0,
      refundId: '',
      refundNote: '',
      courier: 'RatnaSagar Direct Van',
      trackingId: 'RS-PNQ-4091',
      status: 'delivered',
      v2Status: 'delivered',
      stockRestored: false,
      statusHistory: {
        placed: new Date(now - 6 * day).toISOString(),
        shipped: new Date(now - 5 * day).toISOString(),
        delivered: new Date(now - 3 * day).toISOString(),
      },
      statusLog: [
        {
          event: 'confirmed',
          label: 'Order Confirmed',
          actor: 'System / Razorpay Capture',
          actorRole: 'system',
          timestamp: new Date(now - 6 * day).toISOString(),
          note: 'Online payment captured via HDFC Net Banking.',
        },
        {
          event: 'shipped',
          label: 'Order Shipped',
          actor: 'Ved & Aryan (Admin)',
          actorRole: 'owner',
          timestamp: new Date(now - 5 * day).toISOString(),
          note: 'Loaded onto Pune morning route.',
        },
        {
          event: 'delivered',
          label: 'Order Delivered',
          actor: 'Ved & Aryan (Admin)',
          actorRole: 'owner',
          timestamp: new Date(now - 3 * day).toISOString(),
          note: 'Handed over in good condition.',
        },
      ],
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
        { id: 'alphonso-Large-Bangalore', productId: 'alphonso', name: 'Alphonso', size: 'Large', subtitle: 'Large (210–230 g / fruit) · Bangalore', price: 1300, originalPrice: 1300, quantity: 1 },
      ],
      subtotal: 1300,
      subtotalPaise: 130000,
      originalSubtotal: 1300,
      discountSavings: 0,
      shippingFee: 90,
      shippingFeePaise: 9000,
      totalAmount: 1390,
      totalAmountPaise: 139000,
      paymentMode: 'online',
      paymentMethod: 'UPI',
      paymentDetail: 'sidrao@ybl',
      paymentStatus: 'captured',
      transactionId: 'TXN19874421',
      refundStatus: 'none',
      refundAmount: 0,
      refundId: '',
      refundNote: '',
      courier: 'Delhivery Express',
      trackingId: 'DLV5510922',
      status: 'delivered',
      v2Status: 'delivered',
      stockRestored: false,
      statusHistory: {
        placed: new Date(now - 8 * day).toISOString(),
        shipped: new Date(now - 7 * day).toISOString(),
        delivered: new Date(now - 5 * day).toISOString(),
      },
      statusLog: [
        {
          event: 'confirmed',
          label: 'Order Confirmed',
          actor: 'System / Razorpay Capture',
          actorRole: 'system',
          timestamp: new Date(now - 8 * day).toISOString(),
          note: 'Online payment captured via UPI.',
        },
        {
          event: 'delivered',
          label: 'Order Delivered',
          actor: 'Ved & Aryan (Admin)',
          actorRole: 'owner',
          timestamp: new Date(now - 5 * day).toISOString(),
          note: 'Delivered safely.',
        },
      ],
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
        { id: 'pairi-Medium-Pune', productId: 'pairi', name: 'Pairi', size: 'Medium', subtitle: 'Medium (180–210 g / fruit) · Pune', price: 700, originalPrice: 700, quantity: 2 },
      ],
      subtotal: 1400,
      subtotalPaise: 140000,
      originalSubtotal: 1400,
      discountSavings: 0,
      shippingFee: 60,
      shippingFeePaise: 6000,
      totalAmount: 1460,
      totalAmountPaise: 146000,
      paymentMode: 'online',
      paymentMethod: 'UPI',
      paymentDetail: 'neha@paytm',
      paymentStatus: 'captured',
      transactionId: 'TXN51200488',
      refundStatus: 'none',
      refundAmount: 0,
      refundId: '',
      refundNote: '',
      courier: '',
      trackingId: '',
      status: 'placed',
      v2Status: 'processing',
      stockRestored: false,
      statusHistory: { placed: new Date(now - 45 * 60000).toISOString(), shipped: null, delivered: null },
      statusLog: [
        {
          event: 'confirmed',
          label: 'Order Confirmed',
          actor: 'System / Razorpay Capture',
          actorRole: 'system',
          timestamp: new Date(now - 45 * 60000).toISOString(),
          note: 'Online payment captured via Paytm UPI.',
        },
        {
          event: 'processing',
          label: 'Processing / Packing',
          actor: 'Ved & Aryan (Admin)',
          actorRole: 'owner',
          timestamp: new Date(now - 20 * 60000).toISOString(),
          note: 'Grading Pairi crates in hay cushion boxes.',
        },
      ],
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

function buildSeedInventory() {
  const inv = {}
  const now = new Date().toISOString()
  DEFAULT_LOCATIONS.forEach((loc) => {
    PRODUCTS.forEach((product) => {
      MANGO_SIZES.forEach((size) => {
        const key = `${loc.id}_${product.id}_${size}`
        const physicalStock =
          product.id === 'devgad' && size === 'Large'
            ? 12
            : size === 'Medium'
              ? 85
              : 55
        inv[key] = {
          locationId: loc.id,
          productId: product.id,
          size,
          catalogItemId: key,
          physicalStock,
          reservedStock: 0,
          lowStockThreshold: 15,
          isActive: true,
          updatedAt: now,
        }
      })
    })
  })
  return inv
}

export const backendStatus = {
  provider: isFirebaseConfigured() ? 'firebase-ready' : 'local-demo',
  isFirebaseConfigured: isFirebaseConfigured(),
}

// ---------- APPEND-ONLY AUDIT LOG (adminLogs/{logId}) ----------
export const auditLogService = {
  getAll() {
    return readJSON(AUDIT_LOGS_KEY, [])
  },

  append({ action, target = '', location = 'all', oldValue = null, newValue = null, actor = null, note = '' }) {
    const entry = {
      id: `LOG-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
      action,
      target,
      location,
      oldValue,
      newValue,
      note,
      actorUid: actor?.id || 'admin_ratnasagar',
      actorName: actor?.name || 'Verified Admin',
      actorEmail: actor?.email || 'admin@ratnasagar.in',
      actorRole: actor?.role || 'owner',
      timestamp: new Date().toISOString(),
    }
    // FIREBASE_CONNECT:
    // Written atomically inside Python Cloud Functions for important business mutations.
    const list = readJSON(AUDIT_LOGS_KEY, [])
    writeJSON(AUDIT_LOGS_KEY, [entry, ...list].slice(0, 500))
    notifyStoreUpdate()
    return entry
  },
}

// ---------- AUTH ----------
export const authService = {
  getSession() {
    return readJSON(SESSION_KEY, null)
  },

  async signup({ name, email, password }) {
    const cleanName = name.trim()
    const cleanEmail = email.trim().toLowerCase()

    // FIREBASE_CONNECT: createUserWithEmailAndPassword + sendEmailVerification + setDoc(users/{uid})
    const users = readJSON(USERS_KEY, [])
    if (users.some((u) => u.email === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists. Try logging in.' }
    }
    const newUser = {
      id: `u_${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      password, // Local demo only — replaced by Firebase Auth once connected
      emailVerified: true,
      createdAt: new Date().toISOString(),
    }
    writeJSON(USERS_KEY, [...users, newUser])
    const sessionUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      emailVerified: true,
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

    // FIREBASE_CONNECT: signInWithEmailAndPassword
    const users = readJSON(USERS_KEY, [])
    const match = users.find((u) => u.email === cleanEmail)
    if (!match || match.password !== password) {
      return { ok: false, error: 'Invalid email or password. Need an account? Sign up first.' }
    }
    const sessionUser = {
      id: match.id,
      name: match.name,
      email: match.email,
      emailVerified: match.emailVerified !== false,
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
    const users = readJSON(USERS_KEY, [])
    writeJSON(USERS_KEY, users.filter((u) => u.id !== userId))
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      // Ignore
    }
    return { ok: true }
  },

  async logout() {
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      // Ignore
    }
  },
}

// ---------- SAVED ADDRESSES (users/{uid}/addresses/{addressId}) ----------
export const addressesService = {
  getAll(userId) {
    if (!userId) return []
    const list = readJSON(`${ADDRESSES_KEY_PREFIX}${userId}`, [])
    return Array.isArray(list) ? list : []
  },

  save(userId, addr) {
    if (!userId) return { ok: false, error: 'User not signed in.' }
    const existing = this.getAll(userId)
    const id = addr.id || `addr_${Date.now()}`
    const shouldBeDefault = addr.isDefault || existing.length === 0
    const nextEntry = {
      id,
      label: (addr.label || 'Home').trim(),
      fullName: (addr.fullName || '').trim(),
      phone: (addr.phone || '').trim(),
      street: (addr.street || '').trim(),
      landmark: (addr.landmark || '').trim(),
      city: (addr.city || 'Pune').trim(),
      pincode: (addr.pincode || '').trim(),
      isDefault: shouldBeDefault,
      updatedAt: new Date().toISOString(),
    }
    const exists = existing.some((a) => a.id === id)
    let next = exists
      ? existing.map((a) => (a.id === id ? nextEntry : a))
      : [nextEntry, ...existing]
    if (shouldBeDefault) {
      next = next.map((a) => ({ ...a, isDefault: a.id === id }))
    }
    // FIREBASE_CONNECT: setDoc(doc(db, 'users', userId, 'addresses', id), nextEntry)
    writeJSON(`${ADDRESSES_KEY_PREFIX}${userId}`, next)
    notifyStoreUpdate()
    return { ok: true, address: nextEntry, list: next }
  },

  remove(userId, addressId) {
    const existing = this.getAll(userId)
    let next = existing.filter((a) => a.id !== addressId)
    if (next.length > 0 && !next.some((a) => a.isDefault)) {
      next[0] = { ...next[0], isDefault: true }
    }
    // FIREBASE_CONNECT: deleteDoc(doc(db, 'users', userId, 'addresses', addressId))
    writeJSON(`${ADDRESSES_KEY_PREFIX}${userId}`, next)
    notifyStoreUpdate()
    return { ok: true, list: next }
  },

  setDefault(userId, addressId) {
    const existing = this.getAll(userId)
    const next = existing.map((a) => ({ ...a, isDefault: a.id === addressId }))
    writeJSON(`${ADDRESSES_KEY_PREFIX}${userId}`, next)
    notifyStoreUpdate()
    return { ok: true, list: next }
  },
}

// ---------- LOCATIONS (locations/{locationId}) ----------
export const locationsService = {
  getAll() {
    const saved = readJSON(LOCATIONS_KEY, null)
    if (!Array.isArray(saved) || saved.length === 0) {
      writeJSON(LOCATIONS_KEY, DEFAULT_LOCATIONS)
      return DEFAULT_LOCATIONS
    }
    return [...saved].sort((a, b) => (a.sortOrder || 99) - (b.sortOrder || 99))
  },

  getActive() {
    return this.getAll().filter((l) => l.isActive !== false)
  },

  save(loc, actor = null) {
    const list = this.getAll()
    const cleanName = (loc.name || '').trim()
    if (!cleanName) return { ok: false, error: 'Location name is required.' }
    const id = loc.id || cleanName.replace(/\s+/g, '')
    const prev = list.find((l) => l.id === id) || null
    const nextItem = {
      id,
      name: cleanName,
      code: (loc.code || cleanName.slice(0, 3)).toUpperCase(),
      city: (loc.city || cleanName).trim(),
      state: (loc.state || 'Maharashtra').trim(),
      country: (loc.country || 'India').trim(),
      contactNumber: (loc.contactNumber || '+91 7620864696').trim(),
      isActive: loc.isActive !== false,
      sortOrder: Number(loc.sortOrder) || (prev ? prev.sortOrder : list.length + 1),
      updatedAt: new Date().toISOString(),
    }
    const nextList = prev
      ? list.map((l) => (l.id === id ? nextItem : l))
      : [...list, nextItem]
    writeJSON(LOCATIONS_KEY, nextList)
    auditLogService.append({
      action: prev ? 'location_updated' : 'location_created',
      target: `locations/${id}`,
      location: id,
      oldValue: prev ? { name: prev.name, isActive: prev.isActive, contactNumber: prev.contactNumber } : null,
      newValue: { name: nextItem.name, isActive: nextItem.isActive, contactNumber: nextItem.contactNumber },
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, location: nextItem, list: nextList }
  },
}

// ---------- SERVICE AREAS / PINCODES (serviceAreas/{pincode}) ----------
export const serviceAreasService = {
  getAll() {
    const saved = readJSON(SERVICE_AREAS_KEY, null)
    if (!Array.isArray(saved) || saved.length === 0) {
      writeJSON(SERVICE_AREAS_KEY, DEFAULT_SERVICE_AREAS)
      return DEFAULT_SERVICE_AREAS
    }
    return saved
  },

  /**
   * Checks a 6-digit Indian pincode against explicit serviceAreas entries
   * first, then falls back to Pune (411xxx/412xxx) and Bangalore (560xxx) prefixes.
   */
  checkPincode(rawPin) {
    const pincode = String(rawPin || '').replace(/\D/g, '').slice(0, 6)
    if (pincode.length !== 6) {
      return { valid: false, serviceable: false, pincode, message: 'Enter a valid 6-digit pincode.' }
    }
    const activeLocIds = new Set(locationsService.getActive().map((l) => l.id))
    const areas = this.getAll()
    const exact = areas.find((a) => a.pincode === pincode)
    if (exact) {
      const ok = exact.isServiceable !== false && activeLocIds.has(exact.locationId)
      return {
        valid: true,
        serviceable: ok,
        pincode,
        locationId: exact.locationId,
        city: exact.city,
        message: ok
          ? `We deliver directly to ${pincode} (${exact.city})!`
          : `Pincode ${pincode} is currently paused for direct checkout. Order via WhatsApp.`,
      }
    }
    // Convenient prefix fallback for demo until full Firestore pincode table is imported
    if ((pincode.startsWith('411') || pincode.startsWith('412')) && activeLocIds.has('Pune')) {
      return {
        valid: true,
        serviceable: true,
        pincode,
        locationId: 'Pune',
        city: 'Pune',
        message: `Direct delivery available in Pune (${pincode}).`,
      }
    }
    if (pincode.startsWith('560') && activeLocIds.has('Bangalore')) {
      return {
        valid: true,
        serviceable: true,
        pincode,
        locationId: 'Bangalore',
        city: 'Bangalore',
        message: `Direct delivery available in Bangalore (${pincode}).`,
      }
    }
    return {
      valid: true,
      serviceable: false,
      pincode,
      locationId: 'Other',
      city: '',
      message: `Pincode ${pincode} is outside direct checkout zones. Message us on WhatsApp for courier options.`,
    }
  },

  save(area, actor = null) {
    const pincode = String(area.pincode || '').replace(/\D/g, '').slice(0, 6)
    if (pincode.length !== 6) return { ok: false, error: 'Pincode must be exactly 6 digits.' }
    const list = this.getAll()
    const prev = list.find((a) => a.pincode === pincode) || null
    const nextItem = {
      pincode,
      city: (area.city || area.locationId || 'Pune').trim(),
      state: (area.state || (area.locationId === 'Bangalore' ? 'Karnataka' : 'Maharashtra')).trim(),
      locationId: area.locationId || 'Pune',
      isServiceable: area.isServiceable !== false,
    }
    const nextList = prev
      ? list.map((a) => (a.pincode === pincode ? nextItem : a))
      : [nextItem, ...list]
    writeJSON(SERVICE_AREAS_KEY, nextList)
    auditLogService.append({
      action: prev ? 'pincode_updated' : 'pincode_added',
      target: `serviceAreas/${pincode}`,
      location: nextItem.locationId,
      oldValue: prev,
      newValue: nextItem,
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, area: nextItem, list: nextList }
  },

  remove(pincode, actor = null) {
    const list = this.getAll()
    const prev = list.find((a) => a.pincode === pincode) || null
    const nextList = list.filter((a) => a.pincode !== pincode)
    writeJSON(SERVICE_AREAS_KEY, nextList)
    if (prev) {
      auditLogService.append({
        action: 'pincode_removed',
        target: `serviceAreas/${pincode}`,
        location: prev.locationId,
        oldValue: prev,
        newValue: null,
        actor,
      })
    }
    notifyStoreUpdate()
    return { ok: true, list: nextList }
  },
}

// ---------- SHIPPING RULES (shippingRules/{locationId}/rules/default) ----------
export const shippingService = {
  getAll() {
    const saved = readJSON(SHIPPING_RULES_KEY, null)
    if (!saved || typeof saved !== 'object') {
      writeJSON(SHIPPING_RULES_KEY, DEFAULT_SHIPPING_RULES)
      return DEFAULT_SHIPPING_RULES
    }
    return { ...DEFAULT_SHIPPING_RULES, ...saved }
  },

  getRule(locationId) {
    const all = this.getAll()
    return all[locationId] || { locationId, flatFee: 0, freeShippingThreshold: 0, isActive: false, note: '' }
  },

  saveRule(locationId, rule, actor = null) {
    const all = this.getAll()
    const prev = all[locationId] || null
    const nextRule = {
      locationId,
      flatFee: Math.max(0, Math.round(Number(rule.flatFee) || 0)),
      flatFeePaise: rupeesToPaise(Math.max(0, Math.round(Number(rule.flatFee) || 0))),
      freeShippingThreshold: Math.max(0, Math.round(Number(rule.freeShippingThreshold) || 0)),
      isActive: rule.isActive !== false,
      note: (rule.note || '').trim(),
      updatedAt: new Date().toISOString(),
    }
    const nextAll = { ...all, [locationId]: nextRule }
    // FIREBASE_CONNECT: Cloud Function updateShippingRule
    writeJSON(SHIPPING_RULES_KEY, nextAll)
    auditLogService.append({
      action: 'shipping_rule_updated',
      target: `shippingRules/${locationId}`,
      location: locationId,
      oldValue: prev ? { flatFee: prev.flatFee, freeShippingThreshold: prev.freeShippingThreshold, isActive: prev.isActive } : null,
      newValue: { flatFee: nextRule.flatFee, freeShippingThreshold: nextRule.freeShippingThreshold, isActive: nextRule.isActive },
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, rule: nextRule }
  },
}

// ---------- INVENTORY (inventory/{locationId}/items/{catalogItemId}) ----------
export const inventoryService = {
  _ensureSeed() {
    const saved = readJSON(INVENTORY_KEY, null)
    if (!saved || typeof saved !== 'object' || Object.keys(saved).length === 0) {
      const seed = buildSeedInventory()
      writeJSON(INVENTORY_KEY, seed)
      return seed
    }
    return saved
  },

  getAllMap() {
    return this._ensureSeed()
  },

  getAllList(locationFilter = 'all') {
    const map = this._ensureSeed()
    return Object.values(map)
      .filter((item) => locationFilter === 'all' || item.locationId === locationFilter)
      .map((item) => {
        const physicalStock = Math.max(0, Math.floor(Number(item.physicalStock) || 0))
        const reservedStock = Math.max(0, Math.floor(Number(item.reservedStock) || 0))
        const availableStock = Math.max(0, physicalStock - reservedStock)
        const lowStockThreshold = Math.max(0, Math.floor(Number(item.lowStockThreshold) || 15))
        return {
          ...item,
          physicalStock,
          reservedStock,
          availableStock,
          lowStockThreshold,
          isLowStock: availableStock > 0 && availableStock <= lowStockThreshold,
          isOutOfStock: availableStock === 0 || item.isActive === false,
        }
      })
  },

  getItem(locationId, productId, size) {
    const key = `${locationId}_${productId}_${size}`
    const map = this._ensureSeed()
    const item = map[key]
    if (!item) return null
    const physicalStock = Math.max(0, Math.floor(Number(item.physicalStock) || 0))
    const reservedStock = Math.max(0, Math.floor(Number(item.reservedStock) || 0))
    return {
      ...item,
      physicalStock,
      reservedStock,
      availableStock: Math.max(0, physicalStock - reservedStock),
    }
  },

  updateItem({ locationId, productId, size, newTotalStock, lowStockThreshold, isActive, reason = '', actor = null }) {
    const map = this._ensureSeed()
    const key = `${locationId}_${productId}_${size}`
    const prev = map[key] || {
      locationId,
      productId,
      size,
      catalogItemId: key,
      physicalStock: 0,
      reservedStock: 0,
      lowStockThreshold: 15,
      isActive: true,
    }
    const parsedStock =
      newTotalStock === undefined || newTotalStock === null || newTotalStock === ''
        ? prev.physicalStock
        : Math.max(0, Math.floor(Number(newTotalStock) || 0))
    const parsedThreshold =
      lowStockThreshold === undefined || lowStockThreshold === null || lowStockThreshold === ''
        ? prev.lowStockThreshold
        : Math.max(0, Math.floor(Number(lowStockThreshold) || 0))
    const nextItem = {
      ...prev,
      physicalStock: parsedStock,
      lowStockThreshold: parsedThreshold,
      isActive: isActive === undefined ? prev.isActive !== false : Boolean(isActive),
      updatedAt: new Date().toISOString(),
    }
    // FIREBASE_CONNECT: Python Cloud Function updateInventory (sets new TOTAL physical stock)
    writeJSON(INVENTORY_KEY, { ...map, [key]: nextItem })
    auditLogService.append({
      action: 'inventory_updated',
      target: `inventory/${locationId}/${key}`,
      location: locationId,
      oldValue: { physicalStock: prev.physicalStock, lowStockThreshold: prev.lowStockThreshold, isActive: prev.isActive },
      newValue: { physicalStock: nextItem.physicalStock, lowStockThreshold: nextItem.lowStockThreshold, isActive: nextItem.isActive },
      note: reason || 'Manual stock adjustment',
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, item: nextItem }
  },

  restoreFromCancelledOrder(order, actor = null) {
    const map = this._ensureSeed()
    const nextMap = { ...map }
    ;(order.items || []).forEach((item) => {
      const productId = item.productId || String(item.name || '').toLowerCase()
      const size = item.size || 'Medium'
      const key = `${order.district}_${productId}_${size}`
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1))
      if (nextMap[key]) {
        nextMap[key] = {
          ...nextMap[key],
          physicalStock: Math.max(0, (Number(nextMap[key].physicalStock) || 0) + qty),
          updatedAt: new Date().toISOString(),
        }
      }
    })
    writeJSON(INVENTORY_KEY, nextMap)
    auditLogService.append({
      action: 'inventory_restored_cancel',
      target: `orders/${order.id}`,
      location: order.district,
      note: `Restored stock from cancelled order ${order.id}`,
      actor,
    })
    notifyStoreUpdate()
  },

  decrementForNewOrder(items, district) {
    const map = this._ensureSeed()
    const nextMap = { ...map }
    ;(items || []).forEach((item) => {
      const productId = item.productId || String(item.name || '').toLowerCase()
      const size = item.size || 'Medium'
      const key = `${district}_${productId}_${size}`
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1))
      if (nextMap[key]) {
        nextMap[key] = {
          ...nextMap[key],
          physicalStock: Math.max(0, (Number(nextMap[key].physicalStock) || 0) - qty),
          updatedAt: new Date().toISOString(),
        }
      }
    })
    writeJSON(INVENTORY_KEY, nextMap)
    notifyStoreUpdate()
  },
}

// ---------- ADMIN SETTINGS (adminSettings/general) ----------
export const settingsService = {
  get() {
    const saved = readJSON(SETTINGS_KEY, null)
    return { ...DEFAULT_SETTINGS, ...(saved || {}) }
  },

  save(patch, actor = null) {
    const prev = this.get()
    const next = {
      ...prev,
      ...patch,
      lowStockThreshold: Math.max(1, Math.floor(Number(patch.lowStockThreshold ?? prev.lowStockThreshold) || 15)),
      reservationMinutes: Math.max(5, Math.min(120, Math.floor(Number(patch.reservationMinutes ?? prev.reservationMinutes) || 20))),
      maxQtyPerOrder: Math.max(1, Math.min(100, Math.floor(Number(patch.maxQtyPerOrder ?? prev.maxQtyPerOrder) || 20))),
      checkoutEnabled: patch.checkoutEnabled === undefined ? prev.checkoutEnabled !== false : Boolean(patch.checkoutEnabled),
      updatedAt: new Date().toISOString(),
    }
    writeJSON(SETTINGS_KEY, next)
    auditLogService.append({
      action: 'settings_updated',
      target: 'adminSettings/general',
      location: 'all',
      oldValue: { checkoutEnabled: prev.checkoutEnabled, maxQtyPerOrder: prev.maxQtyPerOrder, reservationMinutes: prev.reservationMinutes },
      newValue: { checkoutEnabled: next.checkoutEnabled, maxQtyPerOrder: next.maxQtyPerOrder, reservationMinutes: next.reservationMinutes },
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, settings: next }
  },
}

// ---------- ADMIN USERS ROSTER (Frontend UI ready for backend custom claims) ----------
export const adminUsersService = {
  getAll() {
    const saved = readJSON(ADMIN_USERS_KEY, null)
    if (!Array.isArray(saved) || saved.length === 0) {
      writeJSON(ADMIN_USERS_KEY, DEFAULT_ADMIN_USERS)
      return DEFAULT_ADMIN_USERS
    }
    return saved
  },

  add({ name, email, role = 'admin' }, actor = null) {
    const cleanEmail = String(email || '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: 'Enter a valid admin email address.' }
    }
    const list = this.getAll()
    if (list.some((a) => a.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'This email is already an admin.' }
    }
    const entry = {
      id: `adm_${Date.now()}`,
      name: (name || cleanEmail.split('@')[0]).trim(),
      email: cleanEmail,
      role,
      isActive: true,
      emailVerified: true,
      addedAt: new Date().toISOString(),
    }
    writeJSON(ADMIN_USERS_KEY, [...list, entry])
    auditLogService.append({
      action: 'admin_user_added',
      target: `adminUsers/${cleanEmail}`,
      newValue: { name: entry.name, email: entry.email, role: entry.role },
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, list: this.getAll() }
  },

  remove(email, actor = null) {
    const list = this.getAll()
    const activeAdmins = list.filter((a) => a.isActive !== false)
    if (activeAdmins.length <= 1) {
      return { ok: false, error: 'Cannot remove the last active admin account.' }
    }
    const target = list.find((a) => a.email.toLowerCase() === String(email).toLowerCase())
    if (!target) return { ok: false, error: 'Admin user not found.' }
    const next = list.filter((a) => a.email.toLowerCase() !== String(email).toLowerCase())
    writeJSON(ADMIN_USERS_KEY, next)
    auditLogService.append({
      action: 'admin_user_removed',
      target: `adminUsers/${target.email}`,
      oldValue: { email: target.email, role: target.role },
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, list: next }
  },
}

// ---------- CART ----------
export const cartService = {
  load(userId = null) {
    const key = userId ? `${CART_KEY}_${userId}` : CART_KEY
    return readJSON(key, [])
  },

  async save(items, userId = null) {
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
    const all = this._ensureSeed()
    if (!userId) return all
    return all.filter((o) => o.userId === userId)
  },

  async placeOrder({
    user,
    items,
    subtotal,
    originalSubtotal = null,
    discountSavings = 0,
    shippingFee = 0,
    totalAmount = null,
    district,
    address,
    paymentMethod,
    paymentDetail,
  }) {
    const now = new Date().toISOString()
    const cleanSubtotal = Math.max(0, Math.round(Number(subtotal) || 0))
    const cleanShipping = Math.max(0, Math.round(Number(shippingFee) || 0))
    const cleanTotal = totalAmount !== null ? Math.max(0, Math.round(Number(totalAmount) || 0)) : cleanSubtotal + cleanShipping

    const order = {
      id: `RS-${Math.floor(100000 + Math.random() * 900000)}`,
      userId: user?.id || 'guest',
      userName: address?.fullName || user?.name || '',
      userEmail: user?.email || '',
      district,
      address,
      items,
      subtotal: cleanSubtotal,
      subtotalPaise: rupeesToPaise(cleanSubtotal),
      originalSubtotal: originalSubtotal ?? cleanSubtotal,
      discountSavings: Math.max(0, Math.round(Number(discountSavings) || 0)),
      shippingFee: cleanShipping,
      shippingFeePaise: rupeesToPaise(cleanShipping),
      totalAmount: cleanTotal,
      totalAmountPaise: rupeesToPaise(cleanTotal),
      paymentMode: 'online',
      paymentMethod, // 'UPI' | 'Card' | 'Net Banking'
      paymentDetail: paymentDetail || '',
      paymentStatus: 'captured',
      transactionId: `TXN${Date.now().toString().slice(-8)}`,
      refundStatus: 'none',
      refundAmount: 0,
      refundId: '',
      refundNote: '',
      courier: '',
      trackingId: '',
      status: 'placed',
      v2Status: 'confirmed',
      stockRestored: false,
      statusHistory: {
        placed: now,
        shipped: null,
        delivered: null,
      },
      statusLog: [
        {
          event: 'confirmed',
          label: 'Order Confirmed',
          actor: user?.name || 'Customer Checkout',
          actorRole: 'customer',
          timestamp: now,
          note: `Online payment captured via ${paymentMethod}${paymentDetail ? ` (${paymentDetail})` : ''}.`,
        },
      ],
      feedback: null,
      createdAt: now,
    }

    // FIREBASE_CONNECT: Python Cloud Function createOrder + verifyPayment (atomic inventory reservation & totals)
    const existing = this._ensureSeed()
    writeJSON(ORDERS_KEY, [order, ...existing])
    inventoryService.decrementForNewOrder(items, district)
    notifyStoreUpdate()
    return { ok: true, order }
  },

  async updateStatus(orderId, nextStatus, opts = {}) {
    // Support both legacy 3-step statuses and full V2 statuses
    const allowed = [...ORDER_STATUSES, ...V2_ORDER_STATUSES]
    if (!allowed.includes(nextStatus)) {
      return { ok: false, error: 'Invalid order status.' }
    }
    const now = new Date().toISOString()
    const legacyStatus =
      nextStatus === 'delivered'
        ? 'delivered'
        : nextStatus === 'shipped'
          ? 'shipped'
          : 'placed'
    const v2Status = nextStatus === 'placed' ? 'confirmed' : nextStatus
    const meta = V2_STATUS_META[v2Status] || { label: nextStatus }
    const actor = opts.actor || { name: 'Verified Admin', role: 'owner', id: 'admin_ratnasagar', email: 'admin@ratnasagar.in' }

    const all = this._ensureSeed()
    const target = all.find((o) => o.id === orderId)
    if (!target) return { ok: false, error: 'Order not found.' }

    const noteParts = []
    if (opts.note?.trim()) noteParts.push(opts.note.trim())
    if (opts.courier?.trim() || opts.trackingId?.trim()) {
      noteParts.push(`Courier: ${opts.courier || target.courier || '—'} · Tracking: ${opts.trackingId || target.trackingId || '—'}`)
    }

    const logEntry = {
      event: v2Status,
      label: meta.label,
      actor: actor.name || 'Verified Admin',
      actorRole: actor.role || 'owner',
      timestamp: now,
      note: noteParts.join(' | '),
    }

    const updated = all.map((o) =>
      o.id === orderId
        ? {
            ...o,
            status: v2Status === 'cancelled' || v2Status === 'expired' ? o.status : legacyStatus,
            v2Status,
            courier: opts.courier !== undefined ? opts.courier.trim() : o.courier || '',
            trackingId: opts.trackingId !== undefined ? opts.trackingId.trim() : o.trackingId || '',
            statusHistory: {
              ...(o.statusHistory || {}),
              ...(legacyStatus === 'placed' || legacyStatus === 'shipped' || legacyStatus === 'delivered'
                ? { [legacyStatus]: now }
                : {}),
            },
            statusLog: [...(o.statusLog || []), logEntry],
          }
        : o
    )
    writeJSON(ORDERS_KEY, updated)
    auditLogService.append({
      action: 'order_status_updated',
      target: `orders/${orderId}`,
      location: target.district,
      oldValue: { v2Status: target.v2Status || target.status },
      newValue: { v2Status, courier: opts.courier ?? target.courier, trackingId: opts.trackingId ?? target.trackingId },
      note: noteParts.join(' | '),
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, order: updated.find((o) => o.id === orderId) }
  },

  async cancelOrder(orderId, { reason = '', restoreStock = true, actor = null } = {}) {
    const all = this._ensureSeed()
    const target = all.find((o) => o.id === orderId)
    if (!target) return { ok: false, error: 'Order not found.' }
    if (target.v2Status === 'cancelled') {
      return { ok: false, error: 'This order is already cancelled.' }
    }
    const now = new Date().toISOString()
    const shouldRestore = Boolean(restoreStock && !target.stockRestored)
    const logEntry = {
      event: 'cancelled',
      label: 'Cancelled by Admin',
      actor: actor?.name || 'Verified Admin',
      actorRole: actor?.role || 'owner',
      timestamp: now,
      note: `${reason || 'Cancelled by owner'}${shouldRestore ? ' · Stock restored' : ' · Stock not restored'}`,
    }

    const updated = all.map((o) =>
      o.id === orderId
        ? {
            ...o,
            v2Status: 'cancelled',
            cancelledAt: now,
            cancelReason: reason || 'Cancelled by admin',
            stockRestored: o.stockRestored || shouldRestore,
            statusLog: [...(o.statusLog || []), logEntry],
          }
        : o
    )
    writeJSON(ORDERS_KEY, updated)
    if (shouldRestore) {
      inventoryService.restoreFromCancelledOrder(target, actor)
    }
    auditLogService.append({
      action: 'order_cancelled',
      target: `orders/${orderId}`,
      location: target.district,
      oldValue: { v2Status: target.v2Status || target.status },
      newValue: { v2Status: 'cancelled', stockRestored: shouldRestore },
      note: reason || 'Admin cancellation',
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, order: updated.find((o) => o.id === orderId) }
  },

  async recordManualRefund(orderId, { refundId = '', amount = 0, status = 'full', note = '', actor = null } = {}) {
    const all = this._ensureSeed()
    const target = all.find((o) => o.id === orderId)
    if (!target) return { ok: false, error: 'Order not found.' }
    const gross = Number(target.totalAmount ?? target.subtotal) || 0
    const cleanAmount = Math.max(0, Math.min(gross, Math.round(Number(amount) || 0)))
    const refundStatus = status === 'none' || cleanAmount === 0 ? 'none' : cleanAmount >= gross ? 'full' : 'partial'
    const paymentStatus =
      refundStatus === 'full' ? 'refunded' : refundStatus === 'partial' ? 'partially_refunded' : 'captured'
    const now = new Date().toISOString()

    const logEntry = {
      event: refundStatus === 'full' ? 'refunded' : 'partially_refunded',
      label: refundStatus === 'full' ? 'Full Refund Recorded' : 'Partial Refund Recorded',
      actor: actor?.name || 'Verified Admin',
      actorRole: actor?.role || 'owner',
      timestamp: now,
      note: `Manual Razorpay Refund ₹${cleanAmount}${refundId ? ` · Ref: ${refundId}` : ''}${note ? ` · ${note}` : ''}`,
    }

    const updated = all.map((o) =>
      o.id === orderId
        ? {
            ...o,
            refundStatus,
            refundAmount: cleanAmount,
            refundAmountPaise: rupeesToPaise(cleanAmount),
            refundId: refundId.trim(),
            refundNote: note.trim(),
            refundedAt: now,
            paymentStatus,
            statusLog: [...(o.statusLog || []), logEntry],
          }
        : o
    )
    writeJSON(ORDERS_KEY, updated)
    auditLogService.append({
      action: 'manual_refund_recorded',
      target: `orders/${orderId}`,
      location: target.district,
      oldValue: { refundStatus: target.refundStatus || 'none', refundAmount: target.refundAmount || 0 },
      newValue: { refundStatus, refundAmount: cleanAmount, refundId: refundId.trim() },
      note: note.trim(),
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, order: updated.find((o) => o.id === orderId) }
  },

  async submitFeedback(orderId, { rating, comment }) {
    const entry = {
      rating,
      comment: comment.trim(),
      submittedAt: new Date().toISOString(),
    }
    const all = this._ensureSeed()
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
    const mergedVarieties = {}
    PRODUCTS.forEach((p) => {
      const defV = DEFAULT_PRICING_CONFIG.varieties[p.id] || { inStock: true, Pune: {}, Bangalore: {} }
      const savV = saved.varieties[p.id] || {}
      mergedVarieties[p.id] = {
        ...defV,
        ...savV,
        Pune: { ...(defV.Pune || {}), ...(savV.Pune || {}) },
        Bangalore: { ...(defV.Bangalore || {}), ...(savV.Bangalore || {}) },
      }
    })
    return {
      ...DEFAULT_PRICING_CONFIG,
      ...saved,
      varieties: mergedVarieties,
    }
  },

  async saveConfig(nextConfig, actor = null) {
    const prev = this.getConfig()
    const payload = {
      ...nextConfig,
      discountPercent: Math.max(0, Math.min(50, Math.round(Number(nextConfig.discountPercent) || 0))),
      updatedAt: new Date().toISOString(),
    }
    writeJSON(PRICING_KEY, payload)
    auditLogService.append({
      action: 'pricing_updated',
      target: 'settings/pricing',
      location: 'all',
      oldValue: { discountActive: prev.discountActive, discountPercent: prev.discountPercent },
      newValue: { discountActive: payload.discountActive, discountPercent: payload.discountPercent },
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, config: payload }
  },

  /** Applies validated rows from Bulk Excel Price & Stock Upload */
  applyBulkUpdates(rows, actor = null) {
    const config = this.getConfig()
    const nextConfig = JSON.parse(JSON.stringify(config))
    let pricesUpdated = 0
    let stockUpdated = 0

    rows.forEach((row) => {
      const { location, productId, size, newPrice, newStock, inStock } = row
      if (newPrice !== null && newPrice !== undefined && newPrice !== '') {
        if (!nextConfig.varieties[productId]) nextConfig.varieties[productId] = { inStock: true, Pune: {}, Bangalore: {} }
        if (!nextConfig.varieties[productId][location]) nextConfig.varieties[productId][location] = {}
        nextConfig.varieties[productId][location][size] = Math.round(Number(newPrice))
        pricesUpdated += 1
      }
      if (inStock !== null && inStock !== undefined) {
        if (!nextConfig.varieties[productId]) nextConfig.varieties[productId] = { inStock: true, Pune: {}, Bangalore: {} }
        nextConfig.varieties[productId].inStock = Boolean(inStock)
      }
      if (newStock !== null && newStock !== undefined && newStock !== '') {
        inventoryService.updateItem({
          locationId: location,
          productId,
          size,
          newTotalStock: Math.floor(Number(newStock)),
          reason: 'Bulk Excel upload (new total stock)',
          actor,
        })
        stockUpdated += 1
      }
    })

    if (pricesUpdated > 0) {
      nextConfig.updatedAt = new Date().toISOString()
      writeJSON(PRICING_KEY, nextConfig)
    }

    auditLogService.append({
      action: 'bulk_excel_update',
      target: 'locationCatalog + inventory',
      location: 'all',
      newValue: { rowsProcessed: rows.length, pricesUpdated, stockUpdated },
      note: 'Applied via Bulk Excel Template Upload',
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, pricesUpdated, stockUpdated }
  },

  async resetConfig() {
    writeJSON(PRICING_KEY, { ...DEFAULT_PRICING_CONFIG, updatedAt: new Date().toISOString() })
    notifyStoreUpdate()
    return { ok: true, config: this.getConfig() }
  },
}

// ---------- GLOBAL CATALOGUE (products/{productId} & varieties) ----------
function buildSeedCatalogue() {
  return PRODUCTS.map((p, idx) => ({
    id: p.id,
    slug: p.slug,
    number: p.number,
    name: p.name,
    origin: p.origin,
    badge: p.badge,
    shortNote: p.shortNote,
    description: p.description,
    goodOn: p.goodOn,
    imagePath: `products/${p.id}/${p.id}-hero.png`,
    imagePreview: '', // Optional local data URL preview until Firebase Storage is connected
    isActive: true,
    sortOrder: idx + 1,
    varieties: MANGO_SIZES.map((sz, vIdx) => ({
      id: sz.toLowerCase(),
      label: p.sizes?.[sz]?.label || sz,
      weight: p.sizes?.[sz]?.weight || '',
      packNote: p.sizes?.[sz]?.packNote || '',
      isActive: true,
      sortOrder: vIdx + 1,
    })),
    updatedAt: null,
  }))
}

export const catalogueService = {
  getAll() {
    const saved = readJSON(CATALOGUE_KEY, null)
    if (!Array.isArray(saved) || saved.length === 0) {
      const seed = buildSeedCatalogue()
      writeJSON(CATALOGUE_KEY, seed)
      return seed
    }
    return [...saved].sort((a, b) => (a.sortOrder || 99) - (b.sortOrder || 99))
  },

  saveProduct(productData, actor = null) {
    const list = this.getAll()
    const cleanName = (productData.name || '').trim()
    if (!cleanName) return { ok: false, error: 'Product name is required.' }
    const cleanSlug = (productData.slug || cleanName).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    const prev = list.find((p) => p.id === productData.id) || null
    const nextItem = {
      id: productData.id || cleanSlug,
      slug: cleanSlug,
      number: productData.number || prev?.number || `No. ${String(list.length + 1).padStart(2, '0')}`,
      name: cleanName,
      origin: (productData.origin || '').trim(),
      badge: (productData.badge || '').trim(),
      shortNote: (productData.shortNote || '').trim(),
      description: (productData.description || '').trim(),
      goodOn: (productData.goodOn || '').trim(),
      imagePath: (productData.imagePath || `products/${productData.id || cleanSlug}/main.png`).trim(),
      imagePreview: productData.imagePreview ?? prev?.imagePreview ?? '',
      isActive: productData.isActive !== false,
      sortOrder: Math.max(1, Math.floor(Number(productData.sortOrder) || (prev ? prev.sortOrder : list.length + 1))),
      varieties: Array.isArray(productData.varieties)
        ? [...productData.varieties].sort((a, b) => (a.sortOrder || 99) - (b.sortOrder || 99))
        : prev?.varieties || [],
      updatedAt: new Date().toISOString(),
    }

    // FIREBASE_CONNECT:
    // Low-risk direct Firestore write under verified-admin Security Rules:
    //   setDoc(doc(db, 'products', nextItem.id), { ...copyFields, updatedAt: serverTimestamp() }, { merge: true })
    // Upload image via Firebase Storage:
    //   uploadBytes(ref(storage, nextItem.imagePath), file)
    const nextList = prev
      ? list.map((p) => (p.id === nextItem.id ? nextItem : p))
      : [...list, nextItem]
    writeJSON(CATALOGUE_KEY, nextList)
    auditLogService.append({
      action: prev ? 'catalogue_product_updated' : 'catalogue_product_created',
      target: `products/${nextItem.id}`,
      location: 'all',
      oldValue: prev ? { name: prev.name, isActive: prev.isActive, sortOrder: prev.sortOrder } : null,
      newValue: { name: nextItem.name, isActive: nextItem.isActive, sortOrder: nextItem.sortOrder, imagePath: nextItem.imagePath },
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, product: nextItem, list: this.getAll() }
  },

  resetDefaults(actor = null) {
    const seed = buildSeedCatalogue()
    writeJSON(CATALOGUE_KEY, seed)
    auditLogService.append({
      action: 'catalogue_reset_defaults',
      target: 'products/*',
      location: 'all',
      note: 'Reset global catalogue copy & varieties to defaults',
      actor,
    })
    notifyStoreUpdate()
    return { ok: true, list: seed }
  },
}

// ---------- ENQUIRIES ----------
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
      status: 'new',
      note: '',
      createdAt: new Date().toISOString(),
    }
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

// ---------- ADMIN AUTH ----------
export const adminAuthService = {
  getSession() {
    return readJSON(ADMIN_SESSION_KEY, null)
  },

  async login({ email, password }) {
    const cleanEmail = (email || '').trim().toLowerCase()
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
