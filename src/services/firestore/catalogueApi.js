/**
 * RatnaSagar V2 — Public Catalogue & Storage Image API (Firebase Live)
 *
 * Respects exact deployed `firestore.rules`:
 *   - `locations`: must filter `where('isActive', '==', true)`
 *   - `serviceAreas`: direct doc read by `{pincode}`; inactive docs throw permission-denied
 *   - `products`: must filter `where('isActive', '==', true)`
 *   - `products/{id}/varieties`: must filter `where('isActive', '==', true)`
 *   - `locationCatalog/{locId}/items`: must filter `where('isActive', '==', true)`
 *
 * Storage paths live under `products/{productId}/{filename}` in `imagePaths` array.
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from 'firebase/firestore'
import { getDownloadURL, ref } from 'firebase/storage'
import { db, isFirebaseConfigured, storage } from '../../firebase/client'
import { formatFirebaseError } from '../../firebase/errors'

const imageUrlCache = new Map()

/**
 * Resolves the first valid Firebase Storage object path in `imagePaths`
 * to a runtime download URL. Never stores base64/bytes in Firestore.
 */
export async function resolveProductImageUrl(imagePaths, fallbackUrl = '') {
  if (!storage || !Array.isArray(imagePaths) || imagePaths.length === 0) {
    return fallbackUrl
  }
  for (const rawPath of imagePaths) {
    const path = typeof rawPath === 'string' ? rawPath.trim() : ''
    if (!path) continue
    if (imageUrlCache.has(path)) return imageUrlCache.get(path)
    try {
      const url = await getDownloadURL(ref(storage, path))
      imageUrlCache.set(path, url)
      return url
    } catch {
      // Missing file or Storage rules block — try next path or fall back
    }
  }
  return fallbackUrl
}

/**
 * Reads all active delivery locations. Sorts client-side by `sortOrder`
 * to avoid requiring an unnecessary composite index.
 */
export async function fetchActiveLocations() {
  if (!isFirebaseConfigured() || !db) return { ok: false, locations: [], reason: 'not-configured' }
  try {
    const q = query(collection(db, 'locations'), where('isActive', '==', true))
    const snap = await getDocs(q)
    const locations = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999))
    return { ok: true, locations }
  } catch (err) {
    return { ok: false, locations: [], error: formatFirebaseError(err) }
  }
}

/**
 * Looks up a single 6-digit pincode at `serviceAreas/{pincode}`.
 * Note: Under deployed `firestore.rules`, a document with `isServiceable == false`
 * returns `permission-denied` to public readers — treat that gracefully as unserviceable.
 */
export async function checkLiveServiceArea(rawPincode) {
  const pincode = String(rawPincode || '').replace(/\D/g, '').slice(0, 6)
  if (pincode.length !== 6) {
    return { valid: false, serviceable: false, pincode, message: 'Enter a valid 6-digit pincode.' }
  }
  if (!isFirebaseConfigured() || !db) {
    return { valid: true, serviceable: false, pincode, fallback: true, message: 'Firebase not configured.' }
  }
  try {
    const snap = await getDoc(doc(db, 'serviceAreas', pincode))
    if (!snap.exists()) {
      return {
        valid: true,
        serviceable: false,
        pincode,
        locationId: 'Other',
        city: '',
        state: '',
        message: `Delivery is not available for pincode ${pincode} yet. Message us on WhatsApp for courier options.`,
      }
    }
    const data = snap.data() || {}
    const ok = data.isServiceable === true && Boolean(data.locationId)
    return {
      valid: true,
      serviceable: ok,
      pincode,
      locationId: data.locationId || 'Other',
      city: data.city || '',
      state: data.state || '',
      message: ok
        ? `We deliver directly to ${pincode}${data.city ? ` (${data.city})` : ''}!`
        : `Delivery is currently paused for pincode ${pincode}.`,
    }
  } catch (err) {
    if (String(err?.code || '').toLowerCase() === 'permission-denied') {
      return {
        valid: true,
        serviceable: false,
        pincode,
        locationId: 'Other',
        city: '',
        state: '',
        message: `Delivery is currently unavailable for pincode ${pincode}.`,
      }
    }
    return {
      valid: true,
      serviceable: false,
      pincode,
      error: formatFirebaseError(err),
      message: formatFirebaseError(err, 'Could not verify pincode serviceability right now.'),
    }
  }
}

/**
 * Loads active products joined with active varieties and active
 * `locationCatalog/{locationId}/items` for the selected location.
 */
export async function fetchLiveLocationCatalogue(locationId) {
  if (!isFirebaseConfigured() || !db || !locationId || locationId === 'Other') {
    return { ok: false, items: [], products: [] }
  }
  try {
    const [catSnap, prodSnap] = await Promise.all([
      getDocs(query(collection(db, 'locationCatalog', locationId, 'items'), where('isActive', '==', true))),
      getDocs(query(collection(db, 'products'), where('isActive', '==', true))),
    ])

    if (catSnap.empty || prodSnap.empty) {
      return { ok: true, items: [], products: [], empty: true }
    }

    const productsById = new Map()
    const varietyMap = new Map()

    await Promise.all(
      prodSnap.docs.map(async (pDoc) => {
        const pData = { id: pDoc.id, ...pDoc.data() }
        const imageUrl = await resolveProductImageUrl(pData.imagePaths, '')
        pData.resolvedImageUrl = imageUrl
        productsById.set(pDoc.id, pData)

        const vSnap = await getDocs(
          query(collection(db, 'products', pDoc.id, 'varieties'), where('isActive', '==', true))
        )
        vSnap.docs.forEach((vDoc) => {
          varietyMap.set(`${pDoc.id}__${vDoc.id}`, { id: vDoc.id, ...vDoc.data() })
        })
      })
    )

    const items = []
    catSnap.docs.forEach((cDoc) => {
      const c = cDoc.data() || {}
      const product = productsById.get(c.productId)
      const variety = varietyMap.get(`${c.productId}__${c.varietyId}`)
      if (!product || !variety) return
      items.push({
        catalogItemId: cDoc.id,
        locationId,
        productId: c.productId,
        varietyId: c.varietyId,
        productName: product.name || c.productName || '',
        slug: product.slug || c.productId,
        origin: product.origin || '',
        description: product.description || '',
        variantLabel: variety.label || c.variantLabel || '',
        weight: variety.weight || '',
        actualPricePaise: Number(c.actualPrice) || 0,
        discountedPricePaise: Number(c.discountedPrice) || 0,
        stockStatus: c.stockStatus || 'in_stock',
        imagePaths: Array.isArray(product.imagePaths) ? product.imagePaths : [],
        imageUrl: product.resolvedImageUrl || '',
        isOrderable: c.stockStatus !== 'out',
        productSortOrder: Number(product.sortOrder) || 999,
        varietySortOrder: Number(variety.sortOrder) || 999,
      })
    })

    items.sort((a, b) => a.productSortOrder - b.productSortOrder || a.varietySortOrder - b.varietySortOrder)
    return {
      ok: true,
      items,
      products: Array.from(productsById.values()).sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999)),
      empty: items.length === 0,
    }
  } catch (err) {
    return { ok: false, items: [], products: [], error: formatFirebaseError(err) }
  }
}
