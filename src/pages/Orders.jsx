import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Package,
  Star,
  Truck,
  User,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ORDER_STATUSES, orderService } from '../services/firebaseService'
import { formatINR } from '../data/products'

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
          <p className="text-[15px] font-semibold text-[#234B26]">
            Thank you for your feedback!
          </p>
          <div className="flex items-center gap-0.5" aria-label={`Rated ${order.feedback.rating} of 5`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                size={16}
                className={
                  n <= order.feedback.rating
                    ? 'fill-[#C97A16] text-[#C97A16]'
                    : 'text-[#B89572]'
                }
              />
            ))}
          </div>
        </div>
        {order.feedback.comment && (
          <p className="mt-2 text-[15px] leading-[1.5] text-[#2C1A10]">
            &ldquo;{order.feedback.comment}&rdquo;
          </p>
        )}
      </div>
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!rating) {
      setError('Please select a star rating.')
      return
    }
    setError('')
    setSaving(true)
    const res = await orderService.submitFeedback(order.id, { rating, comment })
    setSaving(false)
    if (res.ok) onSubmitted(res.order)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 rounded-[22px] border border-[#E8AB37]/50 bg-[#EBE7DC] p-5 sm:p-6"
    >
      <p className="text-[16px] font-semibold text-[#2C1A10]">
        How were your RatnaSagar mangoes?
      </p>
      <p className="mt-1 text-[14px] text-[#66584D]">
        Your order has been delivered — share a quick review on sweetness, aroma and packaging.
      </p>

      {/* Interactive 5-Star Rating */}
      <div className="mt-4 flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = n <= (hoverRating || rating)
          return (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHoverRating(n)}
              onMouseLeave={() => setHoverRating(0)}
              aria-label={`Rate ${n} stars`}
              className="cursor-pointer transition-transform hover:scale-110"
            >
              <Star
                size={28}
                className={
                  filled
                    ? 'fill-[#E8AB37] text-[#C97A16]'
                    : 'text-[#B89572]'
                }
              />
            </button>
          )
        })}
        <span className="ml-2 text-[14px] font-semibold text-[#6B3E26]">
          {rating} / 5
        </span>
      </div>

      <textarea
        rows={3}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Write a short note about your mango experience (optional)..."
        className="mt-4 w-full rounded-[16px] border border-[#D6CEBF] bg-white px-4 py-3 text-[15px] text-[#2C1A10] placeholder:text-[#66584D]/70 focus:border-[#2C1A10] focus:outline-none"
      />

      {error && <p className="mt-2 text-[14px] text-[#C97A16]">{error}</p>}

      <button
        type="submit"
        disabled={saving}
        className="btn-gold mt-4 h-[46px] cursor-pointer px-6 text-[15px] disabled:opacity-60"
      >
        {saving ? 'Saving...' : 'Submit feedback'}
      </button>
    </form>
  )
}

