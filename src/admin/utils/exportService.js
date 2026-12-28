/**
 * RatnaSagar V2 — Read-Only Browser Excel (.xlsx) Export Engine
 *
 * Security & Data Rules:
 *   - Strictly READ-ONLY: never mutates Firestore, localStorage, stock, orders, or profiles.
 *   - Uses dynamic `import('xlsx')` so SheetJS is only fetched when an admin downloads a report.
 *   - Enforces strict field allowlists (never exports passwords, hashes, tokens, API keys, or secrets).
 *   - Enforces bounded pagination/row limits (MAX_EXPORT_ROWS per worksheet).
 *   - Revenue calculations count ONLY captured/paid payments minus confirmed refunds.
 */
import { SITE_CONFIG } from '../../config/siteConfig'
import { MANGO_SIZES, PRODUCTS } from '../../data/products'
import {
  catalogueService,
  inventoryService,
  locationsService,
  orderService,
  pricingService,
} from '../../services/firebaseService'
import { applyDiscount } from '../../context/PricingContext'

export const MAX_EXPORT_ROWS = 5000
export const CHUNK_SIZE = 500

export const EXPORT_CATEGORIES = [
  {
    id: 'orders_payments',
    label: 'Orders & Payments',
    description: 'Orders, line items, immutable customer/address snapshots, payment & refund details, and status history.',
    sheets: ['Export Info', 'Orders', 'Order Items', 'Payment & Refund Details', 'Order Status History'],
    supportsDateRange: true,
    supportsOrderFilters: true,
  },
  {
    id: 'inventory',
    label: 'Inventory',
    description: 'Physical total stock, reserved stock, available stock, and low-stock thresholds by location.',
    sheets: ['Export Info', 'Inventory by Location'],
    supportsDateRange: false,
    supportsOrderFilters: false,
  },
  {
    id: 'customers',
    label: 'Customers',
    description: 'Deduplicated customer profiles (no credentials or secrets) and separate order association sheet.',
    sheets: ['Export Info', 'Customers', 'Customer Order Associations'],
    supportsDateRange: false,
    supportsOrderFilters: false,
  },
  {
    id: 'products_pricing',
    label: 'Products & Pricing',
    description: 'Master products, size varieties, and location-specific original vs. discounted pricing.',
    sheets: ['Export Info', 'Products', 'Varieties', 'Location Catalogue & Pricing'],
    supportsDateRange: false,
    supportsOrderFilters: false,
  },
  {
    id: 'business_reports',
    label: 'Business Reports',
    description: 'Captured revenue (net of confirmed refunds), order counts, dozens sold, AOV, and location comparisons.',
    sheets: ['Export Info', 'Sales Summary', 'Location Comparison'],
    supportsDateRange: true,
    supportsOrderFilters: false,
  },
]

const USERS_KEY = 'kh_users_v1'
const INVENTORY_KEY = 'kh_inventory_v1'

function safeReadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function getOperationalLocations() {
  // Dynamically driven by locationsService so new locations work without UI changes
  const active = locationsService.getAll().map((l) => l.id)
  if (active.length > 0) return active
  return Array.isArray(SITE_CONFIG.serviceableDistricts) && SITE_CONFIG.serviceableDistricts.length > 0
    ? SITE_CONFIG.serviceableDistricts
    : ['Pune', 'Bangalore']
}

function formatDateTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
}

