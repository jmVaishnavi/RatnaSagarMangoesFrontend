import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, MapPin, MessageCircle, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useLocationContext } from '../context/LocationContext'
import { buildOtherCityWhatsAppUrl } from '../config/siteConfig'
import { formatINR, PRODUCTS } from '../data/products'

export default function CartDrawer() {
  const {
    items,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    originalSubtotal,
    subtotal,
    discountSavings,
    discountLabel,
    shippingFee,
    shippingInfo,
    grandTotal,
    amountToFreeShipping,
    freeShippingProgress,
    maxQtyPerOrder,
    qtyNotice,
    checkoutEnabled,
    maintenanceNote,
  } = useCart()

  const { isAuthenticated } = useAuth()
  const { district, districtName, isServiceable, openPicker, customCity, usingLiveLocations } = useLocationContext()
  const navigate = useNavigate()

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) closeCart()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, closeCart])

  const handleCheckout = () => {
    if (!checkoutEnabled) return
    if (!isServiceable) {
      closeCart()
      openPicker()
      return
    }
    closeCart()
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: '/checkout',
          reason: 'Please log in or sign up to complete your online payment.',
        },
      })
      return
    }
    navigate('/checkout')
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-[70] bg-[#2C1A10]/60 backdrop-blur-[2px]"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Your crate"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            className="fixed inset-y-0 right-0 z-[80] flex w-full max-w-[440px] flex-col bg-[#F6F3EC] text-[#2C1A10] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#D6CEBF] px-6 py-5">
              <h2 className="font-editorial-semi text-[28px] leading-none tracking-[-0.02em]">
                Your crate
              </h2>
              <button
                type="button"
                onClick={closeCart}
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D6CEBF] text-[#2C1A10] hover:bg-[#EBE7DC]"
                aria-label="Close cart"
              >
                <X size={18} />
              </button>
            </div>

            {/* District & Shipping Progress Bar */}
            <div className="space-y-3 border-b border-[#D6CEBF] bg-[#EBE7DC] px-6 py-4">
              <button
                type="button"
                onClick={openPicker}
                className="flex w-full cursor-pointer items-center justify-between rounded-[14px] border border-[#D6CEBF] bg-[#F6F3EC] px-3.5 py-2 text-[14px] font-semibold"
              >
                <span className="flex items-center gap-2">
                  <MapPin size={15} className={isServiceable ? 'text-[#234B26]' : 'text-[#C97A16]'} />
                  <span>
                    Deliver to: {district === 'Other' ? 'Other city (WhatsApp)' : districtName}
                  </span>
                </span>
                <span className="text-[13px] text-[#6B3E26] underline">Change</span>
              </button>

              <div>
                <p className="mb-1.5 text-[13.5px] font-medium text-[#2C1A10]">
                  {!isServiceable
                    ? 'Outside serviceable districts — order via WhatsApp'
                    : usingLiveLocations
                      ? `Provisional prices for ${districtName} — authoritative shipping & total fetched at checkout`
                      : shippingInfo.isFree
                        ? `Free shipping unlocked for ${districtName}!`
                        : shippingInfo.freeThreshold
                          ? `Add ${formatINR(amountToFreeShipping)} more for free shipping in ${districtName}`
                          : `Flat shipping fee for ${districtName}: ${formatINR(shippingInfo.fee)}`}
                </p>
                <div className="h-[6px] w-full overflow-hidden rounded-full bg-[#B89572]/35">
                  <motion.div
                    initial={false}
                    animate={{ width: `${freeShippingProgress}%` }}
                    transition={{ duration: 0.35 }}
                    className="h-full rounded-full bg-[#E8AB37]"
                  />
                </div>
              </div>
            </div>

            {/* Checkout Paused Maintenance Banner */}
            {!checkoutEnabled && (
              <div className="flex items-start gap-2.5 border-b border-[#C97A16]/30 bg-[#FEF3D6] px-6 py-3 text-[13px] font-medium text-[#8C5208]">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <span>
                  {maintenanceNote || 'Online checkout is temporarily paused by the orchard team. Please check back shortly.'}
                </span>
              </div>
            )}

            {/* Max Qty Limit Notice */}
            {qtyNotice && (
              <div role="alert" className="border-b border-[#C97A16]/25 bg-[#F4D8CC] px-6 py-2.5 text-[12.5px] font-semibold text-[#9E2711]">
                {qtyNotice}
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#EBE7DC] text-[#6B3E26]">
                    <ShoppingBag size={24} />
                  </div>
                  <p className="text-[18px] font-semibold text-[#2C1A10]">
                    Your crate is empty
                  </p>
                  <p className="mt-1 max-w-[240px] text-[15px] text-[#66584D]">
                    Pick Alphonso, Pairi or Devgad mangoes to fill your crate.
                  </p>
                  <Link
                    to="/shop"
                    onClick={closeCart}
                    className="btn-gold mt-6 h-[48px] px-7 text-[15px]"
                  >
                    Browse mangoes
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#D6CEBF]">
                  <AnimatePresence initial={false}>
                    {items.map((item) => (
                      <motion.li
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: 24 }}
                        className="flex gap-4 py-5 first:pt-0"
                      >
                        <div className="flex h-[88px] w-[72px] shrink-0 items-center justify-center rounded-[14px] bg-[#EBE7DC] p-2">
                          <img
                            src={
                              (item.image && !String(item.image).startsWith('/src/'))
                                ? item.image
                                : (PRODUCTS.find((p) => p.id === item.productId || p.slug === item.slug)?.image || PRODUCTS[0].image)
                            }
                            alt={item.name}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-[17px] font-semibold text-[#2C1A10]">
                                {item.name}
                              </h3>
                              <p className="text-[13px] text-[#6B3E26]">{item.subtitle}</p>
                              {item.hasDiscount && (
                                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#E1EAE0] px-2 py-0.5 text-[11px] font-semibold text-[#234B26]">
                                  <Tag size={10} />
                                  {item.discountPercent}% OFF live
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="cursor-pointer p-1 text-[#66584D] hover:text-[#2C1A10]"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="inline-flex items-center gap-3 rounded-full border border-[#D6CEBF] bg-white px-2 py-1">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, -1)}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#2C1A10] hover:bg-[#EBE7DC]"
                                aria-label="Decrease quantity"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="min-w-[18px] text-center text-[15px] font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, 1)}
                                disabled={item.quantity >= maxQtyPerOrder}
                                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[#2C1A10] hover:bg-[#EBE7DC] disabled:opacity-40"
                                aria-label="Increase quantity"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                            <div className="text-right">
                              {item.hasDiscount && (
                                <span className="block text-[12px] text-[#66584D] line-through tabular-nums">
                                  {formatINR(item.originalPrice * item.quantity)}
                                </span>
                              )}
                              <span className="text-[17px] font-semibold text-[#2C1A10] tabular-nums">
                                {formatINR(item.price * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-[#D6CEBF] bg-[#F6F3EC] px-6 py-5">
                <div className="mb-4 space-y-1.5 text-[14.5px]">
                  {discountSavings > 0 && (
                    <>
                      <div className="flex justify-between text-[#66584D]">
                        <span>Original price</span>
                        <span className="line-through tabular-nums">{formatINR(originalSubtotal)}</span>
                      </div>
                      <div className="flex justify-between font-semibold text-[#234B26]">
                        <span>{discountLabel || 'Discount savings'}</span>
                        <span className="tabular-nums">− {formatINR(discountSavings)}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-[#66584D]">
                    <span>Items subtotal</span>
                    <span className="font-semibold text-[#2C1A10] tabular-nums">{formatINR(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#66584D]">
                    <span>Shipping ({districtName})</span>
                    <span className={`font-semibold tabular-nums ${shippingFee === 0 ? 'text-[#234B26]' : 'text-[#2C1A10]'}`}>
                      {shippingFee === 0 ? 'FREE' : formatINR(shippingFee)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[#D6CEBF] pt-2.5">
                    <span className="text-[16px] font-semibold text-[#2C1A10]">Estimated total</span>
                    <span className="font-editorial-semi text-[28px] text-[#2C1A10] tabular-nums">
                      {formatINR(grandTotal)}
                    </span>
                  </div>
                </div>

                {isServiceable ? (
                  <button
                    type="button"
                    disabled={!checkoutEnabled}
                    onClick={handleCheckout}
                    className="btn-gold h-[54px] w-full cursor-pointer text-[17px] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {checkoutEnabled
                      ? `Proceed to checkout · ${formatINR(grandTotal)}`
                      : 'Checkout paused temporarily'}
                  </button>
                ) : (
                  <a
                    href={buildOtherCityWhatsAppUrl(customCity)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-gold h-[54px] w-full text-[16px]"
                  >
                    <MessageCircle size={18} />
                    <span>Order on WhatsApp (Other city)</span>
                  </a>
                )}

                <p className="mt-3 text-center text-[13px] text-[#66584D]">
                  {isAuthenticated
                    ? `Online payment only · Max ${maxQtyPerOrder} doz / item`
                    : 'Login required before online checkout'}
                </p>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
