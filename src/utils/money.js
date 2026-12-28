/**
 * Integer-paise money & quantity helpers for RatnaSagar V2.
 * All financial calculations should be expressed in integer paise when persisted
 * to Firestore (₹1,500 = 150000 paise) to avoid floating-point rounding drift.
 */

export function rupeesToPaise(rupees) {
  const num = Number(rupees)
  if (!Number.isFinite(num) || num <= 0) return 0
  return Math.round(num * 100)
}

export function paiseToRupees(paise) {
  const num = Number(paise)
  if (!Number.isFinite(num) || num <= 0) return 0
  return Math.round(num / 100)
}

export function formatPaiseINR(paise) {
  const rupees = (Number(paise) || 0) / 100
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
  }).format(rupees)
}

export function formatRupeesINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0)
}

export function isWholeDozen(val) {
  const num = Number(val)
  return Number.isInteger(num) && num >= 1
}

export function clampOrderQty(qty, maxQty = 20) {
  const num = Math.floor(Number(qty) || 1)
  const cap = Math.max(1, Math.floor(Number(maxQty) || 20))
  return Math.max(1, Math.min(cap, num))
}

/**
 * Computes flat-fee shipping for a location, supporting an optional free-shipping threshold.
 * rule: { isActive, flatFee (INR), freeShippingThreshold (INR | null | 0) }
 */
export function computeShippingFee(subtotalINR, rule) {
  const subtotal = Math.max(0, Math.round(Number(subtotalINR) || 0))
  if (!rule || rule.isActive === false) return { fee: 0, freeThreshold: null, isFree: true, qualifiesFree: true }
  const flatFee = Math.max(0, Math.round(Number(rule.flatFee) || 0))
  const threshold = Number(rule.freeShippingThreshold) || 0
  if (flatFee === 0) return { fee: 0, freeThreshold: threshold || null, isFree: true, qualifiesFree: true }
  if (threshold > 0 && subtotal >= threshold) {
    return { fee: 0, freeThreshold: threshold, isFree: true, qualifiesFree: true }
  }
  return {
    fee: flatFee,
    freeThreshold: threshold > 0 ? threshold : null,
    isFree: false,
    qualifiesFree: false,
    amountToFree: threshold > 0 ? Math.max(0, threshold - subtotal) : 0,
  }
}

export function computeSavingsPercent(original, final) {
  const orig = Number(original) || 0
  const fin = Number(final) || 0
  if (orig <= 0 || fin >= orig) return 0
  return Math.round(((orig - fin) / orig) * 100)
}