function formatDateOnly(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return String(iso)
  return d.toISOString().slice(0, 10)
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function capRows(rows) {
  if (rows.length <= MAX_EXPORT_ROWS) {
    return { rows, truncated: false, originalCount: rows.length }
  }
  return {
    rows: rows.slice(0, MAX_EXPORT_ROWS),
    truncated: true,
    originalCount: rows.length,
  }
}

/** Normalize payment status strictly from stored order data */
function normalizePaymentStatus(order) {
  const raw = String(order.paymentStatus || '').toLowerCase()
  if (raw === 'captured' || raw === 'paid') return 'captured'
  if (raw === 'partially_refunded') return 'partially_refunded'
  if (raw === 'refunded') return 'refunded'
  if (raw === 'failed' || raw === 'payment_failed') return 'failed'
  return 'pending'
}

function isCapturedPayment(order) {
  const st = normalizePaymentStatus(order)
  return st === 'captured' || st === 'partially_refunded' || st === 'refunded'
}

function filterOrders({ orders, location, dateFrom, dateTo, deliveryStatus, paymentStatus }) {
  const fromTs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null
  const toTs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null

  return orders.filter((order) => {
    if (location !== 'all' && order.district !== location) return false
    const ts = new Date(order.createdAt).getTime()
    if (fromTs && !Number.isNaN(ts) && ts < fromTs) return false
    if (toTs && !Number.isNaN(ts) && ts > toTs) return false
    if (deliveryStatus && deliveryStatus !== 'all' && order.status !== deliveryStatus) return false
    if (paymentStatus && paymentStatus !== 'all') {
      if (normalizePaymentStatus(order) !== paymentStatus) return false
    }
    return true
  })
}

function buildInfoSheet({ categoryLabel, location, dateFrom, dateTo, deliveryStatus, paymentStatus, sheetStats, anyTruncated }) {
  const generatedAt = formatDateTime(new Date().toISOString())
  const rows = [
    { Field: 'Brand', Value: SITE_CONFIG.brandName },
    { Field: 'Export Category', Value: categoryLabel },
    { Field: 'Location Scope', Value: location === 'all' ? `All locations (${getOperationalLocations().join(', ')})` : location },
    { Field: 'Date From', Value: dateFrom || 'All dates' },
    { Field: 'Date To', Value: dateTo || 'All dates' },
  ]
  if (deliveryStatus && deliveryStatus !== 'all') {
    rows.push({ Field: 'Delivery Status Filter', Value: deliveryStatus })
  }
  if (paymentStatus && paymentStatus !== 'all') {
    rows.push({ Field: 'Payment Status Filter', Value: paymentStatus })
  }
  rows.push(
    { Field: 'Generated At', Value: generatedAt },
    { Field: 'Access Mode', Value: 'Verified Admin (Read-Only)' },
    { Field: 'Row Limit Per Sheet', Value: MAX_EXPORT_ROWS },
    { Field: 'Truncated?', Value: anyTruncated ? 'Yes — refine date or location filters to export remaining records' : 'No' },
    ...sheetStats.map((s) => ({ Field: `Rows · ${s.name}`, Value: s.count }))
  )
  return rows
}

/** Read-only inventory loader reading live from inventoryService */
function readInventoryRows(location) {
  const pricing = pricingService.getConfig()
  const list = inventoryService.getAllList(location)
  const productMap = {}
  PRODUCTS.forEach((p) => { productMap[p.id] = p })

  return list.map((item) => {
    const product = productMap[item.productId] || { id: item.productId, name: item.productId, origin: '' }
    const catInStock = pricing.varieties?.[item.productId]?.inStock !== false && item.isActive !== false
    let stockStatus = 'In Stock'
    if (!catInStock || item.availableStock === 0) stockStatus = 'Out of Stock'
    else if (item.availableStock <= item.lowStockThreshold) stockStatus = 'Low Stock'

    return {
      Location: item.locationId,
      'Catalog Item ID': item.catalogItemId,
      'Product ID': item.productId,
      'Product Name': product.name,
      Origin: product.origin,
      'Size Grade': item.size,
      'Catalogue In Stock': catInStock ? 'Yes' : 'No',
      'Physical Total Stock (Doz)': item.physicalStock,
      'Reserved Stock (Doz)': item.reservedStock,
      'Available Stock (Doz)': item.availableStock,
      'Low-Stock Threshold (Doz)': item.lowStockThreshold,
      'Stock Status': stockStatus,
    }
  })
}

export function buildExportWorkbookData({
  category,
  location = 'all',
  dateFrom = '',
  dateTo = '',
  deliveryStatus = 'all',
  paymentStatus = 'all',
}) {
  const meta = EXPORT_CATEGORIES.find((c) => c.id === category) || EXPORT_CATEGORIES[0]
  const rawOrders = orderService.getAllOrders()
  const filteredOrders = filterOrders({
    orders: rawOrders,
    location,
    dateFrom: meta.supportsDateRange ? dateFrom : '',
    dateTo: meta.supportsDateRange ? dateTo : '',
    deliveryStatus: meta.supportsOrderFilters ? deliveryStatus : 'all',
    paymentStatus: meta.supportsOrderFilters ? paymentStatus : 'all',
  })

  const rawSheets = {}

  if (category === 'orders_payments') {
    const ordersSheet = filteredOrders.map((o) => {
      const addr = o.address || {}
      const pStatus = normalizePaymentStatus(o)
      const refundAmount = Number(o.refundAmount) || 0
      const refundStatus = o.refundStatus || (refundAmount > 0 ? (refundAmount >= o.subtotal ? 'full' : 'partial') : 'none')
      const fullAddress = [addr.street, addr.landmark, addr.city, addr.pincode].filter(Boolean).join(', ')
      return {
        'Order ID': o.id,
        'Order Date': formatDateTime(o.createdAt),
        Location: o.district || '',
        'Customer Snapshot': o.userName || addr.fullName || '',
        'Phone Snapshot': addr.phone || '',
        'Email Snapshot': o.userEmail || '',
        'Address Snapshot': fullAddress,
        'Order Subtotal (INR)': Number(o.subtotal) || 0,
        'Discount Savings (INR)': Number(o.discountSavings) || 0,
        'Shipping Fee (INR)': Number(o.shippingFee) || 0,
        'Order Total (INR)': Number(o.totalAmount ?? (Number(o.subtotal) || 0) + (Number(o.shippingFee) || 0)),
        'Payment Mode': o.paymentMode || 'online',
        'Payment Method': o.paymentMethod || '',
        'Payment Reference': o.paymentDetail || '',
        'Transaction ID': o.transactionId || '',
        'Payment Status': pStatus,
        'Refund Status': refundStatus,
        'Refund ID': o.refundId || '',
        'Refund Amount (INR)': refundAmount,
        'Courier': o.courier || '',
        'Tracking ID': o.trackingId || '',
        'Cancel Reason': o.cancelReason || '',
        'Stock Restored': o.stockRestored ? 'Yes' : 'No',
        'Fulfilment Status': o.v2Status || o.status || 'placed',
      }
    })

    const itemsSheet = []
    const paymentsSheet = []
    const historySheet = []

    filteredOrders.forEach((o) => {
      const pStatus = normalizePaymentStatus(o)
      const grossCaptured = isCapturedPayment(o) ? Number(o.subtotal) || 0 : 0
      const refundAmount = Number(o.refundAmount) || 0
      const refundStatus = o.refundStatus || (refundAmount > 0 ? (refundAmount >= grossCaptured && grossCaptured > 0 ? 'full' : 'partial') : 'none')

      paymentsSheet.push({
        'Order ID': o.id,
        Location: o.district || '',
        'Transaction ID': o.transactionId || '',
        'Payment Mode': o.paymentMode || 'online',
        'Payment Method': o.paymentMethod || '',
        'Payment Detail': o.paymentDetail || '',
        'Payment Status': pStatus,
        'Order Total (INR)': Number(o.subtotal) || 0,
        'Amount Captured (INR)': grossCaptured,
        'Refund Status': refundStatus,
        'Refund Amount (INR)': refundAmount,
        'Net Collected (INR)': Math.max(0, grossCaptured - refundAmount),
        'Recorded At': formatDateTime(o.createdAt),
      })

      ;(o.items || []).forEach((item) => {
        const qty = Number(item.quantity) || 1
        const unit = Number(item.price) || 0
        itemsSheet.push({
          'Order ID': o.id,
          Location: o.district || '',
          'Product ID': item.productId || '',
          'Product Name': item.name || '',
          'Size Grade': item.size || '',
          'Item Snapshot': item.subtitle || '',
          'Quantity (Doz)': qty,
          'Snapshot Unit Price (INR)': unit,
          'Line Total (INR)': unit * qty,
        })
      })

      if (Array.isArray(o.statusLog) && o.statusLog.length > 0) {
        o.statusLog.forEach((evt) => {
          historySheet.push({
            'Order ID': o.id,
            Location: o.district || '',
            Event: evt.label || evt.event || '',
            Timestamp: formatDateTime(evt.timestamp),
            Actor: evt.actor || 'Verified Admin',
            Role: evt.actorRole || '',
            Note: evt.note || '',
          })
        })
      } else {
        const hist = o.statusHistory || {}
        ;['placed', 'shipped', 'delivered'].forEach((evt) => {
          if (hist[evt]) {
            historySheet.push({
              'Order ID': o.id,
              Location: o.district || '',
              Event: evt === 'placed' ? 'Order Placed' : evt === 'shipped' ? 'Order Shipped' : 'Order Delivered',
              Timestamp: formatDateTime(hist[evt]),
              Actor: evt === 'placed' ? 'System / Checkout' : 'Verified Admin',
              Role: '',
              Note: evt === 'delivered' && o.feedback?.rating ? `Customer rated ${o.feedback.rating}/5` : '',
            })
          }
        })
      }
    })

    rawSheets['Orders'] = ordersSheet
    rawSheets['Order Items'] = itemsSheet
    rawSheets['Payment & Refund Details'] = paymentsSheet
    rawSheets['Order Status History'] = historySheet
  }

  if (category === 'inventory') {
    rawSheets['Inventory by Location'] = readInventoryRows(location)
  }

  if (category === 'customers') {
    // Strict allowlist: NEVER include password, hashes, tokens, or secrets
    const storedUsers = safeReadJSON(USERS_KEY, [])
    const scopedOrders = location === 'all' ? rawOrders : rawOrders.filter((o) => o.district === location)
    const customerMap = new Map()

    // Register real stored users (safe fields only!)
    storedUsers.forEach((u) => {
      if (!u?.email) return
      const key = u.email.trim().toLowerCase()
      customerMap.set(key, {
        customerId: u.id || '',
        name: u.name || '',
        email: u.email || '',
        phone: u.phone || '',
        preferredCity: u.defaultCity || '',
        address: u.defaultAddress || '',
        pincode: u.pincode || '',
        joinedAt: u.createdAt || '',
        orderCount: 0,
        totalSpent: 0,
        locations: new Set(),
      })
    })

    // Merge order customer snapshots while keeping ONE row per customer
    const associations = []
    scopedOrders.forEach((o) => {
      const emailKey = (o.userEmail || o.userId || o.id).trim().toLowerCase()
      if (!customerMap.has(emailKey)) {
        customerMap.set(emailKey, {
          customerId: o.userId || '',
          name: o.userName || o.address?.fullName || '',
          email: o.userEmail || '',
          phone: o.address?.phone || '',
          preferredCity: o.district || '',
          address: [o.address?.street, o.address?.landmark].filter(Boolean).join(', '),
          pincode: o.address?.pincode || '',
          joinedAt: o.createdAt || '',
          orderCount: 0,
          totalSpent: 0,
          locations: new Set(),
        })
      }
      const entry = customerMap.get(emailKey)
      entry.orderCount += 1
      if (isCapturedPayment(o)) {
        entry.totalSpent += Math.max(0, (Number(o.subtotal) || 0) - (Number(o.refundAmount) || 0))
      }
      if (o.district) entry.locations.add(o.district)

      associations.push({
        'Customer ID': entry.customerId,
        'Customer Name': entry.name,
        Email: entry.email,
        'Order ID': o.id,
        Location: o.district || '',
        'Order Date': formatDateOnly(o.createdAt),
        'Order Total (INR)': Number(o.subtotal) || 0,
        'Payment Status': normalizePaymentStatus(o),
        'Delivery Status': o.status || '',
      })
    })

    const customerRows = []
    customerMap.forEach((c) => {
      if (location !== 'all') {
        const matchesLoc = c.locations.has(location) || c.preferredCity === location
        if (!matchesLoc) return
      }
      customerRows.push({
        'Customer ID': c.customerId,
        'Full Name': c.name,
        Email: c.email,
        Phone: c.phone,
        'Preferred Location': c.preferredCity,
        'Order Locations': Array.from(c.locations).join(', '),
        Address: c.address,
        Pincode: c.pincode,
        'Orders Count (Scope)': c.orderCount,
        'Net Collected Spend (INR)': c.totalSpent,
        'Registered / First Seen': formatDateOnly(c.joinedAt),
      })
    })

    rawSheets['Customers'] = customerRows
    rawSheets['Customer Order Associations'] = associations
  }

  if (category === 'products_pricing') {
    const pricing = pricingService.getConfig()
    const locations = location === 'all' ? getOperationalLocations() : [location]

    const liveCat = catalogueService.getAll()
    const productsSheet = liveCat.map((p) => ({
      'Product ID': p.id,
      Number: p.number,
      Name: p.name,
      Slug: p.slug,
      Origin: p.origin,
      Badge: p.badge,
      'Sort Order': p.sortOrder,
      'Image Storage Path': p.imagePath,
      'Global Active': p.isActive !== false ? 'Yes' : 'No',
      'Local Price In Stock': pricing.varieties?.[p.id]?.inStock !== false ? 'Yes' : 'No',
      Summary: p.shortNote,
    }))

    const varietiesSheet = []
    liveCat.forEach((p) => {
      ;(p.varieties || []).forEach((v) => {
        varietiesSheet.push({
          'Product ID': p.id,
          'Product Name': p.name,
          'Size Grade': v.label,
          'Weight Range': v.weight || '',
          'Pack Note': v.packNote || '',
          'Sort Order': v.sortOrder,
          'Active': v.isActive !== false ? 'Yes' : 'No',
        })
      })
    })

    const locPricingSheet = []
    locations.forEach((loc) => {
      PRODUCTS.forEach((p) => {
        const vConf = pricing.varieties?.[p.id] || {}
        const available = vConf.inStock !== false
        MANGO_SIZES.forEach((sz) => {
          const orig = vConf?.[loc]?.[sz] ?? p.sizes?.[sz]?.price ?? 0
          const calc = applyDiscount(orig, pricing)
          locPricingSheet.push({
            Location: loc,
            'Product ID': p.id,
            'Product Name': p.name,
            'Size Grade': sz,
            'Available': available ? 'Yes' : 'No',
            'Original Price (INR)': calc.original,
            'Discount Active': pricing.discountActive ? 'Yes' : 'No',
            'Discount (%)': calc.discountPercent,
            'Discounted Final Price (INR)': calc.final,
            'Offer Label': pricing.discountActive ? pricing.discountLabel || '' : '',
          })
        })
      })
    })

    rawSheets['Products'] = productsSheet
    rawSheets['Varieties'] = varietiesSheet
    rawSheets['Location Catalogue & Pricing'] = locPricingSheet
  }

  if (category === 'business_reports') {
    const pricing = pricingService.getConfig()
    const capturedOrders = filteredOrders.filter(isCapturedPayment)
    const excludedOrders = filteredOrders.filter((o) => !isCapturedPayment(o))
    const grossCaptured = capturedOrders.reduce((s, o) => s + (Number(o.subtotal) || 0), 0)
    const confirmedRefunds = capturedOrders.reduce((s, o) => s + (Number(o.refundAmount) || 0), 0)
    const netRevenue = Math.max(0, grossCaptured - confirmedRefunds)
    const totalDozens = capturedOrders.reduce(
      (s, o) => s + (o.items || []).reduce((k, i) => k + (Number(i.quantity) || 1), 0),
      0
    )
    const aov = capturedOrders.length ? Math.round(netRevenue / capturedOrders.length) : 0

    const salesSummary = [
      { Metric: 'Total Orders (in filter)', Value: filteredOrders.length },
      { Metric: 'Captured / Paid Orders (included in revenue)', Value: capturedOrders.length },
      { Metric: 'Pending / Failed Orders (excluded from revenue)', Value: excludedOrders.length },
      { Metric: 'Status · 1. Order Placed', Value: filteredOrders.filter((o) => o.status === 'placed').length },
      { Metric: 'Status · 2. Order Shipped', Value: filteredOrders.filter((o) => o.status === 'shipped').length },
      { Metric: 'Status · 3. Order Delivered', Value: filteredOrders.filter((o) => o.status === 'delivered').length },
      { Metric: 'Gross Captured Revenue (INR)', Value: grossCaptured },
      { Metric: 'Confirmed Refunds Deducted (INR)', Value: confirmedRefunds },
      { Metric: 'Net Collected Revenue (INR)', Value: netRevenue },
      { Metric: 'Total Dozens Sold (Paid Orders)', Value: totalDozens },
      { Metric: 'Average Order Value — AOV (INR)', Value: aov },
      { Metric: 'Active Global Discount (%)', Value: pricing.discountActive ? pricing.discountPercent : 0 },
    ]

    const locations = location === 'all' ? getOperationalLocations() : [location]
    const locComparison = locations.map((loc) => {
      const locOrders = filteredOrders.filter((o) => o.district === loc)
      const locPaid = locOrders.filter(isCapturedPayment)
      const locGross = locPaid.reduce((s, o) => s + (Number(o.subtotal) || 0), 0)
      const locRefunds = locPaid.reduce((s, o) => s + (Number(o.refundAmount) || 0), 0)
      const locNet = Math.max(0, locGross - locRefunds)
      const locDoz = locPaid.reduce(
        (s, o) => s + (o.items || []).reduce((k, i) => k + (Number(i.quantity) || 1), 0),
        0
      )
      const varCounts = {}
      locPaid.forEach((o) => {
        ;(o.items || []).forEach((i) => {
          const nm = i.name || 'Other'
          varCounts[nm] = (varCounts[nm] || 0) + (Number(i.quantity) || 1)
        })
      })
      const topVariety = Object.entries(varCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—'

      return {
        Location: loc,
        'Paid Orders': locPaid.length,
        'Pending/Failed Excluded': locOrders.length - locPaid.length,
        'Gross Captured (INR)': locGross,
        'Confirmed Refunds (INR)': locRefunds,
        'Net Revenue (INR)': locNet,
        'Dozens Sold': locDoz,
        'Average Order Value (INR)': locPaid.length ? Math.round(locNet / locPaid.length) : 0,
        'Top Variety': topVariety,
      }
    })

    rawSheets['Sales Summary'] = salesSummary
    rawSheets['Location Comparison'] = locComparison
  }

  // Apply bounded row limits per sheet
  const cappedSheets = {}
  const sheetStats = []
  let anyTruncated = false

  Object.entries(rawSheets).forEach(([sheetName, rows]) => {
    const res = capRows(rows)
    if (res.truncated) anyTruncated = true
    cappedSheets[sheetName] = res.rows
    sheetStats.push({
      name: sheetName,
      count: res.rows.length,
      originalCount: res.originalCount,
      truncated: res.truncated,
    })
  })

  const infoRows = buildInfoSheet({
    categoryLabel: meta.label,
    location,
    dateFrom: meta.supportsDateRange ? dateFrom : '',
    dateTo: meta.supportsDateRange ? dateTo : '',
    deliveryStatus: meta.supportsOrderFilters ? deliveryStatus : 'all',
    paymentStatus: meta.supportsOrderFilters ? paymentStatus : 'all',
    sheetStats,
    anyTruncated,
  })

  return {
    meta,
    sheets: {
      'Export Info': infoRows,
      ...cappedSheets,
    },
    sheetStats,
    anyTruncated,
  }
}

function autoColumnWidths(rows) {
  if (!rows || rows.length === 0) return [{ wch: 24 }]
  const keys = Object.keys(rows[0])
  return keys.map((key) => {
    let maxLen = key.length
    for (let i = 0; i < Math.min(rows.length, 200); i++) {
      const val = rows[i][key]
      const len = val == null ? 0 : String(val).length
      if (len > maxLen) maxLen = len
    }
    return { wch: Math.min(Math.max(maxLen + 3, 14), 48) }
  })
}

export async function downloadExcelExport(options) {
  const data = buildExportWorkbookData(options)
  // Lazy-load SheetJS strictly on user export click
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()

  Object.entries(data.sheets).forEach(([sheetName, rows]) => {
    const safeName = sheetName.slice(0, 31)
    const ws = rows.length > 0
      ? XLSX.utils.json_to_sheet(rows)
      : XLSX.utils.json_to_sheet([{ Message: 'No records matched the selected filters.' }])
    ws['!cols'] = autoColumnWidths(rows)
    XLSX.utils.book_append_sheet(wb, ws, safeName)
  })

  const dateStamp = new Date().toISOString().slice(0, 10)
  const locSlug = options.location === 'all' ? 'all-locations' : slugify(options.location)
  const filename = `ratnasagar-${slugify(options.category)}-${locSlug}-${dateStamp}.xlsx`

  XLSX.writeFile(wb, filename)
  return { filename, ...data }
}
