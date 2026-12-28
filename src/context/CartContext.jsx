import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { cartService, settingsService, STORE_UPDATE_EVENT } from '../services/firebaseService'
import { useAuth } from './AuthContext'
import { useLocationContext } from './LocationContext'
import { usePricing } from './PricingContext'
import { clampOrderQty, computeShippingFee } from '../utils/money'

const CartContext = createContext(null)

export const FREE_SHIPPING_THRESHOLD = 2000

export function CartProvider({ children }) {
  const { user } = useAuth()
  const { district, shippingRule } = useLocationContext()
  const { getPriceInfo, discountLabel, discountActive } = usePricing()

  const [rawItems, setRawItems] = useState(() => cartService.load(user?.id || null))
  const [isOpen, setIsOpen] = useState(false)
  const [settings, setSettings] = useState(() => settingsService.get())
  const [qtyNotice, setQtyNotice] = useState('')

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

  useEffect(() => {
    cartService.save(rawItems, user?.id || null)
  }, [rawItems, user?.id])

  const maxQtyPerOrder = settings.maxQtyPerOrder || 20

  // Live price re-sync: items always reflect current Admin pricing & discount %
  const items = useMemo(() => {
    return rawItems.map((item) => {
      // Infer productId & size from id (`alphonso-Medium-Pune`) when legacy cart entries omit them
      const parts = String(item.id || '').split('-')
      const productId = item.productId || parts[0]
      const size = item.size || parts[1] || 'Medium'
      const itemCity = district === 'Bangalore' ? 'Bangalore' : parts[2] || district || 'Pune'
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
  }, [rawItems, getPriceInfo, district])

  const openCart = () => setIsOpen(true)
  const closeCart = () => setIsOpen(false)
  const toggleCart = () => setIsOpen((prev) => !prev)

  const addItem = (product, quantity = 1) => {
    const safeAdd = Math.max(1, Math.floor(Number(quantity) || 1))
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
          productId: product.productId || String(product.id || '').split('-')[0],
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
