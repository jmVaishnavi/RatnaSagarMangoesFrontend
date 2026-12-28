import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Ban,
  ChevronDown,
  ChevronUp,
  History,
  MapPin,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Star,
  Truck,
  X,
} from 'lucide-react'
import {
  locationsService,
  orderService,
  STORE_UPDATE_EVENT,
  V2_ORDER_STATUSES,
  V2_STATUS_META,
} from '../services/firebaseService'
import { formatINR } from '../data/products'
import { useAdminAuth } from './AdminAuthContext'

export default function OrdersPage() {
  const { admin } = useAdminAuth()
  const [orders, setOrders] = useState([])
  const [locations, setLocations] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)
  const [toast, setToast] = useState('')

  // Dispatch / tracking inline edits
  const [trackDrafts, setTrackDrafts] = useState({})

  // Cancel modal
  const [cancelModalOrder, setCancelModalOrder] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [restoreStock, setRestoreStock] = useState(true)

  // Manual refund modal
  const [refundModalOrder, setRefundModalOrder] = useState(null)
  const [refundId, setRefundId] = useState('')
  const [refundAmount, setRefundAmount] = useState('')
  const [refundNote, setRefundNote] = useState('')

  const loadOrders = useCallback(() => {
    setOrders(orderService.getAllOrders())
    setLocations(locationsService.getAll())
  }, [])

  useEffect(() => {
    loadOrders()
    window.addEventListener(STORE_UPDATE_EVENT, loadOrders)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadOrders)
  }, [loadOrders])

  const flash = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((o) => {
      const v2 = o.v2Status || (o.status === 'placed' ? 'confirmed' : o.status)
      if (statusFilter !== 'all' && v2 !== statusFilter) return false
      if (districtFilter !== 'all' && o.district !== districtFilter) return false
      if (!q) return true
      return (
        String(o.id || '').toLowerCase().includes(q) ||
        String(o.userName || '').toLowerCase().includes(q) ||
        String(o.userEmail || '').toLowerCase().includes(q) ||
        String(o.address?.phone || '').toLowerCase().includes(q) ||
        String(o.trackingId || '').toLowerCase().includes(q)
      )
    })
  }, [orders, search, statusFilter, districtFilter])

  const handleStatusUpdate = async (order, nextStatus, extra = {}) => {
    if (nextStatus === 'cancelled') {
      setCancelModalOrder(order)
      setCancelReason('')
      setRestoreStock(true)
      return
    }
    const res = await orderService.updateStatus(order.id, nextStatus, {
      actor: admin,
      ...extra,
    })
    if (res.ok) {
      loadOrders()
      flash(`${order.id} updated to ${V2_STATUS_META[nextStatus]?.label || nextStatus}.`)
    }
  }

  const handleSaveTracking = async (order) => {
    const d = trackDrafts[order.id] || {}
    const res = await orderService.updateStatus(order.id, order.v2Status || order.status, {
      actor: admin,
      courier: d.courier ?? order.courier ?? '',
      trackingId: d.trackingId ?? order.trackingId ?? '',
      note: d.note || 'Updated dispatch / tracking details',
    })
    if (res.ok) {
      setTrackDrafts((prev) => ({ ...prev, [order.id]: { ...d, note: '' } }))
      loadOrders()
      flash(`Saved tracking & audit note for ${order.id}.`)
    }
  }

  const handleConfirmCancel = async (e) => {
    e.preventDefault()
    if (!cancelModalOrder) return
    const res = await orderService.cancelOrder(cancelModalOrder.id, {
      reason: cancelReason.trim() || 'Cancelled by admin',
      restoreStock,
      actor: admin,
    })
    setCancelModalOrder(null)
    if (res.ok) {
      loadOrders()
      flash(`Order ${cancelModalOrder.id} cancelled${restoreStock ? ' & stock restored.' : '.'}`)
    } else {
      flash(res.error)
    }
  }

  const handleConfirmRefund = async (e) => {
    e.preventDefault()
    if (!refundModalOrder) return
    const gross = Number(refundModalOrder.totalAmount ?? refundModalOrder.subtotal) || 0
    const amt = Math.round(Number(refundAmount) || 0)
    const status = amt >= gross ? 'full' : amt > 0 ? 'partial' : 'none'
    const res = await orderService.recordManualRefund(refundModalOrder.id, {
      refundId,
      amount: amt,
      status,
      note: refundNote,
      actor: admin,
    })
    setRefundModalOrder(null)
    if (res.ok) {
      loadOrders()
      flash(`Recorded ${status} manual refund (${formatINR(amt)}) for ${refundModalOrder.id}.`)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">Order Fulfilment &amp; Audit</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Orders, tracking &amp; refunds.
          </h1>
          <p className="mt-2 text-[15.5px] text-[#66584D]">
            Full 8-status operations, courier tracking IDs, admin-only cancellations with stock-restore choice, manual Razorpay refund records, and append-only audit timeline.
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
        <div className="relative flex-1 lg:max-w-[340px]">
          <Search size={17} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-[#6B3E26]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order ID, name, phone, AWB..."
            className="w-full rounded-full border border-[#D6CEBF] bg-white py-2.5 pr-4 pl-10 text-[14px] focus:border-[#C97A16] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="cursor-pointer rounded-full border border-[#D6CEBF] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#2C1A10]"
          >
            <option value="all">All statuses ({orders.length})</option>
            {V2_ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{V2_STATUS_META[s]?.label || s}</option>
            ))}
          </select>

          <select
            aria-label="Filter by district"
            value={districtFilter}
            onChange={(e) => setDistrictFilter(e.target.value)}
            className="cursor-pointer rounded-full border border-[#D6CEBF] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#2C1A10]"
          >
            <option value="all">All locations</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>{loc.name}</option>
            ))}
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
            const v2 = order.v2Status || (order.status === 'placed' ? 'confirmed' : order.status)
            const meta = V2_STATUS_META[v2] || V2_STATUS_META.confirmed
            const grandTotal = order.totalAmount ?? (Number(order.subtotal) || 0) + (Number(order.shippingFee) || 0)
            const draft = trackDrafts[order.id] || {
              courier: order.courier || '',
              trackingId: order.trackingId || '',
              note: '',
            }

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_6px_22px_rgba(44,26,16,0.04)]"
              >
                <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-editorial-semi text-[23px] leading-none text-[#2C1A10]">
                        {order.id}
                      </span>
                      <span className="rounded-full bg-[#E1EAE0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#234B26]">
                        {order.paymentStatus === 'refunded'
                          ? 'Refunded'
                          : order.paymentStatus === 'partially_refunded'
                            ? 'Partial Refund'
                            : `Paid · ${order.paymentMethod}`}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EBE7DC] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#6B3E26]">
                        <MapPin size={12} /> {order.district}
                      </span>
                      {order.stockRestored && (
                        <span className="rounded-full bg-[#FEF3D6] px-2.5 py-0.5 text-[11px] font-bold text-[#8C5208]">
                          Stock Restored
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-[14.5px] font-medium text-[#2C1A10]">
                      {order.userName || 'Guest'}{' '}
                      <span className="font-normal text-[#66584D]">
                        · {order.address?.phone || order.userEmail}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-[#66584D]">
                      {new Date(order.createdAt).toLocaleString('en-IN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}{' '}
                      · Ref: {order.transactionId}
                      {order.trackingId ? ` · AWB: ${order.trackingId}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-editorial-semi text-[24px] tabular-nums text-[#2C1A10]">
                      {formatINR(grandTotal)}
                    </span>

                    <select
                      aria-label={`Update status for ${order.id}`}
                      value={v2}
                      onChange={(e) => handleStatusUpdate(order, e.target.value)}
                      className={`cursor-pointer rounded-full border px-3.5 py-2 text-[12.5px] font-semibold focus:outline-none ${meta.badgeClass}`}
                    >
                      {V2_ORDER_STATUSES.map((s) => (
                        <option key={s} value={s} className="bg-white text-[#2C1A10]">
                          {V2_STATUS_META[s]?.label || s}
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
                  <div className="space-y-5 border-t border-[#D6CEBF] bg-[#EBE7DC]/55 p-5 text-[14px]">
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                      {/* Snapshot & Pricing */}
                      <div className="rounded-[16px] border border-[#D6CEBF] bg-white p-4">
                        <p className="mb-2 text-[12px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
                          Order Snapshot &amp; Totals
                        </p>
                        <ul className="space-y-1.5">
                          {(order.items || []).map((item) => (
                            <li key={item.id} className="flex justify-between gap-3">
                              <span>
                                <strong>{item.name}</strong>{item.size ? ` (${item.size})` : item.subtitle ? ` (${item.subtitle})` : ''} × {item.quantity}
                              </span>
                              <span className="font-semibold tabular-nums">
                                {formatINR(item.price * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <div className="mt-3 space-y-1 border-t border-[#D6CEBF] pt-2 text-[13px]">
                          <div className="flex justify-between text-[#66584D]">
                            <span>Subtotal</span>
                            <span className="tabular-nums">{formatINR(order.subtotal)}</span>
                          </div>
                          {Number(order.discountSavings) > 0 && (
                            <div className="flex justify-between text-[#234B26]">
                              <span>Discount savings</span>
                              <span className="tabular-nums">− {formatINR(order.discountSavings)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-[#66584D]">
                            <span>Shipping ({order.district})</span>
                            <span className="tabular-nums">{formatINR(order.shippingFee || 0)}</span>
                          </div>
                          {Number(order.refundAmount) > 0 && (
                            <div className="flex justify-between font-semibold text-[#9E2711]">
                              <span>Manual refund ({order.refundId || 'Razorpay'})</span>
                              <span className="tabular-nums">− {formatINR(order.refundAmount)}</span>
                            </div>
                          )}
                          <div className="flex justify-between border-t border-[#D6CEBF] pt-1.5 text-[15px] font-bold text-[#2C1A10]">
                            <span>Total</span>
                            <span className="tabular-nums">{formatINR(grandTotal)}</span>
                          </div>
                        </div>
                        <p className="mt-3 border-t border-[#D6CEBF] pt-2 text-[12.5px] text-[#66584D]">
                          {order.address?.fullName}, {order.address?.street}
                          {order.address?.landmark ? `, ${order.address.landmark}` : ''},{' '}
                          {order.address?.city} – {order.address?.pincode} ({order.address?.phone})
                        </p>
                      </div>

                      {/* Courier Tracking & Admin Actions */}
                      <div className="space-y-4">
                        <div className="rounded-[16px] border border-[#D6CEBF] bg-white p-4">
                          <p className="mb-2.5 flex items-center gap-1.5 text-[12px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
                            <Truck size={14} /> Courier &amp; Tracking ID
                          </p>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <input
                              type="text"
                              placeholder="Courier (e.g. BlueDart)"
                              value={draft.courier}
                              onChange={(e) =>
                                setTrackDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: { ...draft, courier: e.target.value },
                                }))
                              }
                              className="rounded-[10px] border border-[#D6CEBF] px-3 py-2 text-[13.5px]"
                            />
                            <input
                              type="text"
                              placeholder="Tracking / AWB ID"
                              value={draft.trackingId}
                              onChange={(e) =>
                                setTrackDrafts((prev) => ({
                                  ...prev,
                                  [order.id]: { ...draft, trackingId: e.target.value },
                                }))
                              }
                              className="rounded-[10px] border border-[#D6CEBF] px-3 py-2 text-[13.5px]"
                            />
                          </div>
                          <input
                            type="text"
                            placeholder="Audit note (optional)"
                            value={draft.note}
                            onChange={(e) =>
                              setTrackDrafts((prev) => ({
                                ...prev,
                                [order.id]: { ...draft, note: e.target.value },
                              }))
                            }
                            className="mt-2.5 w-full rounded-[10px] border border-[#D6CEBF] px-3 py-2 text-[13.5px]"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveTracking(order)}
                            className="btn-gold mt-3 h-9 cursor-pointer px-4 text-[13px]"
                          >
                            <Save size={13} />
                            <span>Save tracking &amp; log</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setRefundModalOrder(order)
                              setRefundId(order.refundId || '')
                              setRefundAmount(String(order.refundAmount || grandTotal))
                              setRefundNote(order.refundNote || '')
                            }}
                            className="btn-crate-outline h-10 cursor-pointer px-4 text-[13px]"
                          >
                            <RotateCcw size={14} />
                            <span>Record manual refund</span>
                          </button>

                          {v2 !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => {
                                setCancelModalOrder(order)
                                setCancelReason('')
                                setRestoreStock(true)
                              }}
                              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#9E2711]/45 bg-[#F4D8CC]/45 px-4 text-[13px] font-semibold text-[#9E2711] hover:bg-[#9E2711] hover:text-white"
                            >
                              <Ban size={14} />
                              <span>Cancel order</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Append-only Status Audit Timeline */}
                    <div className="rounded-[16px] border border-[#D6CEBF] bg-white p-4">
                      <p className="mb-3 flex items-center gap-1.5 text-[12px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
                        <History size={14} /> Status History &amp; Audit Trail
                      </p>
                      <ol className="space-y-2 border-l-2 border-[#E8AB37]/60 pl-4 text-[13px]">
                        {(order.statusLog || []).map((entry, idx) => (
                          <li key={idx}>
                            <span className="font-bold text-[#2C1A10]">{entry.label}</span>{' '}
                            <span className="text-[#6B3E26]">by {entry.actor}</span>{' '}
                            <span className="text-[#66584D]">
                              · {new Date(entry.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                            </span>
                            {entry.note && <p className="text-[#66584D]">{entry.note}</p>}
                          </li>
                        ))}
                      </ol>
                    </div>

                    {order.feedback && (
                      <div className="rounded-[14px] border border-[#234B26]/20 bg-[#E1EAE0] p-4">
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

      {/* Cancel Order Modal */}
      {cancelModalOrder && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2C1A10]/60 p-4 backdrop-blur-[2px]">
          <form onSubmit={handleConfirmCancel} className="w-full max-w-[460px] rounded-[24px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-editorial-semi text-[26px] text-[#9E2711]">Cancel {cancelModalOrder.id}?</h2>
                <p className="mt-1 text-[13.5px] text-[#66584D]">Admin-only cancellation. Recorded permanently in audit history.</p>
              </div>
              <button type="button" onClick={() => setCancelModalOrder(null)} className="cursor-pointer p-1 text-[#66584D]">
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-[13px] font-semibold text-[#2C1A10]">Cancellation reason *</label>
                <input
                  type="text"
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Customer requested over WhatsApp"
                  className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-[14px] border border-[#D6CEBF] bg-[#EBE7DC] p-3.5 text-[13.5px]">
                <input
                  type="checkbox"
                  checked={restoreStock}
                  disabled={cancelModalOrder.stockRestored}
                  onChange={(e) => setRestoreStock(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#2C1A10]"
                />
                <span>
                  <strong>Restore ordered quantity back to physical stock?</strong>
                  <span className="block text-[12px] text-[#66584D]">
                    {cancelModalOrder.stockRestored
                      ? 'Stock was already restored for this order (double-restore prevented).'
                      : 'Safe idempotent check ensures stock is only added back once.'}
                  </span>
                </span>
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button type="button" onClick={() => setCancelModalOrder(null)} className="btn-crate-outline h-10 cursor-pointer px-4 text-[13.5px]">
                Keep order
              </button>
              <button type="submit" className="h-10 cursor-pointer rounded-full bg-[#9E2711] px-5 text-[13.5px] font-semibold text-white hover:bg-[#7D1E0C]">
                Confirm cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manual Refund Recording Modal */}
      {refundModalOrder && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2C1A10]/60 p-4 backdrop-blur-[2px]">
          <form onSubmit={handleConfirmRefund} className="w-full max-w-[460px] rounded-[24px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-editorial-semi text-[26px] text-[#2C1A10]">Record manual refund</h2>
                <p className="mt-1 text-[13px] text-[#66584D]">
                  Refunds are issued manually in Razorpay Dashboard (no auto-refund API in V1). Save the reference here for reports.
                </p>
              </div>
              <button type="button" onClick={() => setRefundModalOrder(null)} className="cursor-pointer p-1 text-[#66584D]">
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-[13px] font-semibold">Razorpay Refund ID</label>
                <input
                  type="text"
                  value={refundId}
                  onChange={(e) => setRefundId(e.target.value)}
                  placeholder="rfnd_Q8x92..."
                  className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-semibold">
                  Refund Amount (₹ · max {formatINR(refundModalOrder.totalAmount ?? refundModalOrder.subtotal)})
                </label>
                <input
                  type="number"
                  min={0}
                  max={refundModalOrder.totalAmount ?? refundModalOrder.subtotal}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px] font-semibold tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[13px] font-semibold">Note</label>
                <input
                  type="text"
                  value={refundNote}
                  onChange={(e) => setRefundNote(e.target.value)}
                  placeholder="e.g. Refunded due to transit damage"
                  className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button type="button" onClick={() => setRefundModalOrder(null)} className="btn-crate-outline h-10 cursor-pointer px-4 text-[13.5px]">
                Close
              </button>
              <button type="submit" className="btn-gold h-10 cursor-pointer px-5 text-[13.5px]">
                Save refund record
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