export default function Orders() {
  const { user, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const newOrderId = location.state?.newOrderId || null

  const [orders, setOrders] = useState([])

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', {
        replace: true,
        state: {
          from: '/orders',
          reason: 'Please log in to track your orders and submit delivery feedback.',
        },
      })
      return
    }
    setOrders(orderService.getOrders(user?.id || null))
  }, [isAuthenticated, user?.id, navigate])

  const advanceStatus = async (order) => {
    const idx = ORDER_STATUSES.indexOf(order.status)
    if (idx < 0 || idx >= ORDER_STATUSES.length - 1) return
    const next = ORDER_STATUSES[idx + 1]
    const res = await orderService.updateStatus(order.id, next)
    if (res.ok) {
      setOrders((prev) => prev.map((o) => (o.id === order.id ? res.order : o)))
    }
  }

  const handleFeedbackSaved = (updatedOrder) => {
    setOrders((prev) => prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o)))
  }

  return (
    <section className="min-h-screen bg-[#EBE7DC] pt-[106px] pb-24 md:pt-[122px]">
      <div className="mx-auto max-w-[1000px] px-5 md:px-8 lg:px-10">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow mb-2">Order tracking</p>
            <h1 className="type-h2 text-[#2C1A10]">My orders.</h1>
            <p className="mt-3 text-[17px] text-[#66584D]">
              Track every RatnaSagar Mangoes crate from order placed through delivery and leave feedback.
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

        {/* Success banner right after online checkout */}
        {newOrderId && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 flex items-center gap-3 rounded-[22px] border border-[#234B26]/25 bg-[#E1EAE0] px-6 py-4 text-[#234B26]"
          >
            <CheckCircle2 size={22} className="shrink-0" />
            <p className="text-[16px] font-medium">
              Payment received! Order <strong>{newOrderId}</strong> has been placed successfully. Track its status below.
            </p>
          </motion.div>
        )}

        {orders.length === 0 ? (
          <div className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-12 text-center">
            <Package size={36} className="mx-auto text-[#6B3E26]" />
            <h2 className="type-h3 mt-4 text-[#2C1A10]">No orders yet</h2>
            <p className="mt-2 text-[16px] text-[#66584D]">
              Once you place an online order, its 3-step tracking status will appear here.
            </p>
            <Link to="/shop" className="btn-gold mt-7 h-[50px] px-7 text-[16px]">
              Browse mangoes
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const currentStepIdx = Math.max(0, ORDER_STATUSES.indexOf(order.status))
              const progressPct = (currentStepIdx / (STEPS.length - 1)) * 100
              const isDelivered = order.status === 'delivered'

              return (
                <motion.article
                  key={order.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-[28px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-[0_14px_38px_rgba(44,26,16,0.06)] sm:p-8"
                >
                  {/* Top Order Meta */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#D6CEBF] pb-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
                          {order.id}
                        </span>
                        <span className="rounded-full bg-[#E1EAE0] px-3 py-1 text-[12px] font-semibold text-[#234B26]">
                          Paid Online · {order.paymentMethod}
                        </span>
                      </div>
                      <p className="mt-2 text-[14px] text-[#66584D]">
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}{' '}
                        · {order.district} · Ref: {order.transactionId}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-editorial-semi text-[28px] leading-none text-[#2C1A10] tabular-nums">
                        {formatINR(order.subtotal)}
                      </p>
                      <p className="mt-1 text-[13px] text-[#6B3E26]">
                        {order.paymentDetail}
                      </p>
                    </div>
                  </div>

                  {/* Exact 3-Step Order Tracking Timeline */}
                  <div className="relative py-8">
                    {/* Track line behind steps */}
                    <div className="absolute top-[52px] right-[12%] left-[12%] h-[4px] rounded-full bg-[#D6CEBF]">
                      <motion.div
                        initial={false}
                        animate={{ width: `${progressPct}%` }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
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
                              className={`flex h-12 w-12 items-center justify-center rounded-full border-2 transition-colors ${
                                completed
                                  ? 'border-[#E8AB37] bg-[#2C1A10] text-[#E8AB37]'
                                  : 'border-[#D6CEBF] bg-[#EBE7DC] text-[#66584D]'
                              } ${isCurrent ? 'ring-4 ring-[#E8AB37]/30' : ''}`}
                            >
                              {completed && idx < currentStepIdx ? (
                                <Check size={20} strokeWidth={2.75} />
                              ) : (
                                <Icon size={20} />
                              )}
                            </div>
                            <span
                              className={`mt-3 text-[14px] font-semibold sm:text-[15px] ${
                                completed ? 'text-[#2C1A10]' : 'text-[#66584D]'
                              }`}
                            >
                              {idx + 1}. {step.label}
                            </span>
                            {order.statusHistory?.[step.id] && (
                              <span className="mt-0.5 text-[12px] text-[#6B3E26]">
                                {new Date(order.statusHistory[step.id]).toLocaleDateString('en-IN', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </span>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {/* Subtle demo status toggle so user can test Placed -> Shipped -> Delivered */}
                    {!isDelivered && (
                      <div className="mt-6 flex justify-center">
                        <button
                          type="button"
                          onClick={() => advanceStatus(order)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#B89572] bg-[#EBE7DC] px-4 py-1.5 text-[13px] font-semibold text-[#6B3E26] transition-colors hover:border-[#2C1A10] hover:text-[#2C1A10]"
                        >
                          <span>
                            Demo: Mark as{' '}
                            {ORDER_STATUSES[currentStepIdx + 1] === 'shipped'
                              ? 'Order Shipped'
                              : 'Order Delivered'}
                          </span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Items list */}
                  <div className="rounded-[18px] border border-[#D6CEBF] bg-[#EBE7DC]/60 p-4">
                    <ul className="space-y-2 text-[15px]">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between gap-3">
                          <span className="text-[#2C1A10]">
                            <strong>{item.name}</strong> ({item.subtitle}) × {item.quantity}
                          </span>
                          <span className="font-semibold tabular-nums text-[#2C1A10]">
                            {formatINR(item.price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {order.address?.street && (
                      <p className="mt-3 border-t border-[#D6CEBF] pt-2.5 text-[13px] text-[#66584D]">
                        Delivering to: {order.address.fullName}, {order.address.street}
                        {order.address.landmark ? `, ${order.address.landmark}` : ''},{' '}
                        {order.address.city} – {order.address.pincode} ({order.address.phone})
                      </p>
                    )}
                  </div>

                  {/* Post-delivery feedback form (appears strictly once Order Delivered!) */}
                  {isDelivered && (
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
