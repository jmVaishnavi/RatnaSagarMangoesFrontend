import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { cartService, settingsService, STORE_UPDATE_EVENT } from '../services/firebaseService'
import { useAuth } from './AuthContext'
import { useLocationContext } from './LocationContext'
import { usePricing } from './PricingContext'
import { clampOrderQty, computeShippingFee } from '../utils/money'

const CartContext = createContext(null)

export const FREE_SHIPPING_THRESHOLD = 2000

const GUEST_SESSION_FLAG = 'rs_guest_cart_active'

function mergeCartItems(baseList, guestList, maxQty) {
  const merged = [...baseList]
  for (const g of guestList) {
    const idx = merged.findIndex((i) => i.id === g.id)
    if (idx >= 0) {
      merged[idx] = {
        ...merged[idx],
        quantity: clampOrderQty((merged[idx].quantity || 0) + (g.quantity || 1), maxQty),
      }
    } else {
      merged.push(g)
    }
  }
  return merged
}

export function CartProvider({ children }) {
  const { user, authReady } = useAuth()
  const { district, districtName, shippingRule, liveCatalogue, usingLiveLocations } = useLocationContext()
  const { getPriceInfo, discountLabel, discountActive } = usePricing()

  const [rawItems, setRawItems] = useState([])
  const [isOpen, setIsOpen] = useState(false)
  const [settings, setSettings] = useState(() => settingsService.get())
  const [qtyNotice, setQtyNotice] = useState('')

  const prevUserIdRef = useRef(undefined)
  const cartHydratedRef = useRef(false)
  const guestAddedRef = useRef(false)

  const refreshSettings = useCallback(() => {
    setSettings(settingsService.get())
  }, [])

  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || e.key === 'rs_admin_settings_v2') refreshSettings()
    }
    window.addEventListener(STORE_UPDATE_EVENT, refreshSettings)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(STORE_UPDATE_EVENT, refreshSettings)
      window.removeEventListener('storage', onStorage)
    }
  }, [refreshSettings])

  const maxQtyPerOrder = settings.maxQtyPerOrder || 20

  // Strictly isolate carts per UID and clear stale guest leftovers on logout/new login
  useEffect(() => {
    if (!authReady) return
    const nextUid = user?.id || null
    const prevUid = prevUserIdRef.current

    if (prevUid === undefined) {
      prevUserIdRef.current = nextUid
      if (nextUid) {
        setRawItems(cartService.load(nextUid))
      } else {
        const hasActiveGuestTabCart =
          typeof sessionStorage !== 'undefined' && sessionStorage.getItem(GUEST_SESSION_FLAG) === '1'
        if (hasActiveGuestTabCart) {
          const guestItems = cartService.load(null)
          guestAddedRef.current = guestItems.length > 0
          setRawItems(guestItems)
        } else {
          cartService.save([], null)
          guestAddedRef.current = false
          setRawItems([])
        }
      }
      cartHydratedRef.current = true
      return
    }

    if (prevUid === nextUid) return
    prevUserIdRef.current = nextUid

    if (!nextUid) {
      // Logout: clear in-memory cart and guest store so next login starts clean
      guestAddedRef.current = false
      if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(GUEST_SESSION_FLAG)
      cartService.save([], null)
      setRawItems([])
      return
    }

    if (!prevUid && nextUid) {
      // Guest -> Signed-in: only carry items the user added during this session
      const targetItems = cartService.load(nextUid)
      if (guestAddedRef.current && rawItems.length > 0) {
        const combined = mergeCartItems(targetItems, rawItems, maxQtyPerOrder)
        cartService.save([], null)
        if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(GUEST_SESSION_FLAG)
        guestAddedRef.current = false
        setRawItems(combined)
      } else {
        cartService.save([], null)
        if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(GUEST_SESSION_FLAG)
        guestAddedRef.current = false
        setRawItems(targetItems)
      }
      return
    }

    // Switched user account directly
    guestAddedRef.current = false
    setRawItems(cartService.load(nextUid))
  }, [authReady, user?.id, maxQtyPerOrder, rawItems])

  useEffect(() => {
    if (!authReady || !cartHydratedRef.current) return
    cartService.save(rawItems, user?.id || null)
    if (!user?.id && typeof sessionStorage !== 'undefined') {
      if (rawItems.length > 0) sessionStorage.setItem(GUEST_SESSION_FLAG, '1')
      else sessionStorage.removeItem(GUEST_SESSION_FLAG)
    }
  }, [authReady, rawItems, user?.id])

  // Purge stale unseeded local-demo items (no catalogItemId) when live catalogue is active
  useEffect(() => {
    if (!usingLiveLocations || !liveCatalogue || liveCatalogue.length === 0) return
    setRawItems((prev) => {
      const filtered = prev.filter((i) => Boolean(i.catalogItemId))
      return filtered.length === prev.length ? prev : filtered
    })
  }, [usingLiveLocations, liveCatalogue])

  // Live price re-sync: prioritize Firestore liveCatalogue prices, fallback to PricingContext in preview mode
  const items = useMemo(() => {
    return rawItems.map((item) => {
      const liveMatch = (liveCatalogue || []).find(
        (c) =>
          (item.catalogItemId && c.catalogItemId === item.catalogItemId) ||
          (item.productId &&
            String(c.productId || '').toLowerCase() === String(item.productId).toLowerCase() &&
            String(c.variantLabel || '').toLowerCase() === String(item.size || '').toLowerCase())
      )
      if (liveMatch) {
        const originalPrice = Math.round((Number(liveMatch.actualPricePaise) || 0) / 100)
        const livePrice = Math.round((Number(liveMatch.discountedPricePaise) || 0) / 100)
        const pct =
          originalPrice > livePrice && originalPrice > 0
            ? Math.round(((originalPrice - livePrice) / originalPrice) * 100)
            : 0
        return {
          ...item,
          catalogItemId: liveMatch.catalogItemId,
          productId: liveMatch.productId,
          varietyId: liveMatch.varietyId,
          name: liveMatch.productName || item.name,
          size: liveMatch.variantLabel || item.size,
          subtitle: `${liveMatch.variantLabel || item.size}${liveMatch.weight ? ` (${liveMatch.weight})` : ''} · ${districtName}`,
          price: livePrice,
          originalPrice: originalPrice || livePrice,
          hasDiscount: originalPrice > livePrice,
          discountPercent: pct,
          inStock: liveMatch.isOrderable !== false,
        }
      }

      if (usingLiveLocations && (liveCatalogue || []).length > 0) {
        return {
          ...item,
          originalPrice: Number(item.price) || 0,
          hasDiscount: false,
          discountPercent: 0,
          inStock: false,
        }
      }

      // Preview fallback: infer productId & size from legacy id (`alphonso-Medium-Pune`)
      const parts = String(item.id || '').split('-')
      const productId = item.productId || parts[0]
      const size = item.size || parts[1] || 'Medium'
      const itemCity = districtName === 'Bangalore' ? 'Bangalore' : parts[2] || districtName || 'Pune'
      const liveInfo = getPriceInfo(productId, size, itemCity, item.price)
      const originalPrice = liveInfo.original > 0 ? liveInfo.original : item.price
      const livePrice = liveInfo.final > 0 ? liveInfo.final : item.price
      return {
        ...item,
        productId,
        size,
        price: livePrice,
        originalPrice,
        hasDiscount: liveInfo.hasDiscount && originalPrice > livePrice,
        discountPercent: liveInfo.discountPercent || 0,
        inStock: liveInfo.inStock !== false,
      }
    })
  }, [rawItems, liveCatalogue, usingLiveLocations, getPriceInfo, districtName])

  const openCart = () => setIsOpen(true)
  const closeCart = () => setIsOpen(false)
  const toggleCart = () => setIsOpen((prev) => !prev)

  const addItem = (product, quantity = 1) => {
    const safeAdd = Math.max(1, Math.floor(Number(quantity) || 1))
    if (!user?.id) {
      guestAddedRef.current = true
      if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(GUEST_SESSION_FLAG, '1')
    }
    setRawItems((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        const nextQty = clampOrderQty(existing.quantity + safeAdd, maxQtyPerOrder)
        if (existing.quantity + safeAdd > maxQtyPerOrder) {
          setQtyNotice(`Maximum ${maxQtyPerOrder} dozens per item allowed per online order. For bulk orders, contact us on WhatsApp.`)
          setTimeout(() => setQtyNotice(''), 4000)
        }
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: nextQty } : item
        )
      }
      const nextQty = clampOrderQty(safeAdd, maxQtyPerOrder)
      return [
        ...prev,
        {
          id: product.id,
          catalogItemId: product.catalogItemId || null,
          productId: product.productId || String(product.id || '').split('-')[0],
          varietyId: product.varietyId || null,
          size: product.size || String(product.id || '').split('-')[1] || 'Medium',
          name: product.name,
          subtitle: product.subtitle || product.weight || '1 Dozen Box',
          price: product.price,
          image: product.image,
          slug: product.slug,
          quantity: nextQty,
        },
      ]
    })
    setIsOpen(true)
  }

  const updateQuantity = (id, delta) => {
    setRawItems((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item
          const rawNext = Math.floor(item.quantity + delta)
          if (rawNext > maxQtyPerOrder) {
            setQtyNotice(`Maximum ${maxQtyPerOrder} dozens per item per online order. Contact us for bulk orders.`)
            setTimeout(() => setQtyNotice(''), 4000)
            return { ...item, quantity: maxQtyPerOrder }
          }
          return { ...item, quantity: rawNext }
        })
        .filter((item) => item.quantity > 0)
    )
  }

  const removeItem = (id) => {
    setRawItems((prev) => prev.filter((item) => item.id !== id))
  }

  const clearCart = () => setRawItems([])

  const totalCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  )

  const originalSubtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.originalPrice * item.quantity, 0),
    [items]
  )

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items]
  )

  const discountSavings = Math.max(0, originalSubtotal - subtotal)

  const shippingInfo = useMemo(
    () => computeShippingFee(subtotal, shippingRule),
    [subtotal, shippingRule]
  )

  const shippingFee = items.length > 0 ? shippingInfo.fee : 0
  const grandTotal = subtotal + shippingFee

  const effectiveThreshold = shippingInfo.freeThreshold || FREE_SHIPPING_THRESHOLD
  const amountToFreeShipping = shippingInfo.isFree ? 0 : Math.max(0, effectiveThreshold - subtotal)
  const freeShippingProgress = shippingInfo.isFree
    ? 100
    : Math.min(100, (subtotal / effectiveThreshold) * 100)

  const value = {
    items,
    isOpen,
    openCart,
    closeCart,
    toggleCart,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    totalCount,
    originalSubtotal,
    subtotal,
    discountSavings,
    discountLabel: discountActive ? discountLabel : '',
    shippingFee,
    shippingInfo,
    grandTotal,
    amountToFreeShipping,
    freeShippingProgress,
    freeShippingThreshold: effectiveThreshold,
    maxQtyPerOrder,
    qtyNotice,
    checkoutEnabled: settings.checkoutEnabled !== false,
    maintenanceNote: settings.maintenanceNote || '',
    reservationMinutes: settings.reservationMinutes || 20,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within CartProvider')
  return ctx
}
