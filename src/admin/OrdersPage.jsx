import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Ban,
  ChevronDown,
  ChevronUp,
  History,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from 'lucide-react'
import {
  locationsService,
  orderService,
  STORE_UPDATE_EVENT,
  V2_STATUS_META,
} from '../services/firebaseService'
import {
  adminFetchLocations,
  adminFetchOrderHistory,
  adminFetchOrders,
  cancelOrderCallable,
  recordManualRefundCallable,
  updateOrderStatusCallable,
} from '../services/firestore/adminApi'
import { formatINR } from '../data/products'
import { formatPaiseINR, rupeesToPaise } from '../utils/money'
import { useAdminAuth } from './AdminAuthContext'

const NEXT_ALLOWED = {
  confirmed: 'processing',
  processing: 'shipped',
  shipped: 'delivered',
}

function toDisplayDate(val) {
  if (!val) return ''
  const d = val?.toDate ? val.toDate() : new Date(val)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}

export default function OrdersPage() {
  const { admin, isFirebaseAdmin } = useAdminAuth()
  const [orders, setOrders] = useState([])
  const [locations, setLocations] = useState([])
  const [historyMap, setHistoryMap] = useState({})
  const [viewTab, setViewTab] = useState('paid') // 'paid' | 'failed'
  const [search, setSearch] = useState('')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)
  const [noteDrafts, setNoteDrafts] = useState({})
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Cancel modal (both restoreStock & refundRequired required by backend!)
  const [cancelOrder, setCancelOrder] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [restoreStock, setRestoreStock] = useState(true)
  const [refundRequired, setRefundRequired] = useState(true)

  // Manual refund modal (`rfnd_...` + amountPaise on cancelled orders w/ refundRequired: true)
  const [refundOrder, setRefundOrder] = useState(null)
  const [refundId, setRefundId] = useState('')
  const [refundRupees, setRefundRupees] = useState('')
  const [refundNote, setRefundNote] = useState('')

  const loadOrders = useCallback(async () => {
    if (isFirebaseAdmin) {
      const [ordRes, locRes] = await Promise.all([adminFetchOrders(), adminFetchLocations()])
      if (ordRes.ok) setOrders(ordRes.orders)
      else setError(ordRes.error || 'Could not load orders.')
      if (locRes.ok) setLocations(locRes.locations)
      return
    }
    setOrders(orderService.getAllOrders())
    setLocations(locationsService.getAll())
  }, [isFirebaseAdmin])

  useEffect(() => {
    loadOrders()
    window.addEventListener(STORE_UPDATE_EVENT, loadOrders)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadOrders)
  }, [loadOrders])

  const loadHistory = async (orderId) => {
    if (!isFirebaseAdmin) return
    const res = await adminFetchOrderHistory(orderId)
    if (res.ok) setHistoryMap((p) => ({ ...p, [orderId]: res.history }))
  }

  const flash = (msg) => {
    setError('')
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }

  const paidOrders = useMemo(
    () => orders.filter((o) => {
      const st = String(o.payment?.status || o.paymentStatus || '').toLowerCase()
      return st === 'paid' || st === 'captured' || st === 'refunded' || st === 'partially_refunded'
    }),
    [orders]
  )
  const failedOrPendingOrders = useMemo(
    () => orders.filter((o) => {
      const st = String(o.payment?.status || o.paymentStatus || '').toLowerCase()
      return st === 'failed' || st === 'pending' || st === 'expired' || st === 'needs_review'
    }),
    [orders]
  )

  const filtered = useMemo(() => {
    const source = viewTab === 'paid' ? paidOrders : failedOrPendingOrders
    const q = search.trim().toLowerCase()
    return source.filter((o) => {
      const locId = o.location?.locationId || o.district || ''
      if (districtFilter !== 'all' && locId !== districtFilter) return false
      if (!q) return true
      return (
        String(o.orderNumber || o.id || '').toLowerCase().includes(q) ||
        String(o.customer?.name || o.userName || '').toLowerCase().includes(q) ||
        String(o.customer?.mobile || o.address?.phone || '').toLowerCase().includes(q)
      )
    })
  }, [viewTab, paidOrders, failedOrPendingOrders, search, districtFilter])

  const handleAdvanceStatus = async (order, nextStatus) => {
    if (!window.confirm(`Move ${order.orderNumber || order.id} to "${nextStatus}"?`)) return
    setBusy(true)
    if (isFirebaseAdmin) {
      const res = await updateOrderStatusCallable({
        orderId: order.id,
        newStatus: nextStatus,
        note: (noteDrafts[order.id] || '').trim(),
      })
      setBusy(false)
      if (!res.ok) { setError(res.error); return }
      setNoteDrafts((p) => ({ ...p, [order.id]: '' }))
      loadOrders()
      loadHistory(order.id)
      flash(`Updated ${order.orderNumber || order.id} to ${nextStatus}.`)
      return
    }
    await orderService.updateStatus(order.id, nextStatus, { actor: admin, note: noteDrafts[order.id] || '' })
    setBusy(false)
    loadOrders()
    flash(`Updated ${order.id} to ${nextStatus}.`)
  }

  const handleConfirmCancel = async (e) => {
    e.preventDefault()
    if (!cancelOrder) return
    setBusy(true)
    if (isFirebaseAdmin) {
      const res = await cancelOrderCallable({
        orderId: cancelOrder.id,
        restoreStock,
        reason: cancelReason.trim(),
        refundRequired,
      })
      setBusy(false)
      setCancelOrder(null)
      if (!res.ok) { setError(res.error); return }
      loadOrders()
      loadHistory(cancelOrder.id)
      flash(`Cancelled ${cancelOrder.orderNumber || cancelOrder.id}.`)
      return
    }
    await orderService.cancelOrder(cancelOrder.id, { reason: cancelReason.trim(), restoreStock, actor: admin })
    setBusy(false)
    setCancelOrder(null)
    loadOrders()
    flash(`Cancelled ${cancelOrder.id}.`)
  }

  const handleConfirmRefund = async (e) => {
    e.preventDefault()
    if (!refundOrder) return
    const cleanId = refundId.trim()
    if (!/^rfnd_[A-Za-z0-9]+$/.test(cleanId)) {
      setError('Razorpay Refund ID must start with "rfnd_" followed by letters/numbers.')
      return
    }
    setBusy(true)
    if (isFirebaseAdmin) {
      const res = await recordManualRefundCallable({
        orderId: refundOrder.id,
        razorpayRefundId: cleanId,
        amountPaise: rupeesToPaise(refundRupees),
        note: refundNote.trim(),
      })
      setBusy(false)
      setRefundOrder(null)
      if (!res.ok) { setError(res.error); return }
      loadOrders()
      flash(`Recorded manual refund ${cleanId}.`)
      return
    }
    await orderService.recordManualRefund(refundOrder.id, { refundId: cleanId, amount: Number(refundRupees), status: 'full', note: refundNote, actor: admin })
    setBusy(false)
    setRefundOrder(null)
    loadOrders()
    flash(`Recorded refund ${cleanId}.`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">Order Fulfilment &amp; Payment History</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Orders, cancellations &amp; refunds.
          </h1>
          <p className="mt-2 text-[15.5px] text-[#66584D]">
            Paid active orders and failed/pending payments are separated strictly per V2 spec. Transitions: <code className="rounded bg-[#EBE7DC] px-1">confirmed → processing → shipped → delivered</code>.
          </p>
        </div>
        <button type="button" onClick={loadOrders} className="btn-crate-outline h-11 cursor-pointer px-4 text-[14px]">
          <RefreshCw size={15} /><span>Refresh</span>
        </button>
      </div>

      {toast && <div role="status" className="rounded-[16px] border border-[#234B26]/25 bg-[#E1EAE0] px-5 py-3 text-[14px] font-semibold text-[#234B26]">{toast}</div>}
      {error && <div role="alert" className="rounded-[16px] border border-[#9E2711]/30 bg-[#F4D8CC] px-5 py-3 text-[14px] font-semibold text-[#9E2711]">{error}</div>}

      {/* Separate Tabs: Paid Active vs Failed / Pending Payments */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-4">
        <div className="flex gap-2">
          <button type="button" onClick={() => setViewTab('paid')} className={`cursor-pointer rounded-full px-4 py-2 text-[13.5px] font-bold ${viewTab === 'paid' ? 'bg-[#2C1A10] text-[#E8AB37]' : 'bg-[#EBE7DC] text-[#2C1A10]'}`}>
            Paid Active Orders ({paidOrders.length})
          </button>
          <button type="button" onClick={() => setViewTab('failed')} className={`cursor-pointer rounded-full px-4 py-2 text-[13.5px] font-bold ${viewTab === 'failed' ? 'bg-[#9E2711] text-white' : 'bg-[#EBE7DC] text-[#6B3E26]'}`}>
            Failed / Pending Payments ({failedOrPendingOrders.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-[#6B3E26]" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Order #, name, phone..." className="rounded-full border border-[#D6CEBF] bg-white py-2 pr-3 pl-9 text-[13.5px]" />
          </div>
          <select value={districtFilter} onChange={(e) => setDistrictFilter(e.target.value)} className="rounded-full border border-[#D6CEBF] bg-white px-3.5 py-2 text-[13px] font-semibold">
            <option value="all">All locations</option>
            {locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
          </select>
        </div>
      </div>

      {/* List */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-[24px] border border-[#D6CEBF] bg-[#F6F3EC] p-12 text-center text-[#66584D]">
            No {viewTab === 'paid' ? 'paid' : 'failed/pending'} orders found.
          </div>
        ) : (
          filtered.map((order) => {
            const expanded = expandedId === order.id
            const fulfilment = order.fulfilmentStatus || order.v2Status || (order.status === 'placed' ? 'confirmed' : order.status)
            const payStatus = order.payment?.status || order.paymentStatus || 'captured'
            const nextStatus = NEXT_ALLOWED[fulfilment]
            const meta = V2_STATUS_META[fulfilment] || V2_STATUS_META.confirmed
            const locName = order.location?.name || order.district || ''
            const addr = order.shippingAddress || order.address || {}
            const totalDisplay = order.totals?.totalPaise != null
              ? formatPaiseINR(order.totals.totalPaise)
              : formatINR(order.totalAmount ?? (Number(order.subtotal) || 0) + (Number(order.shippingFee) || 0))
            const totalRupees = order.totals?.totalPaise != null ? Math.round(order.totals.totalPaise / 100) : Number(order.totalAmount ?? order.subtotal) || 0
            const refundMeta = order.payment?.refund
            const canCancel = fulfilment === 'confirmed' || fulfilment === 'processing'
            const canRecordRefund = fulfilment === 'cancelled' && (refundMeta?.refundRequired === true || !isFirebaseAdmin) && refundMeta?.status !== 'processed'
            const hist = historyMap[order.id] || order.statusLog || []

            return (
              <article key={order.id} className="overflow-hidden rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC]">
                <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-editorial-semi text-[22px] text-[#2C1A10]">{order.orderNumber || order.id}</span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${meta.badgeClass}`}>Fulfilment: {fulfilment}</span>
                      <span className="rounded-full bg-[#E1EAE0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#234B26]">Payment: {payStatus}</span>
                      {locName && <span className="inline-flex items-center gap-1 rounded-full bg-[#EBE7DC] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#6B3E26]"><MapPin size={11} /> {locName}</span>}
                    </div>
                    <p className="mt-1.5 text-[14px] font-medium text-[#2C1A10]">
                      {order.customer?.name || order.userName || 'Guest'} · {order.customer?.mobile || addr.phone || ''}
                    </p>
                    <p className="text-[12.5px] text-[#66584D]">{toDisplayDate(order.createdAt)}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-editorial-semi text-[24px] tabular-nums">{totalDisplay}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const willExpand = !expanded
                        setExpandedId(willExpand ? order.id : null)
                        if (willExpand) loadHistory(order.id)
                      }}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D6CEBF] bg-[#EBE7DC]"
                    >
                      {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="space-y-4 border-t border-[#D6CEBF] bg-[#EBE7DC]/55 p-5 text-[13.5px]">
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      <div className="rounded-[16px] border border-[#D6CEBF] bg-white p-4">
                        <p className="mb-2 text-[11.5px] font-bold uppercase text-[#6B3E26]">Immutable Order Snapshot</p>
                        <ul className="space-y-1">
                          {(order.items || []).map((it, idx) => (
                            <li key={idx} className="flex justify-between gap-2">
                              <span><strong>{it.productName || it.name}</strong> ({it.variantLabel || it.size}) × {it.quantity}</span>
                              <span className="font-semibold tabular-nums">{it.lineTotalPaise != null ? formatPaiseINR(it.lineTotalPaise) : formatINR((it.price || 0) * (it.quantity || 1))}</span>
                            </li>
                          ))}
                        </ul>
                        <p className="mt-3 border-t border-[#D6CEBF] pt-2 text-[12.5px] text-[#66584D]">
                          {addr.fullName}, {addr.addressLine1 || addr.street}, {addr.city} {addr.state || ''} – {addr.pincode} ({addr.mobile || addr.phone})
                        </p>
                      </div>

                      <div className="space-y-3 rounded-[16px] border border-[#D6CEBF] bg-white p-4">
                        <p className="text-[11.5px] font-bold uppercase text-[#6B3E26]">Admin Actions</p>
                        {nextStatus && (
                          <div className="space-y-2">
                            <input
                              type="text"
                              placeholder="Optional note for status history"
                              value={noteDrafts[order.id] || ''}
                              onChange={(e) => setNoteDrafts((p) => ({ ...p, [order.id]: e.target.value }))}
                              className="w-full rounded-[10px] border border-[#D6CEBF] px-3 py-2 text-[13px]"
                            />
                            <button type="button" disabled={busy} onClick={() => handleAdvanceStatus(order, nextStatus)} className="btn-gold h-9 cursor-pointer px-4 text-[13px]">
                              Advance to: {nextStatus}
                            </button>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2 pt-1">
                          {canCancel && (
                            <button type="button" onClick={() => { setCancelOrder(order); setCancelReason(''); setRestoreStock(true); setRefundRequired(true) }} className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[#9E2711]/45 bg-[#F4D8CC]/45 px-3.5 text-[12.5px] font-semibold text-[#9E2711]">
                              <Ban size={13} /><span>Cancel order</span>
                            </button>
                          )}
                          {canRecordRefund && (
                            <button type="button" onClick={() => { setRefundOrder(order); setRefundId(''); setRefundRupees(String(totalRupees)); setRefundNote('') }} className="btn-crate-outline h-9 cursor-pointer px-3.5 text-[12.5px]">
                              <RotateCcw size={13} /><span>Record manual refund</span>
                            </button>
                          )}
                        </div>
                        {refundMeta?.status === 'processed' && (
                          <p className="rounded-[10px] bg-[#E1EAE0] px-3 py-2 text-[12.5px] font-semibold text-[#234B26]">
                            Refund recorded: {refundMeta.razorpayRefundId} ({formatPaiseINR(refundMeta.amountPaise)})
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="rounded-[16px] border border-[#D6CEBF] bg-white p-4">
                      <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-bold uppercase text-[#6B3E26]"><History size={13} /> Status History</p>
                      <ol className="space-y-1.5 border-l-2 border-[#E8AB37]/60 pl-3.5 text-[12.5px]">
                        {hist.length === 0 ? <li className="text-[#66584D]">No history entries yet.</li> : hist.map((ev, i) => (
                          <li key={ev.id || i}>
                            <strong>{ev.label || ev.status}</strong> · {ev.actor?.name || ev.actor?.type || ev.actor || 'system'} · {toDisplayDate(ev.createdAt || ev.timestamp)}
                            {ev.note && <p className="text-[#66584D]">{ev.note}</p>}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>

      {/* Cancel Order Modal */}
      {cancelOrder && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2C1A10]/60 p-4 backdrop-blur-[2px]">
          <form onSubmit={handleConfirmCancel} className="w-full max-w-[460px] space-y-4 rounded-[24px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="font-editorial-semi text-[24px] text-[#9E2711]">Cancel {cancelOrder.orderNumber || cancelOrder.id}?</h2>
              <button type="button" onClick={() => setCancelOrder(null)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <input type="text" required value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="Cancellation reason *" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]" />
            <label className="flex items-center gap-2 text-[13.5px]">
              <input type="checkbox" checked={restoreStock} onChange={(e) => setRestoreStock(e.target.checked)} className="h-4 w-4 accent-[#2C1A10]" />
              <span><strong>restoreStock:</strong> Return ordered dozens to available stock?</span>
            </label>
            <label className="flex items-center gap-2 text-[13.5px]">
              <input type="checkbox" checked={refundRequired} onChange={(e) => setRefundRequired(e.target.checked)} className="h-4 w-4 accent-[#2C1A10]" />
              <span><strong>refundRequired:</strong> Mark order as requiring manual Razorpay refund?</span>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCancelOrder(null)} className="btn-crate-outline h-10 cursor-pointer px-4 text-[13px]">Close</button>
              <button type="submit" disabled={busy} className="h-10 cursor-pointer rounded-full bg-[#9E2711] px-5 text-[13px] font-semibold text-white">Confirm cancel</button>
            </div>
          </form>
        </div>
      )}

      {/* Record Manual Refund Modal */}
      {refundOrder && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2C1A10]/60 p-4 backdrop-blur-[2px]">
          <form onSubmit={handleConfirmRefund} className="w-full max-w-[460px] space-y-3.5 rounded-[24px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <h2 className="font-editorial-semi text-[24px] text-[#2C1A10]">Record manual refund</h2>
              <button type="button" onClick={() => setRefundOrder(null)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <p className="text-[12.5px] text-[#66584D]">First issue the refund in Razorpay Dashboard, then record its <code className="rounded bg-[#EBE7DC] px-1">rfnd_...</code> reference here.</p>
            <input type="text" required value={refundId} onChange={(e) => setRefundId(e.target.value)} placeholder="rfnd_Q8x92..." className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]" />
            <input type="number" required min={1} value={refundRupees} onChange={(e) => setRefundRupees(e.target.value)} placeholder="Refund amount (₹)" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px] font-semibold" />
            <input type="text" value={refundNote} onChange={(e) => setRefundNote(e.target.value)} placeholder="Note (optional)" className="w-full rounded-[12px] border border-[#D6CEBF] bg-white px-3.5 py-2.5 text-[14px]" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRefundOrder(null)} className="btn-crate-outline h-10 cursor-pointer px-4 text-[13px]">Close</button>
              <button type="submit" disabled={busy} className="btn-gold h-10 cursor-pointer px-5 text-[13px]">Save refund record</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
