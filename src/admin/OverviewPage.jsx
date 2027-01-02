import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  IndianRupee,
  MessageSquareText,
  Package,
  Percent,
  RefreshCw,
  Star,
  Truck,
} from 'lucide-react'
import {
  enquiryService,
  inventoryService,
  orderService,
  ORDER_STATUSES,
  STORE_UPDATE_EVENT,
} from '../services/firebaseService'
import { adminFetchLocationInventory, adminFetchLocations, adminFetchOrders } from '../services/firestore/adminApi'
import { useAdminAuth } from './AdminAuthContext'
import { usePricing } from '../context/PricingContext'
import { formatINR } from '../data/products'
import { formatPaiseINR } from '../utils/money'

function MetricCard({ title, value, subtitle, icon: Icon, accent = 'bg-[#EBE7DC] text-[#6B3E26]', to }) {
  const card = (
    <div className="group relative h-full overflow-hidden rounded-[22px] border border-[#D6CEBF] bg-[#F6F3EC] p-5 shadow-[0_6px_20px_rgba(44,26,16,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C97A16]/70 hover:shadow-[0_14px_30px_rgba(44,26,16,0.09)]">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-[#E8AB37] opacity-0 transition-opacity group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-[#66584D]">{title}</p>
          <p className="mt-2 font-editorial text-[34px] leading-none text-[#2C1A10] tabular-nums">
            {value}
          </p>
          {subtitle && (
            <p className="mt-2 text-[12.5px] text-[#6B3E26]">{subtitle}</p>
          )}
        </div>
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] ${accent}`}>
          <Icon size={20} strokeWidth={2} />
        </span>
      </div>
    </div>
  )
  return to ? <Link to={to} className="block h-full">{card}</Link> : card
}

const STATUS_STYLE = {
  placed: 'bg-[#F4D8CC] text-[#9E2711] border-[#C97A16]/30',
  shipped: 'bg-[#FEF3D6] text-[#8C5208] border-[#E8AB37]/45',
  delivered: 'bg-[#E1EAE0] text-[#234B26] border-[#234B26]/25',
}

const STATUS_TEXT = {
  placed: '1. Order Placed',
  shipped: '2. Order Shipped',
  delivered: '3. Order Delivered',
}

export default function OverviewPage() {
  const { isFirebaseAdmin } = useAdminAuth()
  const { discountActive, discountPercent, discountLabel } = usePricing()
  const [orders, setOrders] = useState([])
  const [enquiries, setEnquiries] = useState([])
  const [lowStockCount, setLowStockCount] = useState(0)

  const loadData = useCallback(async () => {
    if (isFirebaseAdmin) {
      const [ordRes, locRes] = await Promise.all([adminFetchOrders(), adminFetchLocations()])
      if (ordRes.ok) {
        // Show paid active orders only in Overview (separate from failed payments)
        setOrders(ordRes.orders.filter((o) => {
          const st = String(o.payment?.status || o.paymentStatus || '').toLowerCase()
          return st === 'paid' || st === 'captured'
        }))
      }
      if (locRes.ok) {
        let low = 0
        await Promise.all(
          locRes.locations.map(async (loc) => {
            const invRes = await adminFetchLocationInventory(loc.id)
            if (invRes.ok) {
              low += invRes.items.filter((i) => i.isLowStock || i.isOutOfStock).length
            }
          })
        )
        setLowStockCount(low)
      } else {
        setLowStockCount(0)
      }
      setEnquiries([])
      return
    }
    setOrders(orderService.getAllOrders())
    setEnquiries(enquiryService.getAll())
    setLowStockCount(inventoryService.getAllList('all').filter((i) => i.isLowStock || i.isOutOfStock).length)
  }, [isFirebaseAdmin])

  useEffect(() => {
    loadData()
    window.addEventListener(STORE_UPDATE_EVENT, loadData)
    return () => window.removeEventListener(STORE_UPDATE_EVENT, loadData)
  }, [loadData])

  const handleStatusChange = async (orderId, nextStatus) => {
    await orderService.updateStatus(orderId, nextStatus)
    loadData()
  }

  const totalRevenue = orders.reduce((sum, o) => {
    if (o.totals?.totalPaise != null) return sum + Math.round(o.totals.totalPaise / 100)
    return sum + (Number(o.subtotal) || 0)
  }, 0)
  const placedCount = orders.filter((o) => {
    const st = o.fulfilmentStatus || o.status || ''
    return st === 'placed' || st === 'confirmed' || st === 'processing'
  }).length
  const shippedCount = orders.filter((o) => (o.fulfilmentStatus || o.status) === 'shipped').length
  const deliveredCount = orders.filter((o) => (o.fulfilmentStatus || o.status) === 'delivered').length
  const openEnquiries = enquiries.filter((e) => e.status !== 'resolved').length
  const ratings = orders.filter((o) => o.feedback?.rating).map((o) => o.feedback.rating)
  const avgRating = ratings.length
    ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
    : '—'
  const recentOrders = orders.slice(0, 6)

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">RatnaSagar Mangoes · Owner Console</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Dashboard overview.
          </h1>
          <p className="mt-2 text-[15.5px] text-[#66584D]">
            Live orders, revenue, delivery statuses, pricing discounts, and customer enquiries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            className="btn-crate-outline h-11 cursor-pointer px-4 text-[14px]"
          >
            <RefreshCw size={15} />
            <span>Refresh</span>
          </button>
          <Link to="/admin/pricing" className="btn-gold h-11 px-5 text-[14px]">
            <Percent size={15} />
            <span>Update prices &amp; discount</span>
          </Link>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total Revenue"
          value={formatINR(totalRevenue)}
          subtitle={`${orders.length} online paid orders`}
          icon={IndianRupee}
          accent="bg-[#2C1A10] text-[#E8AB37]"
          to="/admin/analytics"
        />
        <MetricCard
          title="Pending Dispatch"
          value={placedCount}
          subtitle="Status: Order Placed"
          icon={Clock3}
          accent="bg-[#F4D8CC] text-[#9E2711]"
          to="/admin/orders"
        />
        <MetricCard
          title="In Transit"
          value={shippedCount}
          subtitle="Status: Order Shipped"
          icon={Truck}
          accent="bg-[#FEF3D6] text-[#8C5208]"
          to="/admin/orders"
        />
        <MetricCard
          title="Delivered"
          value={deliveredCount}
          subtitle="Completed deliveries"
          icon={CheckCircle2}
          accent="bg-[#E1EAE0] text-[#234B26]"
          to="/admin/orders"
        />
        <MetricCard
          title="Open Enquiries"
          value={openEnquiries}
          subtitle={`${enquiries.length} total enquiries`}
          icon={MessageSquareText}
          accent="bg-[#EBE7DC] text-[#6B3E26]"
          to="/admin/enquiries"
        />
        <MetricCard
          title={isFirebaseAdmin ? 'Location Pricing' : 'Active Discount'}
          value={isFirebaseAdmin ? 'Per-SKU' : discountActive ? `${discountPercent}% OFF` : 'Off'}
          subtitle={isFirebaseAdmin ? 'Actual vs discounted ₹ by city' : discountActive ? discountLabel : 'Standard orchard pricing'}
          icon={Percent}
          accent={isFirebaseAdmin || discountActive ? 'bg-[#E8AB37] text-[#2C1A10]' : 'bg-[#EBE7DC] text-[#66584D]'}
          to="/admin/pricing"
        />
        <MetricCard
          title="Customer Rating"
          value={avgRating === '—' ? '—' : `${avgRating} ★`}
          subtitle={`${ratings.length} verified reviews`}
          icon={Star}
          accent="bg-[#FEF3D6] text-[#C97A16]"
          to="/admin/analytics"
        />
        <MetricCard
          title="Low / Out Stock"
          value={lowStockCount}
          subtitle="SKUs needing restock"
          icon={Package}
          accent={lowStockCount > 0 ? 'bg-[#F4D8CC] text-[#9E2711]' : 'bg-[#E1EAE0] text-[#234B26]'}
          to="/admin/inventory"
        />
      </div>

      {/* Recent Orders Table with Quick Status Update */}
      <section className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] shadow-[0_12px_34px_rgba(44,26,16,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D6CEBF] px-6 py-5">
          <div>
            <h2 className="font-editorial-semi text-[26px] leading-none text-[#2C1A10]">
              Recent orders
            </h2>
            <p className="mt-1 text-[13.5px] text-[#66584D]">
              Change delivery status here — updates reflect live on the customer&apos;s tracker.
            </p>
          </div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#6B3E26] hover:text-[#C97A16]"
          >
            <span>Manage all orders</span>
            <ArrowRight size={15} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[14.5px]">
            <thead>
              <tr className="border-b border-[#D6CEBF] bg-[#EBE7DC]/65 text-[12.5px] font-semibold tracking-[0.05em] text-[#6B3E26] uppercase">
                <th className="px-6 py-3.5">Order ID</th>
                <th className="px-4 py-3.5">Customer</th>
                <th className="px-4 py-3.5">District</th>
                <th className="px-4 py-3.5">Items</th>
                <th className="px-4 py-3.5">Amount</th>
                <th className="px-6 py-3.5">Delivery Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D6CEBF]">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-[#66584D]">
                    {isFirebaseAdmin ? 'No paid active orders in Firestore yet.' : 'No orders yet.'}
                  </td>
                </tr>
              ) : (
                recentOrders.map((order) => {
                  const displayId = order.orderNumber || order.id
                  const displayName = order.customer?.name || order.userName || 'Guest'
                  const displayPhone = order.customer?.mobile || order.address?.phone || order.userEmail || ''
                  const displayLoc = order.location?.name || order.district || '—'
                  const displayAmount = order.totals?.totalPaise != null
                    ? formatPaiseINR(order.totals.totalPaise)
                    : formatINR(order.subtotal)
                  const displayStatus = order.fulfilmentStatus || order.status || 'confirmed'
                  return (
                    <tr key={order.id} className="transition-colors hover:bg-[#EBE7DC]/40">
                      <td className="px-6 py-4 font-semibold text-[#2C1A10]">
                        {displayId}
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-[#2C1A10]">{displayName}</p>
                        <p className="text-[12.5px] text-[#66584D]">{displayPhone}</p>
                      </td>
                      <td className="px-4 py-4 text-[#6B3E26]">{displayLoc}</td>
                      <td className="px-4 py-4 text-[#66584D]">
                        {(order.items || []).map((i) => `${i.productName || i.name}${i.variantLabel || i.size ? ` (${i.variantLabel || i.size})` : i.subtitle ? ` (${i.subtitle})` : ''} ×${i.quantity}`).join(', ')}
                      </td>
                      <td className="px-4 py-4 font-semibold tabular-nums text-[#2C1A10]">
                        {displayAmount}
                      </td>
                      <td className="px-6 py-4">
                        {isFirebaseAdmin ? (
                          <Link
                            to="/admin/orders"
                            className="inline-flex rounded-full border border-[#D6CEBF] bg-[#EBE7DC] px-3 py-1 text-[12px] font-semibold text-[#2C1A10] hover:border-[#C97A16]"
                          >
                            {displayStatus}
                          </Link>
                        ) : (
                          <select
                            aria-label={`Delivery status for ${displayId}`}
                            value={order.status}
                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                            className={`cursor-pointer rounded-full border px-3 py-1.5 text-[12.5px] font-semibold focus:outline-none ${STATUS_STYLE[order.status] || ''}`}
                          >
                            {ORDER_STATUSES.map((s) => (
                              <option key={s} value={s} className="bg-white text-[#2C1A10]">
                                {STATUS_TEXT[s]}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
