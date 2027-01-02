import { useCallback, useEffect, useMemo, useState } from 'react'
import { BarChart3, CheckCircle2, Clock3, MapPin, Package, Star, Truck } from 'lucide-react'
import { enquiryService, orderService, STORE_UPDATE_EVENT } from '../services/firebaseService'
import { adminFetchOrders } from '../services/firestore/adminApi'
import { useAdminAuth } from './AdminAuthContext'
import { formatINR } from '../data/products'

function BarRow({ label, value, display, max, barClass = 'bg-[#E8AB37]' }) {
  const pct = max > 0 ? Math.max(4, Math.round((value / max) * 100)) : 0
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[14px]">
        <span className="font-semibold text-[#2C1A10]">{label}</span>
        <span className="font-medium tabular-nums text-[#6B3E26]">{display}</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-[#EBE7DC]">
        <div
          style={{ width: `${value > 0 ? pct : 0}%` }}
          className={`h-full rounded-full transition-all duration-500 ${barClass}`}
        />
      </div>
    </div>
  )
}

export default function AnalyticsPage() {
  const { isFirebaseAdmin } = useAdminAuth()
  const [orders, setOrders] = useState([])
  const [enquiries, setEnquiries] = useState([])

  const loadData = useCallback(async () => {
    if (isFirebaseAdmin) {
      const ordRes = await adminFetchOrders()
      if (ordRes.ok) {
        setOrders(
          ordRes.orders.filter((o) => {
            const st = String(o.payment?.status || o.paymentStatus || '').toLowerCase()
            return st === 'paid' || st === 'captured'
          })
        )
      }
      setEnquiries([])
      return
    }
    setOrders(orderService.getAllOrders())
    setEnquiries(enquiryService.getAll())
  }, [isFirebaseAdmin])

  useEffect(() => {
    loadData()
    window.addEventListener(STORE_UPDATE_EVENT, loadData)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadData)
  }, [loadData])

  const stats = useMemo(() => {
    const orderTotalRupees = (o) =>
      o.totals?.totalPaise != null ? Math.round(o.totals.totalPaise / 100) : Number(o.subtotal) || 0
    const totalRevenue = orders.reduce((s, o) => s + orderTotalRupees(o), 0)
    const avgOrderValue = orders.length ? Math.round(totalRevenue / orders.length) : 0

    const byStatus = { placed: 0, shipped: 0, delivered: 0 }
    const byDistrict = { Pune: { count: 0, revenue: 0 }, Bangalore: { count: 0, revenue: 0 } }
    const byVariety = { Alphonso: { boxes: 0, revenue: 0 }, Pairi: { boxes: 0, revenue: 0 }, Devgad: { boxes: 0, revenue: 0 } }
    const bySize = { Small: 0, Medium: 0, Large: 0 }
    const byPayment = { UPI: 0, Card: 0, 'Net Banking': 0, Razorpay: 0 }
    const feedbackList = []

    orders.forEach((o) => {
      const st = o.fulfilmentStatus || o.status || ''
      if (st === 'placed' || st === 'confirmed' || st === 'processing') byStatus.placed += 1
      else if (st === 'shipped') byStatus.shipped += 1
      else if (st === 'delivered') byStatus.delivered += 1

      const locRaw = String(o.location?.name || o.location?.locationId || o.district || '').toLowerCase()
      const dKey = locRaw.includes('bangalore') || locRaw.includes('bengaluru') ? 'Bangalore' : 'Pune'
      byDistrict[dKey].count += 1
      byDistrict[dKey].revenue += orderTotalRupees(o)

      if (byPayment[o.paymentMethod] !== undefined) byPayment[o.paymentMethod] += 1
      else if (o.payment?.provider === 'razorpay' || o.payment?.razorpayOrderId) byPayment.Razorpay += 1

      ;(o.items || []).forEach((item) => {
        const qty = Number(item.quantity) || 1
        const rev =
          item.lineTotalPaise != null
            ? Math.round(item.lineTotalPaise / 100)
            : (Number(item.price) || 0) * qty
        const itemTitle = item.productName || item.name || ''
        const vName = ['Alphonso', 'Pairi', 'Devgad'].find((v) =>
          String(itemTitle).toLowerCase().includes(v.toLowerCase())
        )
        if (vName) {
          byVariety[vName].boxes += qty
          byVariety[vName].revenue += rev
        }
        const szLabel = String(item.variantLabel || item.size || '').toLowerCase()
        if (szLabel.includes('small')) bySize.Small += qty
        else if (szLabel.includes('medium')) bySize.Medium += qty
        else if (szLabel.includes('large') || szLabel.includes('king')) bySize.Large += qty
      })

      if (o.feedback?.rating) {
        feedbackList.push({
          orderId: o.id,
          name: o.userName || o.customer?.name || 'Customer',
          district: o.location?.name || o.district,
          ...o.feedback,
        })
      }
    })

    const avgRating = feedbackList.length
      ? (feedbackList.reduce((s, f) => s + f.rating, 0) / feedbackList.length).toFixed(1)
      : '0.0'

    const enqNew = enquiries.filter((e) => e.status === 'new').length
    const enqContacted = enquiries.filter((e) => e.status === 'contacted').length
    const enqResolved = enquiries.filter((e) => e.status === 'resolved').length

    return {
      totalRevenue,
      avgOrderValue,
      byStatus,
      byDistrict,
      byVariety,
      bySize,
      byPayment,
      feedbackList,
      avgRating,
      enqNew,
      enqContacted,
      enqResolved,
    }
  }, [orders, enquiries])

  const maxDistrictRev = Math.max(stats.byDistrict.Pune.revenue, stats.byDistrict.Bangalore.revenue, 1)
  const maxVarietyRev = Math.max(
    stats.byVariety.Alphonso.revenue,
    stats.byVariety.Pairi.revenue,
    stats.byVariety.Devgad.revenue,
    1
  )
  const maxSizeCount = Math.max(stats.bySize.Small, stats.bySize.Medium, stats.bySize.Large, 1)
  const totalOrders = Math.max(orders.length, 1)

  return (
    <div className="space-y-8">
      <div>
        <p className="type-eyebrow mb-1.5">Business Intelligence</p>
        <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
          Sales &amp; delivery analytics.
        </h1>
        <p className="mt-2 text-[15.5px] text-[#66584D]">
          See pending vs delivered orders, district demand, top mango varieties, and verified customer ratings.
        </p>
      </div>

      {/* Top Business Highlights */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[22px] bg-[#2C1A10] p-5 text-[#F6F3EC]">
          <p className="text-[13px] font-medium text-[#CBBBA8]">Total Gross Revenue</p>
          <p className="mt-2 font-editorial text-[38px] leading-none text-[#E8AB37] tabular-nums">
            {formatINR(stats.totalRevenue)}
          </p>
          <p className="mt-2 text-[12.5px] text-[#CBBBA8]">Avg order value: {formatINR(stats.avgOrderValue)}</p>
        </div>

        <div className="rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-5">
          <div className="flex items-center justify-between text-[#9E2711]">
            <p className="text-[13px] font-semibold">Pending Orders</p>
            <Clock3 size={18} />
          </div>
          <p className="mt-2 font-editorial text-[38px] leading-none text-[#2C1A10] tabular-nums">
            {stats.byStatus.placed}
          </p>
          <p className="mt-2 text-[12.5px] text-[#66584D]">
            {Math.round((stats.byStatus.placed / totalOrders) * 100)}% awaiting dispatch
          </p>
        </div>

        <div className="rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-5">
          <div className="flex items-center justify-between text-[#8C5208]">
            <p className="text-[13px] font-semibold">Shipped / In Transit</p>
            <Truck size={18} />
          </div>
          <p className="mt-2 font-editorial text-[38px] leading-none text-[#2C1A10] tabular-nums">
            {stats.byStatus.shipped}
          </p>
          <p className="mt-2 text-[12.5px] text-[#66584D]">
            {Math.round((stats.byStatus.shipped / totalOrders) * 100)}% currently on route
          </p>
        </div>

        <div className="rounded-[22px] border border-[#234B26]/20 bg-[#E1EAE0] p-5">
          <div className="flex items-center justify-between text-[#234B26]">
            <p className="text-[13px] font-semibold">Delivered Orders</p>
            <CheckCircle2 size={18} />
          </div>
          <p className="mt-2 font-editorial text-[38px] leading-none text-[#234B26] tabular-nums">
            {stats.byStatus.delivered}
          </p>
          <p className="mt-2 text-[12.5px] text-[#234B26]/85">
            {Math.round((stats.byStatus.delivered / totalOrders) * 100)}% fulfilment complete
          </p>
        </div>
      </div>

      {/* Charts Row 1: Order Pipeline + District Revenue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-7">
          <div className="mb-5 flex items-center gap-2.5">
            <BarChart3 size={20} className="text-[#C97A16]" />
            <h2 className="font-editorial-semi text-[24px] text-[#2C1A10]">
              Order status breakdown
            </h2>
          </div>
          <div className="space-y-5">
            <BarRow
              label="1. Order Placed (Pending)"
              value={stats.byStatus.placed}
              display={`${stats.byStatus.placed} orders`}
              max={totalOrders}
              barClass="bg-[#C97A16]"
            />
            <BarRow
              label="2. Order Shipped (In Transit)"
              value={stats.byStatus.shipped}
              display={`${stats.byStatus.shipped} orders`}
              max={totalOrders}
              barClass="bg-[#E8AB37]"
            />
            <BarRow
              label="3. Order Delivered (Completed)"
              value={stats.byStatus.delivered}
              display={`${stats.byStatus.delivered} orders`}
              max={totalOrders}
              barClass="bg-[#234B26]"
            />
          </div>

          {/* Enquiry Funnel */}
          <div className="mt-8 border-t border-[#D6CEBF] pt-5">
            <p className="mb-3 text-[13px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
              Enquiry Funnel
            </p>
            <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
              <div className="rounded-[14px] bg-[#F4D8CC]/70 p-3">
                <p className="font-editorial text-[26px] leading-none text-[#9E2711] tabular-nums">{stats.enqNew}</p>
                <p className="mt-1 text-[12px] font-semibold text-[#6B3E26]">New</p>
              </div>
              <div className="rounded-[14px] bg-[#FEF3D6] p-3">
                <p className="font-editorial text-[26px] leading-none text-[#8C5208] tabular-nums">{stats.enqContacted}</p>
                <p className="mt-1 text-[12px] font-semibold text-[#6B3E26]">Contacted</p>
              </div>
              <div className="rounded-[14px] bg-[#E1EAE0] p-3">
                <p className="font-editorial text-[26px] leading-none text-[#234B26] tabular-nums">{stats.enqResolved}</p>
                <p className="mt-1 text-[12px] font-semibold text-[#234B26]">Resolved</p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-7">
          <div className="mb-5 flex items-center gap-2.5">
            <MapPin size={20} className="text-[#234B26]" />
            <h2 className="font-editorial-semi text-[24px] text-[#2C1A10]">
              Revenue by district
            </h2>
          </div>
          <div className="space-y-5">
            <BarRow
              label="Pune"
              value={stats.byDistrict.Pune.revenue}
              display={`${formatINR(stats.byDistrict.Pune.revenue)} · ${stats.byDistrict.Pune.count} orders`}
              max={maxDistrictRev}
              barClass="bg-[#2C1A10]"
            />
            <BarRow
              label="Bangalore"
              value={stats.byDistrict.Bangalore.revenue}
              display={`${formatINR(stats.byDistrict.Bangalore.revenue)} · ${stats.byDistrict.Bangalore.count} orders`}
              max={maxDistrictRev}
              barClass="bg-[#E8AB37]"
            />
          </div>

          {/* Payment Split */}
          <div className="mt-8 border-t border-[#D6CEBF] pt-5">
            <p className="mb-3 text-[13px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
              Online Payment Modes
            </p>
            <div className="grid grid-cols-2 gap-3 text-center sm:grid-cols-4">
              {Object.entries(stats.byPayment).map(([method, count]) => (
                <div key={method} className="rounded-[14px] border border-[#D6CEBF] bg-[#EBE7DC] p-3">
                  <p className="font-editorial text-[26px] leading-none text-[#2C1A10] tabular-nums">{count}</p>
                  <p className="mt-1 text-[12px] font-semibold text-[#6B3E26]">{method}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Variety Demand + Box Size Popularity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-7">
          <div className="mb-5 flex items-center gap-2.5">
            <Package size={20} className="text-[#C97A16]" />
            <h2 className="font-editorial-semi text-[24px] text-[#2C1A10]">
              Mango variety demand
            </h2>
          </div>
          <div className="space-y-5">
            {Object.entries(stats.byVariety).map(([variety, data]) => (
              <BarRow
                key={variety}
                label={variety}
                value={data.revenue}
                display={`${formatINR(data.revenue)} · ${data.boxes} doz`}
                max={maxVarietyRev}
                barClass={variety === 'Alphonso' ? 'bg-[#E8AB37]' : variety === 'Devgad' ? 'bg-[#C97A16]' : 'bg-[#6B3E26]'}
              />
            ))}
          </div>
        </div>

        <div className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-7">
          <h2 className="mb-5 font-editorial-semi text-[24px] text-[#2C1A10]">
            Popular box sizes
          </h2>
          <div className="space-y-5">
            {Object.entries(stats.bySize).map(([sz, count]) => (
              <BarRow
                key={sz}
                label={`${sz} Grade (1 Dozen)`}
                value={count}
                display={`${count} boxes`}
                max={maxSizeCount}
                barClass={sz === 'Medium' ? 'bg-[#234B26]' : 'bg-[#B89572]'}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Verified Delivery Feedback Feed */}
      <section className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Star size={20} className="fill-[#E8AB37] text-[#C97A16]" />
            <h2 className="font-editorial-semi text-[24px] text-[#2C1A10]">
              Verified customer reviews
            </h2>
          </div>
          <span className="rounded-full bg-[#FEF3D6] px-4 py-1.5 text-[14px] font-bold text-[#8C5208]">
            Avg: {stats.avgRating} / 5 ({stats.feedbackList.length})
          </span>
        </div>

        {stats.feedbackList.length === 0 ? (
          <p className="text-[15px] text-[#66584D]">No delivery feedback submitted yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {stats.feedbackList.map((fb) => (
              <article key={fb.orderId} className="rounded-[18px] border border-[#D6CEBF] bg-[#EBE7DC]/70 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-[#2C1A10]">
                    {fb.name}{' '}
                    <span className="text-[12.5px] font-medium text-[#6B3E26]">
                      · {fb.district} ({fb.orderId})
                    </span>
                  </p>
                  <span className="text-[13px] font-bold text-[#C97A16]">
                    {'★'.repeat(fb.rating)}{'☆'.repeat(5 - fb.rating)}
                  </span>
                </div>
                {fb.comment && (
                  <p className="mt-2 text-[14.5px] leading-[1.5] text-[#66584D]">
                    &ldquo;{fb.comment}&rdquo;
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
