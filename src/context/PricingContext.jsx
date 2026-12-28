import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { pricingService, STORE_UPDATE_EVENT } from '../services/firebaseService'

const PricingContext = createContext(null)

export function applyDiscount(amount, config) {
  const base = Math.max(0, Math.round(Number(amount) || 0))
  const pct = config?.discountActive ? Math.max(0, Math.min(50, Number(config.discountPercent) || 0)) : 0
  if (pct <= 0) return { original: base, final: base, discountPercent: 0, hasDiscount: false }
  const final = Math.round(base * (1 - pct / 100))
  return { original: base, final, discountPercent: pct, hasDiscount: true }
}

export function PricingProvider({ children }) {
  const [config, setConfig] = useState(() => pricingService.getConfig())

  const refresh = useCallback(() => {
    setConfig(pricingService.getConfig())
  }, [])

  useEffect(() => {
    const onStorage = (e) => {
      if (!e.key || e.key === 'kh_pricing_v1') refresh()
    }
    window.addEventListener(STORE_UPDATE_EVENT, refresh)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(STORE_UPDATE_EVENT, refresh)
      window.removeEventListener('storage', onStorage)
    }
  }, [refresh])

  const getPriceInfo = useCallback(
    (productId, size = 'Medium', district = 'Pune', fallbackAmount = 0) => {
      const cityKey = district === 'Bangalore' ? 'Bangalore' : 'Pune'
      const v = config?.varieties?.[productId]
      const raw = v?.[cityKey]?.[size] ?? fallbackAmount
      return {
        ...applyDiscount(raw, config),
        inStock: v ? v.inStock !== false : true,
      }
    },
    [config]
  )

  const savePricing = useCallback(async (nextConfig) => {
    const res = await pricingService.saveConfig(nextConfig)
    if (res.ok) setConfig(res.config)
    return res
  }, [])

  const resetPricing = useCallback(async () => {
    const res = await pricingService.resetConfig()
    if (res.ok) setConfig(res.config)
    return res
  }, [])

  return (
    <PricingContext.Provider
      value={{
        config,
        discountPercent: config.discountActive ? config.discountPercent : 0,
        discountLabel: config.discountLabel,
        discountActive: Boolean(config.discountActive && config.discountPercent > 0),
        getPriceInfo,
        savePricing,
        resetPricing,
        refresh,
      }}
    >
      {children}
    </PricingContext.Provider>
  )
}

export function usePricing() {
  const ctx = useContext(PricingContext)
  if (!ctx) throw new Error('usePricing must be used inside PricingProvider')
  return ctx
}
