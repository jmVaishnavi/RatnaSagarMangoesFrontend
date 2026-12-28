import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, MapPin, RefreshCw, Search, Star } from 'lucide-react'
import { orderService, ORDER_STATUSES, STORE_UPDATE_EVENT } from '../services/firebaseService'
import { formatINR } from '../data/products'

const STATUS_STYLE = {
  placed: 'bg-[#F4D8CC] text-[#9E2711] border-[#C97A16]/30',
  shipped: 'bg-[#FEF3D6] text-[#8C5208] border-[#E8AB37]/45',
  delivered: 'bg-[#E1EAE0] text-[#234B26] border-[#234B26]/25',
}

const STATUS_LABELS = {
  placed: '1. Order Placed',
  shipped: '2. Order Shipped',
  delivered: '3. Order Delivered',
}

export default function OrdersPage() {
  const [orders, setOrders] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)
  const [toast, setToast] = useState('')

  const loadOrders = useCallback(() => {
    setOrders(orderService.getAllOrders())
  }, [])

  useEffect(() => {
    loadOrders()
    window.addEventListener(STORE_UPDATE_EVENT, loadOrders)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadOrders)
  }, [loadOrders])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false
      if (districtFilter !== 'all' && o.district !== districtFilter) return false
      if (!q) return true
      return (
        String(o.id || '').toLowerCase().includes(q) ||
        String(o.userName || '').toLowerCase().includes(q) ||
        String(o.userEmail || '').toLowerCase().includes(q) ||
        String(o.address?.phone || '').toLowerCase().includes(q)
      )
    })
  }, [orders, search, statusFilter, districtFilter])

  const handleStatusUpdate = async (orderId, nextStatus) => {
    const res = await orderService.updateStatus(orderId, nextStatus)
    if (res.ok) {
      loadOrders()
      setToast(`${orderId} updated to ${STATUS_LABELS[nextStatus]}`)
      setTimeout(() => setToast(''), 2500)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">Order Fulfilment</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Orders &amp; delivery status.
          </h1>
          <p className="mt-2 text-[15.5px] text-[#66584D]">
            Update delivery progress across the 3-step tracker synced live with customers.
          </p>
        </div>

        <button
          type="button"
          onClick={loadOrders}
          className="btn-crate-outline h-11 cursor-pointer px-4 text-[14px]"
        >
          <RefreshCw size={15} />
          <span>Refresh</span>
        </button>
      </div>

      {toast && (
        <div role="status" className="rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]">
          {toast}
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col gap-4 rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-[380px]">
          <Search size={17} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#6B3E26]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, name, phone..."
            className="w-full rounded-full border border-[#D6CEBF] bg-white py-2.5 pr-4 pl-10 text-[14.5px] focus:border-[#C97A16] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'all', label: `All (${orders.length})` },
            { id: 'placed', label: 'Placed' },
            { id: 'shipped', label: 'Shipped' },
            { id: 'delivered', label: 'Delivered' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                statusFilter === f.id
                  ? 'bg-[#2C1A10] text-[#E8AB37]'
                  : 'border border-[#D6CEBF] bg-[#EBE7DC] text-[#2C1A10] hover:border-[#6B3E26]'
              }`}
            >
              {f.label}
            </button>
          ))}

          <select
            aria-label="Filter by district"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="cursor-pointer rounded-full border border-[#D6CEBF] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
          >
            <option value="all">All districts</option>
            <option value="Pune">Pune</option>
            <option value="Bangalore">Bangalore</option>
          </select>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-[24px] border border-[#D6CEBF] bg-[#F6F3EC] p-12 text-center text-[#66584D]">
            No orders match your current search or filter.
          </div>
        ) : (
          filtered.map((order) => {
            const expanded = expandedId === order.id
            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_6px_22px_rgba(44,26,16,0.04)]"
              >
                <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-editorial-semi text-[23px] leading-none text-[#2C1A10]">
                        {order.id}
                      </span>
                      <span className="rounded-full bg-[#E1EAE0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#234B26]">
                        Paid Online · {order.paymentMethod}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EBE7DC] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#6B3E26]">
                        <MapPin size={12} /> {order.district}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[14.5px] font-medium text-[#2C1A10]">
                      {order.userName || 'Guest'}{' '}
                      <span className="font-normal text-[#66584D]">
                        · {order.address?.phone || order.userEmail}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#66584D]">
                      {new Date(order.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}{' '}
                      · Ref: {order.transactionId}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-editorial-semi text-[24px] tabular-nums text-[#2C1A10]">
                      {formatINR(order.subtotal)}
                    </span>

                    <select
                      aria-label={`Update status for ${order.id}`}
                      value={order.status}
                      onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                      className={`cursor-pointer rounded-full border px-3.5 py-2 text-[13px] font-semibold focus:outline-none ${STATUS_STYLE[order.status] || ''}`}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-white text-[#2C1A10]">
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : order.id)}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D6CEBF] bg-[#EBE7DC] text-[#2C1A10] hover:border-[#6B3E26]"
                      aria-label={expanded ? 'Collapse details' : 'Expand details'}
                    >
                      {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-[#D6CEBF] bg-[#EBE7DC]/55 p-5 text-[14.5px]">
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                        <p className="mb-2 text-[12.5px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
                          Items Ordered
                        </p>
                        <ul className="space-y-1.5">
                          {(order.items || []).map((item) => (
                            <li key={item.id} className="flex justify-between gap-3">
                              <span>
                                <strong>{item.name}</strong> ({item.size}) × {item.quantity}
                              </span>
                              <span className="font-semibold tabular-nums">
                                {formatINR(item.price * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <p className="mb-2 text-[12.5px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
                          Delivery Address &amp; Payment
                        </p>
                        <p className="text-[#2C1A10]">
                          {order.address?.fullName}, {order.address?.street}
                          {order.address?.landmark ? `, ${order.address.landmark}` : ''},{' '}
                          {order.address?.city} – {order.address?.pincode}
                        </p>
                        <p className="mt-1 text-[13px] text-[#66584D]">
                          Phone: {order.address?.phone} · Payment: {order.paymentMethod} ({order.paymentDetail})
                        </p>
                      </div>
                    </div>

                    {order.feedback && (
                      <div className="mt-4 rounded-[14px] border border-[#234B26]/20 bg-[#E1EAE0] p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#234B26]">Customer Feedback</span>
                          <span className="inline-flex items-center gap-1 font-bold text-[#C97A16]">
                            <Star size={14} className="fill-[#E8AB37] text-[#C97A16]" />
                            {order.feedback.rating} / 5
                          </span>
                        </div>
                        {order.feedback.comment && (
                          <p className="mt-1 text-[#2C1A10]">&ldquo;{order.feedback.comment}&rdquo;</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>
    </div>
  )
}
