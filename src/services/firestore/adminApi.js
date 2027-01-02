/**
 * RatnaSagar V2 — Admin Firestore, Storage & Cloud Functions API
 *
 * Strictly aligned to `Backend/firestore.rules` and all 14 admin Python callables
 * deployed in Firebase project `ratnasagar-mangoes`, region `asia-south1`.
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { getDownloadURL, ref, uploadBytesResumable } from 'firebase/storage'
import { callBackend, db, isFirebaseConfigured, storage } from '../../firebase/client'
import { formatFirebaseError, isMissingIndexError } from '../../firebase/errors'

const adminIndexErrors = []

export function getAdminIndexErrors() {
  return [...adminIndexErrors]
}

function recordAdminIndexError(col, fields, rawMessage) {
  const key = `${col}:${fields.join(',')}`
  if (!adminIndexErrors.some((e) => e.key === key)) {
    adminIndexErrors.push({ key, collection: col, fields, rawMessage })
  }
  console.warn('[Firestore Index Required]', { collection: col, fields, rawMessage })
}

// ---------- DIRECT FIRESTORE READS (Admin Rules) ----------
export async function adminFetchLocations() {
  if (!isFirebaseConfigured() || !db) return { ok: false, locations: [] }
  try {
    const snap = await getDocs(collection(db, 'locations'))
    const locations = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999))
    return { ok: true, locations }
  } catch (err) {
    return { ok: false, locations: [], error: formatFirebaseError(err) }
  }
}

export async function adminFetchServiceAreas() {
  if (!isFirebaseConfigured() || !db) return { ok: false, areas: [] }
  try {
    const snap = await getDocs(collection(db, 'serviceAreas'))
    const areas = snap.docs.map((d) => ({ pincode: d.id, ...d.data() }))
    return { ok: true, areas }
  } catch (err) {
    return { ok: false, areas: [], error: formatFirebaseError(err) }
  }
}

export async function adminFetchShippingRule(locationId) {
  if (!db || !locationId) return { ok: false, rule: null }
  try {
    const snap = await getDoc(doc(db, 'shippingRules', locationId, 'rules', 'flat'))
    return { ok: true, rule: snap.exists() ? { id: snap.id, ...snap.data() } : null }
  } catch (err) {
    return { ok: false, rule: null, error: formatFirebaseError(err) }
  }
}

export async function adminFetchProducts() {
  if (!isFirebaseConfigured() || !db) return { ok: false, products: [] }
  try {
    const snap = await getDocs(collection(db, 'products'))
    const products = await Promise.all(
      snap.docs.map(async (pDoc) => {
        const data = { id: pDoc.id, ...pDoc.data() }
        const vSnap = await getDocs(collection(db, 'products', pDoc.id, 'varieties'))
        data.varieties = vSnap.docs
          .map((vd) => ({ id: vd.id, ...vd.data() }))
          .sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999))
        return data
      })
    )
    products.sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999))
    return { ok: true, products }
  } catch (err) {
    return { ok: false, products: [], error: formatFirebaseError(err) }
  }
}

export async function adminFetchLocationCatalog(locationId) {
  if (!db || !locationId) return { ok: false, items: [] }
  try {
    const snap = await getDocs(collection(db, 'locationCatalog', locationId, 'items'))
    const items = snap.docs.map((d) => ({ catalogItemId: d.id, locationId, ...d.data() }))
    return { ok: true, items }
  } catch (err) {
    return { ok: false, items: [], error: formatFirebaseError(err) }
  }
}

export async function adminFetchLocationInventory(locationId) {
  if (!db || !locationId) return { ok: false, items: [] }
  try {
    const snap = await getDocs(collection(db, 'inventory', locationId, 'items'))
    const items = snap.docs.map((d) => {
      const data = d.data() || {}
      const availableStock = Number(data.availableStock) || 0
      const reservedStock = Number(data.reservedStock) || 0
      const totalStock = availableStock + reservedStock
      const lowStockThreshold = Number(data.lowStockThreshold) || 0
      return {
        catalogItemId: d.id,
        locationId,
        ...data,
        availableStock,
        reservedStock,
        totalStock,
        lowStockThreshold,
        isLowStock: availableStock > 0 && availableStock <= lowStockThreshold,
        isOutOfStock: availableStock === 0 || data.isActive === false,
      }
    })
    return { ok: true, items }
  } catch (err) {
    return { ok: false, items: [], error: formatFirebaseError(err) }
  }
}

export async function adminFetchOrders() {
  if (!isFirebaseConfigured() || !db) return { ok: false, orders: [] }
  try {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'))
    const snap = await getDocs(q)
    return { ok: true, orders: snap.docs.map((d) => ({ id: d.id, ...d.data() })) }
  } catch (err) {
    if (isMissingIndexError(err)) {
      recordAdminIndexError('orders', ['createdAt DESC'], err?.message || '')
    }
    try {
      const snap = await getDocs(collection(db, 'orders'))
      const orders = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() || new Date(a.createdAt || 0).getTime()
          const tb = b.createdAt?.toMillis?.() || new Date(b.createdAt || 0).getTime()
          return tb - ta
        })
      return { ok: true, orders }
    } catch (innerErr) {
      return { ok: false, orders: [], error: formatFirebaseError(innerErr) }
    }
  }
}

export async function adminFetchOrderHistory(orderId) {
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

function notifyLiveCatalogueRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('rs-live-refresh'))
  }
}

// ---------- APPROVED DIRECT FIRESTORE WRITES (Low-risk Product/Variety Content) ----------
export async function adminSaveProductDirect({ id, name, slug, description, origin, imagePaths, isActive, sortOrder, isNew = false }) {
  if (!db || !id) return { ok: false, error: 'Product ID is required.' }
  const cleanId = String(id).trim()
  const basePayload = {
    name: String(name || '').trim(),
    slug: String(slug || cleanId).trim().toLowerCase(),
    description: String(description || '').trim(),
    origin: String(origin || '').trim(),
    imagePaths: Array.isArray(imagePaths) ? imagePaths.filter((p) => typeof p === 'string' && p.trim()) : [],
    isActive: Boolean(isActive),
    sortOrder: Math.max(0, Math.floor(Number(sortOrder) || 0)),
    updatedAt: serverTimestamp(),
  }
  try {
    const ref = doc(db, 'products', cleanId)
    if (isNew) {
      await setDoc(ref, { ...basePayload, createdAt: serverTimestamp() })
    } else {
      await updateDoc(ref, basePayload)
    }
    notifyLiveCatalogueRefresh()
    return { ok: true }
  } catch (err) {
    return { ok: false, error: formatFirebaseError(err, 'Could not save product content.') }
  }
}

export async function adminSaveVarietyDirect({ productId, varietyId, label, description, weight, isActive, sortOrder, isNew = false }) {
  if (!db || !productId || !varietyId) return { ok: false, error: 'Product ID and Variety ID are required.' }
  const basePayload = {
    label: String(label || '').trim(),
    description: String(description || '').trim(),
    weight: weight === '' || weight == null ? null : String(weight).trim(),
    isActive: Boolean(isActive),
    sortOrder: Math.max(0, Math.floor(Number(sortOrder) || 0)),
    updatedAt: serverTimestamp(),
  }
  try {
    const ref = doc(db, 'products', productId, 'varieties', varietyId)
    if (isNew) {
      await setDoc(ref, { ...basePayload, createdAt: serverTimestamp() })
    } else {
      await updateDoc(ref, basePayload)
    }
    notifyLiveCatalogueRefresh()
    return { ok: true }
  } catch (err) {
    return { ok: false, error: formatFirebaseError(err, 'Could not save variety content.') }
  }
}

// ---------- FIREBASE STORAGE UPLOAD (`products/{productId}/{filename}`) ----------
export function uploadProductImageToStorage(productId, file, onProgress) {
  return new Promise((resolve) => {
    if (!storage) {
      resolve({ ok: false, error: 'Firebase Storage is not initialized.' })
      return
    }
    if (!file || !String(file.type || '').startsWith('image/')) {
      resolve({ ok: false, error: 'Please select a valid image file (PNG, JPG, WebP).' })
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      resolve({ ok: false, error: 'Image must be smaller than 5 MB.' })
      return
    }
    const safeName = `${Date.now()}-${String(file.name || 'image.png').toLowerCase().replace(/[^a-z0-9._-]+/g, '-')}`
    const objectPath = `products/${productId}/${safeName}`
    const storageRef = ref(storage, objectPath)
    const task = uploadBytesResumable(storageRef, file, { contentType: file.type })

    task.on(
      'state_changed',
      (snap) => {
        if (onProgress && snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100))
        }
      },
      (err) => {
        resolve({ ok: false, error: formatFirebaseError(err, 'Image upload failed (check Storage Rules).') })
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref)
          resolve({ ok: true, objectPath, downloadUrl })
        } catch (err) {
          resolve({ ok: true, objectPath, downloadUrl: '', warning: formatFirebaseError(err) })
        }
      }
    )
  })
}

// ---------- HELPER FOR CALLABLES ----------
async function invoke(name, payload, fallbackError) {
  try {
    const fn = callBackend(name)
    const res = await fn(payload)
    notifyLiveCatalogueRefresh()
    return { ok: true, data: res.data }
  } catch (err) {
    return { ok: false, code: err?.code || '', error: formatFirebaseError(err, fallbackError) }
  }
}

// ---------- ALL 14 ADMIN PYTHON CALLABLES (`asia-south1`) ----------
export const saveLocationCallable = (payload) => invoke('saveLocation', payload, 'Could not save location.')
export const saveServiceAreaCallable = (payload) => invoke('saveServiceArea', payload, 'Could not save service area pincode.')
export const saveLocationCatalogItemCallable = (payload) => invoke('saveLocationCatalogItem', payload, 'Could not save location catalogue item.')
export const updateLocationItemPricingCallable = (payload) => invoke('updateLocationItemPricing', payload, 'Could not update item pricing.')
export const initializeInventoryCallable = (payload) => invoke('initializeInventory', payload, 'Could not initialize inventory.')
export const addInventoryStockCallable = (payload) => invoke('addInventoryStock', payload, 'Could not add incoming stock.')
export const setInventoryStockCallable = (payload) => invoke('setInventoryStock', payload, 'Could not set total stock.')
export const updateInventorySettingsCallable = (payload) => invoke('updateInventorySettings', payload, 'Could not update inventory settings.')
export const previewBulkLocationDataCallable = (rows) => invoke('previewBulkLocationData', { rows }, 'Could not preview bulk spreadsheet.')
export const applyBulkLocationDataCallable = (rows) => invoke('applyBulkLocationData', { rows }, 'Could not apply bulk update.')
export const setLocationShippingFeeCallable = (payload) => invoke('setLocationShippingFee', payload, 'Could not save location shipping fee.')
export const updateOrderStatusCallable = (payload) => invoke('updateOrderStatus', payload, 'Could not update order status.')
export const cancelOrderCallable = (payload) => invoke('cancelOrder', payload, 'Could not cancel order.')
export const recordManualRefundCallable = (payload) => invoke('recordManualRefund', payload, 'Could not record manual refund.')
