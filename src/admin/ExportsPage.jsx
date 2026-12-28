import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Lock,
  MapPin,
  Package,
  ShoppingBag,
  Users,
  IndianRupee,
} from 'lucide-react'
import {
  buildExportWorkbookData,
  downloadExcelExport,
  EXPORT_CATEGORIES,
  getOperationalLocations,
  MAX_EXPORT_ROWS,
} from './utils/exportService'

const CATEGORY_ICONS = {
  orders_payments: ShoppingBag,
  inventory: Package,
  customers: Users,
  products_pricing: IndianRupee,
  business_reports: BarChart3,
}

function getPresetRange(days) {
  if (!days) return { from: '', to: '' }
  const end = new Date()
  const start = new Date(end.getTime() - (days - 1) * 86400000)
  return {
    from: start.toISOString().slice(0, 10),
    to: end.toISOString().slice(0, 10),
  }
}

export default function ExportsPage() {
  const locations = useMemo(() => getOperationalLocations(), [])

  const [category, setCategory] = useState('orders_payments')
  const [location, setLocation] = useState('all')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [deliveryStatus, setDeliveryStatus] = useState('all')
  const [paymentStatus, setPaymentStatus] = useState('all')

  const [exporting, setExporting] = useState(false)
  const [statusMsg, setStatusMsg] = useState(null)

  const activeCategory = EXPORT_CATEGORIES.find((c) => c.id === category) || EXPORT_CATEGORIES[0]

  const preview = useMemo(
    () =>
      buildExportWorkbookData({
        category,
        location,
        dateFrom,
        dateTo,
        deliveryStatus,
        paymentStatus,
      }),
    [category, location, dateFrom, dateTo, deliveryStatus, paymentStatus]
  )

  const firstDataSheetName = preview.sheetStats[0]?.name || ''
  const firstDataRows = firstDataSheetName ? preview.sheets[firstDataSheetName] || [] : []
  const sampleColumns = firstDataRows.length > 0 ? Object.keys(firstDataRows[0]) : []
  const sampleRows = firstDataRows.slice(0, 5)

  const handleDownload = async () => {
    setExporting(true)
    setStatusMsg(null)
    try {
      const result = await downloadExcelExport({
        category,
        location,
        dateFrom,
        dateTo,
        deliveryStatus,
        paymentStatus,
      })
      setStatusMsg({
        type: 'success',
        text: `Downloaded ${result.filename} (${Object.keys(result.sheets).length} worksheets, read-only).`,
      })
    } catch (err) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'Could not generate Excel workbook. Please try again.',
      })
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-eyebrow mb-1.5">RatnaSagar V2 · Read-Only Reporting</p>
          <h1 className="font-editorial text-[38px] leading-none tracking-[-0.025em] text-[#2C1A10] sm:text-[46px]">
            Data Export &amp; Reports.
          </h1>
          <p className="mt-2 max-w-[680px] text-[15.5px] text-[#66584D]">
            Download clean multi-sheet Excel workbooks (<code className="rounded bg-[#F6F3EC] px-1.5 py-0.5 text-[13.5px]">.xlsx</code>) generated directly in your browser. Zero backend mutation; strictly read-only.
          </p>
        </div>

        <span className="inline-flex items-center gap-2 rounded-full border border-[#234B26]/25 bg-[#E1EAE0] px-4 py-2 text-[13px] font-semibold text-[#234B26]">
          <Lock size={14} />
          Verified Admin Only · Read-Only
        </span>
      </div>

      {/* Category Selection Grid */}
      <section aria-label="Export categories">
        <p className="mb-3 text-[13px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
          1. Choose export category
        </p>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {EXPORT_CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICONS[cat.id] || FileSpreadsheet
            const active = category === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(cat.id)
                  setStatusMsg(null)
                }}
                aria-pressed={active}
                className={`flex cursor-pointer flex-col items-start rounded-[22px] border p-4 text-left transition-all ${
                  active
                    ? 'border-[#E8AB37] bg-[#2C1A10] text-[#F6F3EC] shadow-[0_14px_30px_rgba(44,26,16,0.18)]'
                    : 'border-[#D6CEBF] bg-[#F6F3EC] text-[#2C1A10] hover:border-[#6B3E26]'
                }`}
              >
                <span
                  className={`mb-3 flex h-10 w-10 items-center justify-center rounded-[12px] ${
                    active ? 'bg-[#E8AB37] text-[#2C1A10]' : 'bg-[#EBE7DC] text-[#6B3E26]'
                  }`}
                >
                  <Icon size={19} />
                </span>
                <span className="text-[15px] font-semibold leading-tight">{cat.label}</span>
                <span
                  className={`mt-1 text-[12px] ${
                    active ? 'text-[#CBBBA8]' : 'text-[#66584D]'
                  }`}
                >
                  {cat.sheets.length} worksheets
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Filters + Pre-Download Scope Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Filter Panel */}
        <section className="rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC] p-6 lg:col-span-7 sm:p-7">
          <p className="mb-4 text-[13px] font-bold tracking-[0.06em] text-[#6B3E26] uppercase">
            2. Scope &amp; filters
          </p>

          <p className="mb-5 text-[14.5px] leading-[1.5] text-[#66584D]">
            {activeCategory.description}
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Location Scope (dynamic from SITE_CONFIG) */}
            <div className="sm:col-span-2">
              <label htmlFor="export-location" className="mb-1.5 flex items-center gap-1.5 text-[13.5px] font-semibold text-[#2C1A10]">
                <MapPin size={14} className="text-[#234B26]" />
                Operational location scope
              </label>
              <select
                id="export-location"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full cursor-pointer rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-2.5 text-[15px] font-medium text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
              >
                <option value="all">All locations ({locations.join(', ')})</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* Date Range (Orders & Business Reports) */}
            {activeCategory.supportsDateRange && (
              <>
                <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                  <span className="text-[12.5px] font-semibold text-[#6B3E26]">Quick range:</span>
                  {[
                    { label: 'All time', days: 0 },
                    { label: 'Last 7 days', days: 7 },
                    { label: 'Last 30 days', days: 30 },
                    { label: 'Last 90 days', days: 90 },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const r = getPresetRange(preset.days)
                        setDateFrom(r.from)
                        setDateTo(r.to)
                      }}
                      className="cursor-pointer rounded-full border border-[#D6CEBF] bg-[#EBE7DC] px-3 py-1 text-[12px] font-semibold text-[#2C1A10] hover:border-[#6B3E26]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <div>
                  <label htmlFor="export-from" className="mb-1.5 block text-[13.5px] font-semibold text-[#2C1A10]">
                    From date
                  </label>
                  <input
                    id="export-from"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-2.5 text-[14.5px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="export-to" className="mb-1.5 block text-[13.5px] font-semibold text-[#2C1A10]">
                    To date
                  </label>
                  <input
                    id="export-to"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-2.5 text-[14.5px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                  />
                </div>
              </>
            )}

            {/* Status Filters (Orders & Payments) */}
            {activeCategory.supportsOrderFilters && (
              <>
                <div>
                  <label htmlFor="export-del-status" className="mb-1.5 block text-[13.5px] font-semibold text-[#2C1A10]">
                    Delivery status
                  </label>
                  <select
                    id="export-del-status"
                    value={deliveryStatus}
                    onChange={(e) => setDeliveryStatus(e.target.value)}
                    className="w-full cursor-pointer rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-2.5 text-[14.5px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                  >
                    <option value="all">All delivery statuses</option>
                    <option value="placed">1. Order Placed</option>
                    <option value="shipped">2. Order Shipped</option>
                    <option value="delivered">3. Order Delivered</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="export-pay-status" className="mb-1.5 block text-[13.5px] font-semibold text-[#2C1A10]">
                    Payment status
                  </label>
                  <select
                    id="export-pay-status"
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value)}
                    className="w-full cursor-pointer rounded-[14px] border border-[#D6CEBF] bg-white px-4 py-2.5 text-[14.5px] text-[#2C1A10] focus:border-[#C97A16] focus:outline-none"
                  >
                    <option value="all">All payment statuses</option>
                    <option value="captured">Captured / Paid</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                    <option value="refunded">Refunded</option>
                    <option value="partially_refunded">Partially Refunded</option>
                  </select>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Pre-Download Scope Confirmation Card */}
        <aside className="flex flex-col justify-between rounded-[26px] bg-[#2C1A10] p-6 text-[#F6F3EC] shadow-[0_18px_46px_rgba(44,26,16,0.16)] lg:col-span-5 sm:p-7">
          <div>
            <div className="mb-4 flex items-center gap-2 text-[#E8AB37]">
              <FileSpreadsheet size={19} />
              <span className="text-[12.5px] font-bold tracking-[0.09em] uppercase">
                3. Confirm &amp; download
              </span>
            </div>

            <h2 className="font-editorial-semi text-[28px] leading-tight">
              {activeCategory.label}
            </h2>

            <dl className="mt-4 space-y-2 border-y border-[#B89572]/25 py-4 text-[14px]">
              <div className="flex justify-between gap-3">
                <dt className="text-[#CBBBA8]">Location scope</dt>
                <dd className="font-semibold text-[#F6F3EC]">
                  {location === 'all' ? 'All locations' : location}
                </dd>
              </div>
              {activeCategory.supportsDateRange && (
                <div className="flex justify-between gap-3">
                  <dt className="text-[#CBBBA8]">Date range</dt>
                  <dd className="font-semibold text-[#F6F3EC]">
                    {dateFrom || dateTo ? `${dateFrom || 'Start'} → ${dateTo || 'Today'}` : 'All dates'}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-[#CBBBA8]">Row limit</dt>
                <dd className="font-semibold text-[#E8AB37]">{MAX_EXPORT_ROWS.toLocaleString('en-IN')} / sheet</dd>
              </div>
            </dl>

            <div className="mt-4">
              <p className="mb-2 text-[12px] font-bold tracking-[0.06em] text-[#CBBBA8] uppercase">
                Included worksheets
              </p>
              <ul className="space-y-1.5 text-[13.5px]">
                <li className="flex justify-between text-[#CBBBA8]">
                  <span>Export Info (metadata)</span>
                  <span className="tabular-nums">included</span>
                </li>
                {preview.sheetStats.map((s) => (
                  <li key={s.name} className="flex justify-between">
                    <span>{s.name}</span>
                    <span className={`font-semibold tabular-nums ${s.truncated ? 'text-[#E8AB37]' : 'text-[#E1EAE0]'}`}>
                      {s.count.toLocaleString('en-IN')} rows{s.truncated ? ' (capped)' : ''}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {preview.anyTruncated && (
              <div className="mt-4 flex items-start gap-2 rounded-[14px] border border-[#E8AB37]/40 bg-[#E8AB37]/15 p-3 text-[12.5px] text-[#E8AB37]">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <span>
                  Results exceed {MAX_EXPORT_ROWS.toLocaleString('en-IN')} rows per sheet. Narrow your date range or select one location for complete records.
                </span>
              </div>
            )}
          </div>

          <div className="mt-6">
            <button
              type="button"
              disabled={exporting}
              onClick={handleDownload}
              className="btn-gold h-[52px] w-full cursor-pointer text-[16px] disabled:opacity-60"
            >
              <Download size={18} />
              <span>{exporting ? 'Generating .xlsx...' : 'Download Excel (.xlsx)'}</span>
            </button>

            {statusMsg && (
              <p
                role="status"
                className={`mt-3 flex items-center gap-2 rounded-[12px] px-3.5 py-2.5 text-[13px] font-medium ${
                  statusMsg.type === 'success'
                    ? 'bg-[#234B26]/80 text-[#E1EAE0]'
                    : 'bg-[#9E2711]/70 text-white'
                }`}
              >
                <CheckCircle2 size={15} className="shrink-0" />
                <span>{statusMsg.text}</span>
              </p>
            )}

            <p className="mt-3 text-center text-[12px] text-[#CBBBA8]">
              Generated locally in your browser · No passwords, tokens or secrets included
            </p>
          </div>
        </aside>
      </div>

      {/* Live Sample Data Preview Table */}
      <section className="overflow-hidden rounded-[26px] border border-[#D6CEBF] bg-[#F6F3EC]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D6CEBF] bg-[#EBE7DC]/70 px-6 py-4">
          <h3 className="font-editorial-semi text-[22px] text-[#2C1A10]">
            Preview: {firstDataSheetName || activeCategory.label}
          </h3>
          <span className="text-[13px] font-medium text-[#6B3E26]">
            Showing first {sampleRows.length} of {firstDataRows.length} rows
          </span>
        </div>

        <div className="overflow-x-auto">
          {sampleRows.length === 0 ? (
            <div className="p-10 text-center text-[15px] text-[#66584D]">
              No records match your current location or date filters.
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-[#D6CEBF] bg-[#EBE7DC]/45 text-[12px] font-bold tracking-[0.04em] text-[#6B3E26] uppercase">
                  {sampleColumns.slice(0, 8).map((col) => (
                    <th key={col} className="whitespace-nowrap px-4 py-3">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D6CEBF]">
                {sampleRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#EBE7DC]/35">
                    {sampleColumns.slice(0, 8).map((col) => (
                      <td key={col} className="max-w-[240px] truncate whitespace-nowrap px-4 py-3 text-[#2C1A10]">
                        {String(row[col] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  )
}
