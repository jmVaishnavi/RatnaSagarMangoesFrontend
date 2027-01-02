import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  History,
  MessageCircle,
  Package,
  Star,
  Truck,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { orderService, STORE_UPDATE_EVENT, V2_STATUS_META } from '../services/firebaseService'
import { fetchCustomerOrders, fetchOrderStatusHistory } from '../services/firestore/customerApi'
import { buildWhatsAppUrl } from '../config/siteConfig'
import { formatINR } from '../data/products'
import { formatPaiseINR } from '../utils/money'

const STEPS = [
  { id: 'placed', label: 'Order Placed', icon: Package },
  { id: 'shipped', label: 'Order Shipped', icon: Truck },
  { id: 'delivered', label: 'Order Delivered', icon: CheckCircle2 },
]

function FeedbackCard({ order, onSubmitted }) {
  const [rating, setRating] = useState(5)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  if (order.feedback) {
    return (
      <div className="mt-6 rounded-[20px] border border-[#234B26]/20 bg-[#E1EAE0] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[15px] font-semibold text-[#234B26]">Thank you for your feedback!</p>
          <div className="flex items-center gap-0.5" aria-label={`Rated ${order.feedback.rating} of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                size={16}
                className={n <= order.feedback.rating ? 'fill-[#C97A16] text-[#C97A16]' : 'text-[#B89572]'}
              />
            ))}
          </div>
        </div>
        {order.feedback.comment && (
          <p className="mt-2 text-[15px] leading-[1.5] text-[#2C1A10]">&ldquo;{order.feedback.comment}&rdquo;</p>
        )}
      </div>
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!rating) { setError('Please select a star rating.'); return }
    setError('')
    setSaving(true)
    const res = await orderService.submitFeedback(order.id, { rating, comment })
    setSaving(false)
    if (res.ok) onSubmitted(res.order)
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 rounded-[22px] border border-[#E8AB37]/50 bg-[#EBE7DC] p-5 sm:p-6">
      <p className="text-[16px] font-semibold text-[#2C1A10]">How were your RatnaSagar mangoes?</p>
      <p className="mt-1 text-[14px] text-[#66584D]">Share a quick review on sweetness, aroma and packaging.</p>
      <div className="mt-4 flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHoverRating(n)}
            onMouseLeave={() => setHoverRating(0)}
            className="cursor-pointer transition-transform hover:scale-110"
          >
            <Star size={28} className={n <= (hoverRating || rating) ? 'fill-[#E8AB37] text-[#C97A16]' : 'text-[#B89572]'} />
          </button>
        ))}
        <span className="ml-2 text-[14px] font-semibold text-[#6B3E26]">{rating} / 5</span>
      </div>
      <textarea
        rows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Write a short note about your mango experience (optional)..."
        className="mt-4 w-full rounded-[16px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px]"
      />
      {error && <p className="mt-2 text-[14px] text-[#C97A16]">{error}</p>}
      <button type="submit" disabled={saving} className="btn-gold mt-4 h-[46px] cursor-pointer px-6 text-[15px]">
        {saving ? 'Saving...' : 'Submit feedback'}
      </button>
    </form>
  )
}

function toDisplayDate(val) {
  if (!val) return ''
  const d = val?.toDate ? val.toDate() : new Date(val)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default function Orders() {
  const { user, isAuthenticated, isFirebaseAuth, authReady, profileLoading, profileError, retryProfileInit } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const newOrderId = location.state?.newOrderId || null

  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [historyMap, setHistoryMap] = useState({})
  const [liveMode, setLiveMode] = useState(false)

  useEffect(() => {
    if (!authReady || profileLoading || profileError) return
    if (!isAuthenticated) {
      navigate('/login', {
        replace: true,
        state: {
          from: '/orders',
          reason: 'Please log in to track your orders and review history.',
        },
      })
      return
    }
    let active = true
    const refresh = async () => {
      setLoading(true)
      if (isFirebaseAuth && user?.uid) {
        const res = await fetchCustomerOrders(user.uid)
        if (!active) return
        if (res.ok && res.orders.length > 0) {
          setLiveMode(true)
          setOrders(res.orders)
          setLoading(false)
          // Load read-only statusHistory subcollections in parallel
          const entries = await Promise.all(
            res.orders.map(async (ord) => {
              const hRes = await fetchOrderStatusHistory(ord.id)
              return [ord.id, hRes.ok ? hRes.history : []]
            })
          )
          if (active) setHistoryMap(Object.fromEntries(entries))
          return
        }
        // Check if user placed a local preview order while Firestore catalogue isn't seeded yet
        const localDemoOrders = orderService.getOrders(user?.uid || user?.id || null).filter((o) => !String(o.id || '').startsWith('RS-84') && !String(o.id || '').startsWith('RS-79') && !String(o.id || '').startsWith('RS-65') && !String(o.id || '').startsWith('RS-61') && !String(o.id || '').startsWith('RS-88'))
        if (localDemoOrders.length > 0) {
          setLiveMode(false)
          setOrders(localDemoOrders)
          setLoading(false)
          return
        }
        setLiveMode(true)
        setOrders([])
        setLoading(false)
        return
      }
      setLiveMode(false)
      setOrders(orderService.getOrders(user?.id || null))
      setLoading(false)
    }
    refresh()
    window.addEventListener(STORE_UPDATE_EVENT, refresh)
    return () => {
      active = false
      window.removeEventListener(STORE_UPDATE_EVENT, refresh)
    }
  }, [authReady, profileLoading, isAuthenticated, isFirebaseAuth, user?.uid, user?.id, navigate])

  const handleFeedbackSaved = (updatedOrder) => {
    setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)))
  }

  if (!authReady || profileLoading) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-[#EBE7DC] pt-[106px] pb-24">
        <div className="flex flex-col items-center gap-3 text-[#6B3E26]">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D6CEBF] border-t-[#E8AB37]" />
          <p className="text-[15px] font-semibold">Loading your orders...</p>
        </div>
      </section>
    )
  }

  if (isAuthenticated && profileError) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-[#EBE7DC] px-5 pt-[106px] pb-24">
        <div className="w-full max-w-[520px] rounded-[28px] border border-[#9E2711]/30 bg-[#F6F3EC] p-8 text-center">
          <h1 className="type-h3 text-[#2C1A10]">Could not load your profile.</h1>
          <p role="alert" className="mt-3 text-[15px] text-[#9E2711]">{profileError}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={retryProfileInit} className="btn-gold h-[48px] cursor-pointer px-7 text-[15px]">
              Retry
            </button>
            <Link to="/profile" className="btn-crate-outline h-[48px] px-7 text-[15px]">
              Account options
            </Link>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="min-h-screen bg-[#EBE7DC] pt-[106px] pb-24 md:pt-[122px]">
      <div className="mx-auto max-w-[1000px] px-5 md:px-8 lg:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow mb-2">Order tracking</p>
            <h1 className="type-h2 text-[#2C1A10]">My orders.</h1>
            <p className="mt-3 text-[17px] text-[#66584D]">
              Track every RatnaSagar crate from confirmation through delivery. Payment status and fulfilment status are shown separately.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link to="/profile" className="btn-crate-outline h-[48px] px-5 text-[15px]">
              <User size={16} />
              <span>My profile</span>
            </Link>
            <Link to="/shop" className="btn-gold h-[48px] px-6 text-[15px]">
              Order more
            </Link>
          </div>
        </div>

        {newOrderId && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 flex items-center gap-3 rounded-[22px] border border-[#234B26]/25 bg-[#E1EAE0] px-6 py-4 text-[#234B26]"
          >
            <CheckCircle2 size={22} className="shrink-0" />
            <p className="text-[16px] font-medium">
              Payment verified! Order <strong>{newOrderId}</strong> is confirmed. Track its fulfilment below.
            </p>
          </motion.div>
        )}

        {loading ? (
          <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-12 text-center text-[#66584D]">
            Loading your orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-12 text-center">
            <Package size={36} className="mx-auto text-[#6B3E26]" />
            <h2 className="type-h3 mt-4 text-[#2C1A10]">No orders yet</h2>
            <p className="mt-2 text-[16px] text-[#66584D]">
              Once you place an online order, its immutable snapshot and status timeline will appear here.
            </p>
            <Link to="/shop" className="btn-gold mt-7 h-[50px] px-7 text-[16px]">
              Browse mangoes
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              // Support both live backend schema (`fulfilmentStatus`, `payment.status`, `totals.*Paise`) and legacy demo schema
              const fulfilment = order.fulfilmentStatus || order.v2Status || order.status || 'placed'
              const payStatus = order.payment?.status || order.paymentStatus || 'captured'
              const meta = V2_STATUS_META[fulfilment] || V2_STATUS_META.placed
              const isCancelled = fulfilment === 'cancelled' || fulfilment === 'expired' || fulfilment === 'payment_expired'
              const currentStepIdx = isCancelled ? -1 : Math.max(0, meta.customerStep)
              const progressPct = isCancelled ? 0 : (currentStepIdx / (STEPS.length - 1)) * 100
              const isDelivered = fulfilment === 'delivered'
              const orderLabel = order.orderNumber || order.id
              const cityLabel = order.location?.name || order.district || ''
              const addr = order.shippingAddress || order.address || {}
              const history = historyMap[order.id] || []

              const totalDisplay = order.totals?.totalPaise != null
                ? formatPaiseINR(order.totals.totalPaise)
                : formatINR(order.totalAmount ?? (Number(order.subtotal) || 0) + (Number(order.shippingFee) || 0))

              return (
                <motion.article
                  key={order.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-[0_14px_38px_rgba(44,26,16,0.06)] sm:p-8"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D6CEBF] pb-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
                          {orderLabel}
                        </span>
                        {/* Separate Fulfilment Badge */}
                        <span className={`rounded-full border px-3 py-1 text-[12px] font-semibold ${meta.badgeClass}`}>
                          Fulfilment: {meta.customerLabel}
                        </span>
                        {/* Separate Payment Badge */}
                        <span
                          className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
                            payStatus === 'paid' || payStatus === 'captured'
                              ? 'bg-[#E1EAE0] text-[#234B26]'
                              : payStatus === 'failed'
                                ? 'bg-[#F4D8CC] text-[#9E2711]'
                                : 'bg-[#FEF3D6] text-[#8C5208]'
                          }`}
                        >
                          Payment: {payStatus}
                        </span>
                      </div>
                      <p className="mt-2 text-[14px] text-[#66584D]">
                        {toDisplayDate(order.createdAt)} {cityLabel ? `· ${cityLabel}` : ''}
                        {order.payment?.razorpayPaymentId ? ` · Ref: ${order.payment.razorpayPaymentId}` : order.transactionId ? ` · Ref: ${order.transactionId}` : ''}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-editorial-semi text-[28px] leading-none text-[#2C1A10] tabular-nums">
                        {totalDisplay}
                      </p>
                    </div>
                  </div>

                  {isCancelled ? (
                    <div className="my-6 flex items-start gap-3 rounded-[18px] border border-[#9E2711]/30 bg-[#F4D8CC]/55 p-4 text-[#7D1E0C]">
                      <AlertCircle size={20} className="mt-0.5 shrink-0" />
                      <p className="font-semibold">
                        Order status: {fulfilment.replace(/_/g, ' ')}
                      </p>
                    </div>
                  ) : (
                    <div className="relative py-8">
                      <div className="absolute top-[52px] right-[12%] left-[12%] h-[4px] rounded-full bg-[#D6CEBF]">
                        <motion.div
                          initial={false}
                          animate={{ width: `${progressPct}%` }}
                          transition={{ duration: 0.5 }}
                          className="h-full rounded-full bg-[#E8AB37]"
                        />
                      </div>
                      <div className="relative grid grid-cols-3 gap-2">
                        {STEPS.map((step, idx) => {
                          const Icon = step.icon
                          const completed = idx <= currentStepIdx
                          const isCurrent = idx === currentStepIdx
                          return (
                            <div key={step.id} className="flex flex-col items-center text-center">
                              <div
                                className={`flex h-12 w-12 items-center justify-center rounded-full border-2 ${
                                  completed
                                    ? 'border-[#E8AB37] bg-[#2C1A10] text-[#E8AB37]'
                                    : 'border-[#D6CEBF] bg-[#EBE7DC] text-[#66584D]'
                                } ${isCurrent ? 'ring-4 ring-[#E8AB37]/30' : ''}`}
                              >
                                {completed && idx < currentStepIdx ? <Check size={20} strokeWidth={2.75} /> : <Icon size={20} />}
                              </div>
                              <span className={`mt-3 text-[14px] font-semibold ${completed ? 'text-[#2C1A10]' : 'text-[#66584D]'}`}>
                                {idx + 1}. {step.label}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* Immutable Items & Totals Snapshot */}
                  <div className="rounded-[18px] border border-[#D6CEBF] bg-[#EBE7DC]/60 p-4">
                    <ul className="space-y-2 text-[15px]">
                      {(order.items || []).map((item, i) => (
                        <li key={item.catalogItemId || item.id || i} className="flex justify-between gap-3">
                          <span className="text-[#2C1A10]">
                            <strong>{item.productName || item.name}</strong> ({item.variantLabel || item.subtitle || item.size}) × {item.quantity}
                          </span>
                          <span className="font-semibold tabular-nums text-[#2C1A10]">
                            {item.lineTotalPaise != null
                              ? formatPaiseINR(item.lineTotalPaise)
                              : formatINR((item.price || 0) * (item.quantity || 1))}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.totals && (
                      <div className="mt-3 space-y-1 border-t border-[#D6CEBF] pt-2.5 text-[13.5px]">
                        {order.totals.discountPaise > 0 && (
                          <div className="flex justify-between text-[#234B26]">
                            <span>Discount savings</span>
                            <span className="font-semibold tabular-nums">− {formatPaiseINR(order.totals.discountPaise)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-[#66584D]">
                          <span>Subtotal</span>
                          <span className="font-semibold text-[#2C1A10] tabular-nums">{formatPaiseINR(order.totals.subtotalPaise)}</span>
                        </div>
                        <div className="flex justify-between text-[#66584D]">
                          <span>Shipping</span>
                          <span className="font-semibold text-[#2C1A10] tabular-nums">{formatPaiseINR(order.totals.shippingPaise || 0)}</span>
                        </div>
                      </div>
                    )}

                    {(addr.addressLine1 || addr.street) && (
                      <p className="mt-3 border-t border-[#D6CEBF] pt-2.5 text-[13px] text-[#66584D]">
                        Delivering to: {addr.fullName}, {addr.addressLine1 || addr.street}
                        {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}
                        {addr.landmark ? `, ${addr.landmark}` : ''}, {addr.city}
                        {addr.state ? `, ${addr.state}` : ''} – {addr.pincode} ({addr.mobile || addr.phone})
                      </p>
                    )}
                  </div>

                  {/* Read-only Status Timeline from `orders/{id}/statusHistory` */}
                  {history.length > 0 && (
                    <div className="mt-4 rounded-[16px] border border-[#D6CEBF] bg-white p-4">
                      <p className="mb-2 flex items-center gap-1.5 text-[12px] font-bold tracking-[0.05em] text-[#6B3E26] uppercase">
                        <History size={13} /> Status Timeline
                      </p>
                      <ol className="space-y-1.5 border-l-2 border-[#E8AB37]/60 pl-3.5 text-[13px]">
                        {history.map((evt) => (
                          <li key={evt.id}>
                            <span className="font-semibold text-[#2C1A10]">{String(evt.status || '').replace(/_/g, ' ')}</span>
                            <span className="text-[#66584D]"> · {toDisplayDate(evt.createdAt)}</span>
                            {evt.note && <p className="text-[#66584D]">{evt.note}</p>}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* No customer cancel button — direct to contact business */}
                  {!isDelivered && !isCancelled && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-2.5 text-[13px] text-[#66584D]">
                      <span>Need to cancel or update delivery details? Contact our team.</span>
                      <a
                        href={buildWhatsAppUrl(`Hello RatnaSagar, I need help with my order ${orderLabel}.`, cityLabel || 'Pune')}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-[#6B3E26] hover:text-[#2C1A10]"
                      >
                        <MessageCircle size={14} />
                        <span>Contact on WhatsApp</span>
                      </a>
                    </div>
                  )}

                  {/* Demo feedback only when NOT in read-only live Firestore mode (`orders` has allow write: if false) */}
                  {!liveMode && isDelivered && (
                    <FeedbackCard order={order} onSubmitted={handleFeedbackSaved} />
                  )}
                </motion.article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
